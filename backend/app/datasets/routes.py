"""
Dataset routes.
This file defines the upload endpoint:
receive file -> validate -> parse -> detect schema ->
create a new Postgres table -> insert data -> save metadata -> respond.
"""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel

from app.database.connection import get_db
from app.database.models import Dataset, User
from app.auth.utils import decode_access_token
from app.datasets.parser import (
    validate_file,
    parse_file_to_dataframe,
    detect_schema,
    sanitize_table_name,
    sanitize_column_name,
    FileValidationError,
)
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

router = APIRouter(prefix="/datasets", tags=["datasets"])

bearer_scheme = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """
    Reads the JWT from the Authorization header, verifies it, and returns
    the corresponding user record. Rejects the request (401) if the token
    is missing, invalid, or expired.
    """
    token = credentials.credentials
    payload = decode_access_token(token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials.",
        )
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found.",
        )
    return user


class SchemaColumn(BaseModel):
    column_name: str
    detected_type: str


class UploadResponse(BaseModel):
    dataset_id: str
    name: str
    row_count: int
    schema: list[SchemaColumn]


class DatasetSummary(BaseModel):
    id: str
    name: str
    row_count: int | None
    created_at: str


# Map our friendly type names to real Postgres column types
PG_TYPE_MAP = {
    "number": "DOUBLE PRECISION",
    "date": "TIMESTAMP",
    "boolean": "BOOLEAN",
    "text": "TEXT",
}


@router.post("/upload", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
def upload_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Uploads a dataset:
    1. Validate the file (type, size)
    2. Parse it with pandas (confirms the content is actually valid)
    3. Detect the schema (columns + types)
    4. Create a new table inside this user's isolated Postgres schema
    5. Insert the data into that table
    6. Save metadata into the datasets table
    """
    file_bytes = file.file.read()

    # Step 1: basic validation (type, size)
    try:
        validate_file(file.filename, file_bytes)
    except FileValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # Step 2: actually parse it (catches fake/corrupt files regardless of extension)
    try:
        df = parse_file_to_dataframe(file.filename, file_bytes)
    except FileValidationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    # Step 3: detect schema
    schema = detect_schema(df)

    # Dataset display name = filename without extension
    dataset_name = file.filename.rsplit(".", 1)[0]

    # Create the datasets metadata row first, so we have a UUID to build the table name from.
    # schema_json is set here with the originally-detected names as a placeholder -
    # it gets overwritten below with the real, final column names once de-duplication
    # has run, since that's what the AI must be told later when generating SQL.
    new_dataset = Dataset(
        name=dataset_name,
        source_type="csv_upload",
        table_name="pending",  # placeholder, updated right after
        schema_json=schema,
        row_count=len(df),
        file_size_kb=len(file_bytes) // 1024,
        user_id=current_user.id,
    )
    db.add(new_dataset)
    db.flush()  # assigns the UUID without committing yet

    table_name = sanitize_table_name(dataset_name, str(new_dataset.id))
    new_dataset.table_name = table_name

    # Step 4: ensure this user's isolated schema exists (Postgres "schema" = namespace).
    # We check existence first via a lightweight SELECT before issuing CREATE SCHEMA -
    # this avoids hitting pg_namespace's DDL lock path on every single upload, which is
    # what was causing statement timeouts on Supabase's session pooler.
    user_schema = f"user_{str(current_user.id).replace('-', '_')}"
    schema_exists = db.execute(
        text("SELECT 1 FROM information_schema.schemata WHERE schema_name = :name"),
        {"name": user_schema},
    ).first()
    if not schema_exists:
        db.execute(text(f'CREATE SCHEMA "{user_schema}"'))
        # Grant the read-only role visibility into this new schema immediately,
        # so AI-generated queries can read from it later. SELECT-only - never
        # write access - is granted on the table itself a few lines below,
        # right after the table is created.
        db.execute(text(f'GRANT USAGE ON SCHEMA "{user_schema}" TO datatalk_readonly'))
        db.commit()

    # Build column definitions safely (sanitized names + mapped types).
    # De-duplicate: two genuinely different original column names (e.g.
    # "Revenue ($)" and "Revenue (%)") can sanitize to the same name (both
    # become "revenue"). Without handling this, the CREATE TABLE statement
    # would fail with a duplicate column error, or data would silently
    # overwrite the wrong column during insertion.
    safe_columns = []
    column_defs = []
    seen_names: dict[str, int] = {}
    for col in schema:
        base_name = sanitize_column_name(col["column_name"])
        if base_name in seen_names:
            seen_names[base_name] += 1
            safe_col = f"{base_name}_{seen_names[base_name]}"
        else:
            seen_names[base_name] = 0
            safe_col = base_name
        pg_type = PG_TYPE_MAP.get(col["detected_type"], "TEXT")
        safe_columns.append(safe_col)
        column_defs.append(f'"{safe_col}" {pg_type}')

    # Update schema_json to reflect the REAL, final column names (post
    # sanitization and de-duplication), not the original CSV header text.
    # This is what gets shown to the AI later when generating SQL - it must
    # match the actual table columns exactly, including any "_1"/"_2"
    # suffixes added above.
    new_dataset.schema_json = [
        {"column_name": safe_columns[i], "detected_type": schema[i]["detected_type"]}
        for i in range(len(schema))
    ]

    create_table_sql = (
        f'CREATE TABLE "{user_schema}"."{table_name}" '
        f"(row_id SERIAL PRIMARY KEY, {', '.join(column_defs)})"
    )
    db.execute(text(create_table_sql))

    # Grant the read-only role SELECT-only access to this new table, so AI-
    # generated queries can read from it. INSERT/UPDATE/DELETE are never
    # granted - this role is physically incapable of writing data.
    db.execute(
        text(f'GRANT SELECT ON "{user_schema}"."{table_name}" TO datatalk_readonly')
    )

    # Step 5: insert the data, in bulk (single round-trip instead of one-per-row)
    columns_clause = ", ".join(f'"{c}"' for c in safe_columns)
    placeholders = ", ".join(f":{c}" for c in safe_columns)
    insert_sql = text(
        f'INSERT INTO "{user_schema}"."{table_name}" ({columns_clause}) VALUES ({placeholders})'
    )

    records = df.where(df.notnull(), None).to_dict(orient="records")
    params_list = [
        {safe_columns[i]: list(record.values())[i] for i in range(len(safe_columns))}
        for record in records
    ]

    # Step 6: commit everything together (metadata row + new table + data).
    # A single commit here - on success, this is the one and only commit for
    # the whole upload; on failure, we roll back everything cleanly.
    try:
        if params_list:
            db.execute(insert_sql, params_list)  # SQLAlchemy batches this as one executemany
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not save dataset. Please try again.",
        )

    return UploadResponse(
        dataset_id=str(new_dataset.id),
        name=new_dataset.name,
        row_count=new_dataset.row_count,
        schema=[SchemaColumn(**col) for col in schema],
    )


@router.get("/", response_model=list[DatasetSummary])
def list_datasets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Lists all of the logged-in user's datasets (for the dashboard)."""
    datasets = (
        db.query(Dataset)
        .filter(Dataset.user_id == current_user.id)
        .order_by(Dataset.created_at.desc())
        .all()
    )
    return [
        DatasetSummary(
            id=str(d.id),
            name=d.name,
            row_count=d.row_count,
            created_at=d.created_at.isoformat() if d.created_at else "",
        )
        for d in datasets
    ]
