"""
Query routes.
This is the core feature endpoint: the user asks a question in plain English
about one of their datasets, and this module orchestrates the full pipeline:

  1. Look up the dataset's schema (from the datasets table, stored in Week 2)
  2. Ask Gemini to generate SQL for the question (ai/sql_generator.py)
  3. Independently validate that SQL before trusting it (ai/validator.py)
  4. Execute it using the read-only database role (database/connection.py)
  5. Return the result rows to the frontend

If the AI's query fails validation, we never execute it - we return a
clear error instead.
"""

from fastapi import APIRouter, Depends, HTTPException, status, Request, Response
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
import time

from app.database.connection import get_db, get_readonly_db
from app.database.models import Dataset, User, Conversation, Message, QueryAuditLog
from app.datasets.routes import get_current_user
from app.ai.sql_generator import generate_sql, SqlGenerationError
from app.ai.validator import validate_query, QueryValidationError
from app.ai.chart_recommender import recommend_chart
from app.middleware.rate_limiter import limiter

router = APIRouter(prefix="/query", tags=["query"])


class AskRequest(BaseModel):
    dataset_id: str
    question: str
    conversation_id: str | None = None  # if omitted, a new conversation is started


class AskResponse(BaseModel):
    conversation_id: str
    answer_explanation: str
    sql: str
    columns: list[str]
    rows: list[dict]
    row_count: int
    chart_type: str
    chart_x_key: str | None = None
    chart_y_key: str | None = None


def _log_audit(
    db: Session,
    user_id,
    dataset_id,
    raw_sql: str | None,
    was_blocked: bool,
    block_reason: str | None,
    ip_address: str | None,
):
    """Records every query attempt - successful or blocked - for security forensics."""
    entry = QueryAuditLog(
        user_id=user_id,
        dataset_id=dataset_id,
        raw_sql_attempted=raw_sql,
        was_blocked=was_blocked,
        block_reason=block_reason,
        ip_address=ip_address,
    )
    db.add(entry)
    db.commit()


