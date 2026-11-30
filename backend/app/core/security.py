from datetime import datetime, timedelta, timezone
from typing import Optional, Union, Any
import hashlib
from jose import jwt
import bcrypt
from app.core.config import settings

_BCRYPT_SHA256_PREFIX = "bcrypt-sha256$"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        if hashed_password.startswith(_BCRYPT_SHA256_PREFIX):
            password_bytes = hashlib.sha256(plain_password.encode("utf-8")).hexdigest().encode("ascii")
            bcrypt_hash = hashed_password[len(_BCRYPT_SHA256_PREFIX):].encode("ascii")
            return bcrypt.checkpw(password_bytes, bcrypt_hash)

        # Existing accounts use bcrypt directly, which truncates inputs at 72 bytes.
        password_bytes = plain_password.encode("utf-8")[:72]
        return bcrypt.checkpw(password_bytes, hashed_password.encode("ascii"))
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    password_bytes = hashlib.sha256(password.encode("utf-8")).hexdigest().encode("ascii")
    salt = bcrypt.gensalt()
    bcrypt_hash = bcrypt.hashpw(password_bytes, salt).decode("ascii")
    return f"{_BCRYPT_SHA256_PREFIX}{bcrypt_hash}"

def create_access_token(subject: Union[str, Any], role: str, expires_delta: Optional[timedelta] = None) -> str:
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "role": role
    }
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except Exception:
        return None
