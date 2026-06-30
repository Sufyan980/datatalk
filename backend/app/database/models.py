"""
Database models.
Ye file Python classes define karti hai jo database tables ko represent karti hain.
SQLAlchemy ye classes use karke automatically SQL queries generate karta hai.
"""

import uuid
from sqlalchemy import Column, String, Boolean, TIMESTAMP, Integer, ForeignKey, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func

from app.database.connection import Base


class User(Base):
    """
    users table - har registered user ka record.
    Ye Supabase mein already maujood 'users' table se match karta hai.
    """
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    company_name = Column(String(255), nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now())
    is_active = Column(Boolean, default=True)
    plan_type = Column(String(50), default="free")
    failed_login_attempts = Column(Integer, default=0)
    locked_until = Column(TIMESTAMP, nullable=True)

    def __repr__(self):
        return f"<User {self.email}>"


class Dataset(Base):
    """
    datasets table - har uploaded CSV/Excel file ka record.
    Asli data ek alag, dynamically-created table mein store hota hai
    (table_name column wahi table ka naam batata hai).
    """
    __tablename__ = "datasets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    name = Column(String(255), nullable=False)
    source_type = Column(String(50), nullable=False, default="csv_upload")
    table_name = Column(String(255), nullable=False)
    schema_json = Column(JSON)
    row_count = Column(Integer)
    file_size_kb = Column(Integer)
    created_at = Column(TIMESTAMP, server_default=func.now())
    last_queried_at = Column(TIMESTAMP, nullable=True)

    def __repr__(self):
        return f"<Dataset {self.name}>"


class Conversation(Base):
    """
    conversations table - one chat session, tied to a specific dataset.
    A user can have multiple conversations per dataset over time.
    """
    __tablename__ = "conversations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    dataset_id = Column(UUID(as_uuid=True), ForeignKey("datasets.id", ondelete="CASCADE"))
    title = Column(String(255), nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())

    def __repr__(self):
        return f"<Conversation {self.title}>"


class Message(Base):
    """
    messages table - each question asked and each answer given, in order.
    Storing generated_sql lets the history view show "what query produced
    this answer" later, the same way the live chat does.
    """
    __tablename__ = "messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    conversation_id = Column(UUID(as_uuid=True), ForeignKey("conversations.id", ondelete="CASCADE"))
    role = Column(String(20), nullable=False)  # 'user' or 'assistant'
    content = Column(String, nullable=False)
    generated_sql = Column(String, nullable=True)
    result_json = Column(JSON, nullable=True)
    chart_type = Column(String(50), nullable=True)
    execution_time_ms = Column(Integer, nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())

    def __repr__(self):
        return f"<Message {self.role}>"


class QueryAuditLog(Base):
    """
    query_audit_log table - security-critical record of every query attempt,
    whether it succeeded or was blocked by the validator. Used for forensic
    analysis if malicious activity (e.g. prompt injection attempts) is
    suspected later.
    """
    __tablename__ = "query_audit_log"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    dataset_id = Column(UUID(as_uuid=True), ForeignKey("datasets.id"), nullable=True)
    raw_sql_attempted = Column(String, nullable=True)
    was_blocked = Column(Boolean, default=False)
    block_reason = Column(String, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(TIMESTAMP, server_default=func.now())

    def __repr__(self):
        return f"<QueryAuditLog blocked={self.was_blocked}>"
    
    
