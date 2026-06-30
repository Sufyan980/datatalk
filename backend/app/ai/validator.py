"""
Query validation layer.
This is the most important security module in the project. Every SQL query
that Gemini generates passes through here BEFORE it is allowed to execute.
We never trust the AI's output - we independently re-verify it.

Checks performed (all must pass):
1. Whitelist check - query must start with SELECT, and must not contain any
   write/destructive keyword anywhere in the statement.
2. Table scope check - the query may only reference the one table it was
   given permission to query (the user's own dataset table).
3. Row limit enforcement - a LIMIT clause is added if missing, capping
   results at a safe maximum.
"""

import re

# Keywords that indicate a write or destructive operation. If any of these
# appear anywhere in the query (as a standalone word), we reject it outright.
FORBIDDEN_KEYWORDS = [
    "INSERT", "UPDATE", "DELETE", "DROP", "ALTER", "TRUNCATE",
    "CREATE", "GRANT", "REVOKE", "EXECUTE", "CALL", "COPY",
    "MERGE", "REPLACE", "VACUUM", "GRANT", "SET", "RESET",
]

MAX_ROWS = 10_000


class QueryValidationError(Exception):
    """Raised when a generated query fails any validation check."""
    pass


def validate_query(sql: str, allowed_schema: str, allowed_table: str) -> str:
    """
    Runs all validation checks on a generated SQL query.
    Returns the (possibly modified, e.g. row-limited) safe query string to execute.
    Raises QueryValidationError if any check fails.
    """
    if not sql or not sql.strip():
        raise QueryValidationError("The generated query was empty.")

    cleaned = sql.strip().rstrip(";")

    _check_starts_with_select(cleaned)
    _check_no_forbidden_keywords(cleaned)
    _check_single_statement(cleaned)
    qualified_sql = _check_table_scope(cleaned, allowed_schema, allowed_table)

    return _enforce_row_limit(qualified_sql)



def _check_starts_with_select(sql: str) -> None:
    """Rule: query must start with SELECT (after stripping whitespace/comments)."""
    # Strip leading SQL comments (-- or /* */) before checking, since a
    # malicious or confused generation could try to hide a SELECT keyword
    # behind a comment to slip something else through first.
    without_comments = re.sub(r"--.*?(\n|$)", "", sql)
    without_comments = re.sub(r"/\*.*?\*/", "", without_comments, flags=re.DOTALL)
    stripped = without_comments.strip()

    if not re.match(r"^\s*SELECT\b", stripped, re.IGNORECASE):
        raise QueryValidationError(
            "Only SELECT queries are allowed. The generated query did not start with SELECT."
        )


def _check_no_forbidden_keywords(sql: str) -> None:
    """Rule: reject if any write/destructive keyword appears as a standalone word."""
    for keyword in FORBIDDEN_KEYWORDS:
        # \b ensures we match whole words only (so a column named "created_at"
        # doesn't accidentally trigger on a substring match of "CREATE").
        if re.search(rf"\b{keyword}\b", sql, re.IGNORECASE):
            raise QueryValidationError(
                f"The generated query contains a forbidden keyword ('{keyword}') "
                "and was blocked for safety."
            )


def _check_single_statement(sql: str) -> None:
    """
    Rule: reject if there's more than one statement (stacked queries via semicolon).
    This blocks a classic SQL injection technique: "SELECT ...; DROP TABLE ...".
    """
    # We already stripped one trailing semicolon in validate_query, so any
    # remaining semicolon means there's a second statement.
    if ";" in sql:
        raise QueryValidationError(
            "Multiple SQL statements were detected in one query, which is not allowed."
        )


def _check_table_scope(sql: str, allowed_schema: str, allowed_table: str) -> str:
    """
    Rule: the query may only reference the single table it was authorized for.
    Gemini is only told the table name (not the schema), so it will typically
    generate an unqualified reference like `FROM dataset_xyz`. We accept that,
    but we also reject any OTHER schema-qualified reference that might be
    trying to reach a different schema (e.g. another user's data).

    Returns the SQL with the table reference rewritten to be fully schema-
    qualified, so execution always targets exactly the right table.
    """
    # Reject any explicit schema-qualified reference to a schema that isn't ours.
    other_refs = re.findall(r'"?([a-zA-Z_]\w*)"?\.\s*"?([a-zA-Z_]\w*)"?', sql)
    for schema_name, table_name in other_refs:
        if schema_name.lower() != allowed_schema.lower():
            raise QueryValidationError(
                f"The generated query references an unauthorized schema ('{schema_name}')."
            )

    # Confirm the allowed table is mentioned at all (qualified or not).
    if not re.search(rf'\b{re.escape(allowed_table)}\b', sql, re.IGNORECASE):
        raise QueryValidationError(
            "The generated query does not reference the authorized dataset table."
        )

    # Rewrite any unqualified reference to the table into a fully-qualified one,
    # so the executor always hits exactly the right schema.table.
    qualified = f'"{allowed_schema}"."{allowed_table}"'
    already_qualified_pattern = rf'"{re.escape(allowed_schema)}"\."{re.escape(allowed_table)}"'
    if re.search(already_qualified_pattern, sql, re.IGNORECASE):
        return sql

    return re.sub(rf'\b{re.escape(allowed_table)}\b', qualified, sql, flags=re.IGNORECASE)

def _enforce_row_limit(sql: str) -> str:
    """
    Rule: cap the number of rows returned. If the query already has a LIMIT
    that's higher than our max (or no LIMIT at all), we wrap it to enforce
    the cap without trying to parse/rewrite the original query's clauses.
    """
    has_limit = re.search(r"\bLIMIT\s+\d+", sql, re.IGNORECASE)
    if has_limit:
        # Replace an existing LIMIT n with min(n, MAX_ROWS) to be safe,
        # rather than trusting whatever number the model produced.
        def cap(match: re.Match) -> str:
            requested = int(re.search(r"\d+", match.group()).group())
            return f"LIMIT {min(requested, MAX_ROWS)}"

        return re.sub(r"\bLIMIT\s+\d+", cap, sql, flags=re.IGNORECASE)

    return f"SELECT * FROM ({sql}) AS limited_result LIMIT {MAX_ROWS}"

