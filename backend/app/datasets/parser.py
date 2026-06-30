"""
Dataset parser.
Ye file CSV file ko padhti hai, har column ka data-type detect karti hai,
aur ek "schema" (column names + types) return karti hai.
Security checks (file type, size) bhi yahan hote hain.
"""

import re
import pandas as pd
from io import BytesIO

# Document ki security spec: max file size
MAX_FILE_SIZE_MB = 15
MAX_ROWS = 200_000  # safety limit - bohot bari files ko abhi ke liye block karte hain

ALLOWED_EXTENSIONS = {".csv", ".xlsx"}


class FileValidationError(Exception):
    """Jab uploaded file invalid ho (galat type, bohot bari, corrupt, etc.)"""
    pass


def validate_file(filename: str, file_bytes: bytes) -> None:
    """
    Upload hone se pehle file ko check karta hai:
    - extension allowed hai?
    - size limit ke andar hai?
    Extension ke saath-saath hum baad mein pandas se actually parse karne ki
    koshish karte hain - agar wo fail ho, matlab file fake/corrupt thi
    (sirf extension pe bharosa nahi karte, jaisa security doc mein likha tha).
    """
    lower_name = filename.lower()
    if not any(lower_name.endswith(ext) for ext in ALLOWED_EXTENSIONS):
        raise FileValidationError(
            "Only .csv and .xlsx files are supported."
        )

    size_mb = len(file_bytes) / (1024 * 1024)
    if size_mb > MAX_FILE_SIZE_MB:
        raise FileValidationError(
            f"File is too large ({size_mb:.1f} MB). Maximum allowed size is {MAX_FILE_SIZE_MB} MB."
        )

    if len(file_bytes) == 0:
        raise FileValidationError("The uploaded file is empty.")


def parse_file_to_dataframe(filename: str, file_bytes: bytes) -> pd.DataFrame:
    """
    File bytes ko pandas DataFrame mein convert karta hai.
    Agar file corrupt/fake hai (extension sahi hai par content nahi), ye fail hoga -
    yahi humara real content check hai, sirf extension naam pe bharosa nahi.
    """
    try:
        if filename.lower().endswith(".csv"):
            df = pd.read_csv(BytesIO(file_bytes))
        else:
            df = pd.read_excel(BytesIO(file_bytes))
    except Exception as e:
        raise FileValidationError(
            f"Could not read this file. It may be corrupted or not a valid CSV/Excel file. ({e})"
        )

    if df.empty:
        raise FileValidationError("The file doesn't contain any data rows.")

    if len(df) > MAX_ROWS:
        raise FileValidationError(
            f"This file has {len(df):,} rows, which exceeds the {MAX_ROWS:,} row limit for now."
        )

    return df


def detect_schema(df: pd.DataFrame) -> list[dict]:
    """
    Har column ka naam aur detected type (text / number / date / boolean) return karta hai.
    Frontend isay schema-confirmation screen mein dikhayega.
    """
    schema = []
    for column in df.columns:
        dtype = df[column].dtype
        detected_type = _map_pandas_dtype(dtype, df[column])
        schema.append({
            "column_name": str(column),
            "detected_type": detected_type,
        })
    return schema


def _map_pandas_dtype(dtype, series: pd.Series) -> str:
    """Pandas ka technical dtype ko ek simple, user-friendly type naam mein badalta hai."""
    if pd.api.types.is_bool_dtype(dtype):
        return "boolean"
    if pd.api.types.is_integer_dtype(dtype) or pd.api.types.is_float_dtype(dtype):
        return "number"
    if pd.api.types.is_datetime64_any_dtype(dtype):
        return "date"

    # Object/string column - try to detect if it's actually a date stored as text
    sample = series.dropna().head(20)
    if len(sample) > 0:
        try:
            pd.to_datetime(sample, errors="raise")
            return "date"
        except (ValueError, TypeError):
            pass

    return "text"


def sanitize_table_name(dataset_name: str, dataset_id: str) -> str:
    """
    Dataset ke naam se ek safe Postgres table-name banata hai.
    SQL injection se bachne ke liye - sirf alphanumeric/underscore allow karte hain,
    aur asli isolation dataset_id (UUID) se aati hai, naam sirf readability ke liye hai.
    """
    safe_part = re.sub(r"[^a-zA-Z0-9_]", "_", dataset_name.lower())[:40]
    uuid_part = dataset_id.replace("-", "")
    return f"dataset_{safe_part}_{uuid_part}"


def sanitize_column_name(column_name: str) -> str:
    """Column naam ko safe Postgres column-name mein convert karta hai."""
    safe = re.sub(r"[^a-zA-Z0-9_]", "_", str(column_name).strip().lower())
    safe = re.sub(r"_+", "_", safe).strip("_")
    if not safe or safe[0].isdigit():
        safe = f"col_{safe}"
    return safe

