from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from datetime import datetime
from app.core.database import get_db
from app.core.security import decode_token
from app.domain.models import Usuario, RolEnum
from app.infrastructure.repositories.usuario_repository import UsuarioRepository
from app.utils.permissions import verificar_permiso_bibliotecario
from app.core.logging import logger

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")

async def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> Usuario:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudieron validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_token(token)
    if not payload:
        raise credentials_exception
    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Tipo de token incorrecto, use /auth/refresh")
    username: str = payload.get("sub")
    if username is None:
        raise credentials_exception

    repo = UsuarioRepository(db)
    user = repo.get_by_usuario(username)
    if not user:
        raise credentials_exception
    if not user.activo:
        raise HTTPException(status_code=403, detail="Usuario desactivado")
    # Actualizar último acceso (cada petición autenticada)
    user.ultimo_acceso = datetime.utcnow()
    db.commit()
    return user

def require_admin(current_user: Usuario = Depends(get_current_user)):
    if current_user.rol != RolEnum.administrador:
        raise HTTPException(status_code=403, detail="Solo administradores")
    return current_user

def require_bibliotecario(current_user: Usuario = Depends(get_current_user)):
    if current_user.rol not in [RolEnum.administrador, RolEnum.bibliotecario]:
        raise HTTPException(status_code=403, detail="No autorizado")
    return current_user

def require_permiso(permiso_requerido: str):
    async def dependency(current_user: Usuario = Depends(get_current_user), db: Session = Depends(get_db)):
        if current_user.rol == RolEnum.administrador:
            return current_user
        if not verificar_permiso_bibliotecario(db, current_user.id, permiso_requerido):
            raise HTTPException(status_code=403, detail=f"Permiso '{permiso_requerido}' no otorgado")
        return current_user
    return dependency