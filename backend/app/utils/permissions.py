from sqlalchemy.orm import Session
from app.domain.models import PermisoBibliotecario

def verificar_permiso_bibliotecario(db: Session, usuario_id: int, permiso: str) -> bool:
    return db.query(PermisoBibliotecario).filter(
        PermisoBibliotecario.usuario_id == usuario_id,
        PermisoBibliotecario.permiso == permiso,
        PermisoBibliotecario.activo == True
    ).first() is not None