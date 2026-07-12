from sqlalchemy.orm import Session
from app.domain.models import Usuario
from app.infrastructure.repositories.base_repository import BaseRepository
from typing import Optional

class UsuarioRepository(BaseRepository[Usuario]):
    def __init__(self, db: Session):
        super().__init__(Usuario, db)

    def get_by_usuario(self, usuario: str) -> Optional[Usuario]:
        return self.db.query(Usuario).filter(Usuario.usuario == usuario).first()