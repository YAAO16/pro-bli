from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import datetime
from app.core.database import get_db
from app.core.security import verify_password, create_access_token, create_refresh_token, decode_token
from app.core.config import settings
from app.infrastructure.repositories.usuario_repository import UsuarioRepository
from app.domain.schemas import TokenResponse, RefreshTokenRequest
from app.api.dependencies import get_current_user
from app.core.logging import logger

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/token", response_model=TokenResponse)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    repo = UsuarioRepository(db)
    user = repo.get_by_usuario(form_data.username)
    if not user or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Usuario o contraseña incorrectos")
    user.ultimo_acceso = datetime.utcnow()
    db.commit()
    access_token = create_access_token(data={"sub": user.usuario, "rol": user.rol.value})
    refresh_token = create_refresh_token(data={"sub": user.usuario})
    logger.info(f"Login exitoso: {user.usuario}")
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    }

@router.post("/refresh", response_model=TokenResponse)
def refresh_token(req: RefreshTokenRequest, db: Session = Depends(get_db)):
    payload = decode_token(req.refresh_token)
    if not payload:
        raise HTTPException(status_code=401, detail="Refresh token inválido o expirado")
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Tipo de token incorrecto")
    username = payload.get("sub")
    if not username:
        raise HTTPException(status_code=401, detail="Usuario no encontrado en token")
    repo = UsuarioRepository(db)
    user = repo.get_by_usuario(username)
    if not user or not user.activo:
        raise HTTPException(status_code=401, detail="Usuario inactivo o no existe")
    user.ultimo_acceso = datetime.utcnow()
    db.commit()
    new_access = create_access_token(data={"sub": user.usuario, "rol": user.rol.value})
    new_refresh = create_refresh_token(data={"sub": user.usuario})
    logger.info(f"Refresh token para: {user.usuario}")
    return {
        "access_token": new_access,
        "refresh_token": new_refresh,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    }

@router.get("/me")
def get_me(current_user = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "nombre": current_user.nombre,
        "usuario": current_user.usuario,
        "rol": current_user.rol,
        "ultimo_acceso": current_user.ultimo_acceso,
        "activo": current_user.activo
    }

@router.get("/session-info")
def get_session_info(current_user = Depends(get_current_user)):
    return {
        "usuario": current_user.usuario,
        "ultimo_acceso": current_user.ultimo_acceso,
        "tiempo_expiracion_minutos": settings.ACCESS_TOKEN_EXPIRE_MINUTES
    }