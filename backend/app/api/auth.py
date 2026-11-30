
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    decode_access_token,
)
from app.database.session import get_db
from app.models.models import User
from app.schemas.schemas import UserRegister, UserLogin, Token, UserOut


router = APIRouter(prefix="/auth", tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/token",
    auto_error=False,
)


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:

    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_access_token(token)

    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    username = payload.get("sub")

    if not username:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
        )

    user = db.query(User).filter(User.username == username).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found",
        )

    return user


def init_demo_users(db: Session):
    """Initialize demonstration users if the database is empty."""

    if db.query(User).count() == 0:

        admin = User(
            username="admin",
            email="admin@kone-elevator.internal",
            hashed_password=get_password_hash("admin123"),
            role="administrator",
            full_name="Chief Systems Administrator",
        )

        technician = User(
            username="technician",
            email="tech@kone-elevator.internal",
            hashed_password=get_password_hash("tech123"),
            role="technician",
            full_name="Senior Maintenance Technician",
        )

        db.add_all([admin, technician])
        db.commit()


@router.post("/register", response_model=UserOut)
def register(
    user_in: UserRegister,
    db: Session = Depends(get_db),
):

    username = user_in.username.strip()
    email = user_in.email.strip().lower()

    existing = db.query(User).filter(
        or_(
            User.username == username,
            func.lower(User.email) == email,
        )
    ).first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already registered",
        )

    user = User(
        username=username,
        email=email,
        hashed_password=get_password_hash(user_in.password),
        role="technician",
        full_name=(user_in.full_name or "").strip()
        or username.capitalize(),
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return user


@router.post("/login", response_model=Token)
def login(
    login_data: UserLogin,
    db: Session = Depends(get_db),
):

    identifier = login_data.username.strip()

    user = db.query(User).filter(
        or_(
            User.username == identifier,
            func.lower(User.email) == identifier.lower(),
        )
    ).first()

    if not user or not verify_password(
        login_data.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
        )

    access_token = create_access_token(
        subject=user.username,
        role=user.role,
        expires_delta=timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        ),
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "username": user.username,
        "full_name": user.full_name,
    }


@router.post("/token", response_model=Token)
def token_docs(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):

    identifier = form_data.username.strip()

    user = db.query(User).filter(
        or_(
            User.username == identifier,
            func.lower(User.email) == identifier.lower(),
        )
    ).first()

    if not user or not verify_password(
        form_data.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect username or password",
        )

    access_token = create_access_token(
        subject=user.username,
        role=user.role,
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "username": user.username,
        "full_name": user.full_name,
    }


@router.get("/me", response_model=UserOut)
def get_me(
    current_user: User = Depends(get_current_user),
):
    return current_user
