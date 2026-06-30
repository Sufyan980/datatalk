"""
Rate limiting setup.
Uses slowapi (a production-proven rate limiting library for FastAPI) to
protect the API from abuse and runaway costs - particularly important for
the /query/ask endpoint, since every request triggers a paid-tier-capable
Gemini API call.

Security spec: ~100 requests/minute per user/IP for general API endpoints.
This guards against both denial-of-service style abuse and accidental cost
explosions if a bug or bot ever ends up calling the API in a tight loop.
"""

from slowapi import Limiter
from slowapi.util import get_remote_address

# Rate limit by client IP address. For a logged-in single-server app this is
# a reasonable default; if multiple users share an IP (e.g. an office NAT),
# the limit (100/minute) is generous enough that this is unlikely to cause
# false positives in normal use.
limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["100/minute"],
    headers_enabled=True,  # adds X-RateLimit-* headers to responses, useful for verification and client-side retry logic
)
