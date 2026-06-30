"""
Auth utilities.
Ye file password hashing aur JWT token banane/verify karne ka logic rakhti hai.
Koi bhi plain-text password kabhi database mein save nahi hota - sirf hash hota hai.
"""

import os
from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from passlib.context import CryptContext
from dotenv import load_dotenv

load_dotenv()

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))

if not JWT_SECRET_KEY:
    raise ValueError("JWT_SECRET_KEY .env file mein nahi mili!")

# Password hashing ka engine - bcrypt algorithm use karta hai (industry standard)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain_password: str) -> str:
    """Plain password lo, hash bana ke return karo (database mein yahi store hoga)."""
    return pwd_context.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Login ke waqt - user ne jo password type kiya, wo stored hash se match karta hai ya nahi."""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict) -> str:
    """
    JWT token banata hai. 'data' mein hum user ka id/email daalenge.
    Ye token login response mein wapas jata hai, frontend isay save karta hai,
    aur har request ke saath bhejta hai authentication prove karne ke liye.
    """
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return encoded_jwt


def decode_access_token(token: str) -> dict | None:
    """
    Token ko verify aur decode karta hai.
    Agar token valid hai to uske andar ka data (user id/email) return karta hai.
    Agar invalid/expired hai to None return karta hai.
    """
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        return payload
    except JWTError:
        return None