# Note: the Starlette/FastAPI Request object MUST be named exactly "request" -
# slowapi's @limiter.limit decorator looks for a parameter with that specific
# name. Since this endpoint also needs the Pydantic request body, that body
# parameter is named ask_request instead, to avoid the naming collision.
@router.post("/ask", response_model=AskResponse)
@limiter.limit("100/minute")
def ask_question(
    ask_request: AskRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
    readonly_db: Session = Depends(get_readonly_db),
    current_user: User = Depends(get_current_user),
):
    """
    Takes a plain-English question about a specific dataset, generates SQL,
    validates it, executes it read-only, and returns the result.
    Every attempt (successful or blocked) is saved to the conversation
    history and the security audit log.
    """
    client_ip = request.client.host if request.client else None

    # Step 1: look up the dataset and confirm it belongs to this user.
    dataset = (
        db.query(Dataset)
        .filter(Dataset.id == ask_request.dataset_id, Dataset.user_id == current_user.id)
        .first()
    )
    if dataset is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Dataset not found, or you don't have access to it.",
        )

    if not ask_request.question or not ask_request.question.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter a question.",
        )

    # Find or create the conversation this message belongs to.
    # Defensive: some clients (including Swagger's UI in certain cases) can
    # send the literal string "null" instead of a real JSON null, or an
    # empty string. Treat any of these the same as "no conversation_id given".
    conversation = None
    has_real_conversation_id = (
        ask_request.conversation_id
        and ask_request.conversation_id.strip()
        and ask_request.conversation_id.strip().lower() != "null"
    )
    if has_real_conversation_id:
        conversation = (
            db.query(Conversation)
            .filter(Conversation.id == ask_request.conversation_id, Conversation.user_id == current_user.id)
            .first()
        )
    if conversation is None:
        conversation = Conversation(
            user_id=current_user.id,
            dataset_id=dataset.id,
            title=ask_request.question[:80],
        )
        db.add(conversation)
        db.flush()

    # Save the user's question as a message immediately, regardless of outcome.
    db.add(Message(conversation_id=conversation.id, role="user", content=ask_request.question))
    db.commit()

    user_schema = f"user_{str(current_user.id).replace('-', '_')}"
    start_time = time.monotonic()

    # Step 2: ask Gemini to generate SQL for this question against this dataset's schema.
    try:
        generation_result = generate_sql(
            question=ask_request.question,
            schema=dataset.schema_json,
            table_name=dataset.table_name,
        )
    except SqlGenerationError as e:
        _log_audit(db, current_user.id, dataset.id, None, True, f"generation_failed: {e}", client_ip)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Could not generate a query for that question: {e}",
        )

    if not generation_result.is_answerable:
        _log_audit(db, current_user.id, dataset.id, generation_result.sql, True, "not_answerable", client_ip)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=generation_result.explanation
            or "This question can't be answered using this dataset.",
        )

    # Step 3: independently validate the generated SQL before trusting it.
    raw_sql = generation_result.sql.strip()

    try:
        safe_sql = validate_query(
            sql=raw_sql,
            allowed_schema=user_schema,
            allowed_table=dataset.table_name,
        )
    except QueryValidationError as e:
        # Security-relevant: a generated query failed validation. Logged for
        # forensic review - repeated failures for one user could indicate a
        # prompt-injection attempt.
        _log_audit(db, current_user.id, dataset.id, raw_sql, True, str(e), client_ip)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This question produced a query that couldn't be safely executed: {e}",
        )

    # Step 4: execute using the READ-ONLY database role.
    try:
        result = readonly_db.execute(text(safe_sql))
        columns = list(result.keys())
        rows = [dict(zip(columns, row)) for row in result.fetchall()]
    except Exception:
        _log_audit(db, current_user.id, dataset.id, safe_sql, True, "execution_failed", client_ip)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                "This question couldn't be answered, possibly because the data in "
                "one of the columns doesn't match what was expected. Try rephrasing "
                "the question, or asking about a different column."
            ),
        )

    execution_time_ms = int((time.monotonic() - start_time) * 1000)
    chart = recommend_chart(columns, rows)

    # Successful query - log it (was_blocked=False) and save the answer to history.
    _log_audit(db, current_user.id, dataset.id, safe_sql, False, None, client_ip)

    db.add(Message(
        conversation_id=conversation.id,
        role="assistant",
        content=generation_result.explanation,
        generated_sql=safe_sql,
        result_json={"columns": columns, "rows": rows},
        chart_type=chart.chart_type,
        execution_time_ms=execution_time_ms,
    ))

    from datetime import datetime, timezone
    dataset.last_queried_at = datetime.now(timezone.utc)
    db.commit()

    return AskResponse(
        conversation_id=str(conversation.id),
        answer_explanation=generation_result.explanation,
        sql=safe_sql,
        columns=columns,
        rows=rows,
        row_count=len(rows),
        chart_type=chart.chart_type,
        chart_x_key=chart.x_key,
        chart_y_key=chart.y_key,
    )


class ConversationSummary(BaseModel):
    id: str
    title: str | None
    created_at: str


class MessageOut(BaseModel):
    role: str
    content: str
    generated_sql: str | None
    result_json: dict | None
    chart_type: str | None
    created_at: str


@router.get("/conversations", response_model=list[ConversationSummary])
def list_conversations(
    dataset_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Lists past conversations for a given dataset, most recent first."""
    conversations = (
        db.query(Conversation)
        .filter(Conversation.dataset_id == dataset_id, Conversation.user_id == current_user.id)
        .order_by(Conversation.created_at.desc())
        .all()
    )
    return [
        ConversationSummary(
            id=str(c.id),
            title=c.title,
            created_at=c.created_at.isoformat() if c.created_at else "",
        )
        for c in conversations
    ]


@router.get("/conversations/{conversation_id}/messages", response_model=list[MessageOut])
def get_conversation_messages(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns the full message history for one conversation, in order."""
    conversation = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if conversation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found, or you don't have access to it.",
        )

    messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.asc())
        .all()
    )
    return [
        MessageOut(
            role=m.role,
            content=m.content,
            generated_sql=m.generated_sql,
            result_json=m.result_json,
            chart_type=m.chart_type,
            created_at=m.created_at.isoformat() if m.created_at else "",
        )
        for m in messages
    ]

