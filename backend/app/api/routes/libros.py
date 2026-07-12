from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.domain.models import Libro
from app.domain.schemas import LibroCreate, LibroUpdate, LibroOut
from app.api.dependencies import require_permiso, get_current_user
from app.infrastructure.repositories.base_repository import BaseRepository

router = APIRouter(prefix="/libros", tags=["Libros"])

@router.post("/", response_model=LibroOut, dependencies=[Depends(require_permiso("crear_libro"))])
def create_libro(libro: LibroCreate, db: Session = Depends(get_db)):
    repo = BaseRepository(Libro, db)
    if repo.db.query(Libro).filter(Libro.codigo == libro.codigo).first():
        raise HTTPException(status_code=400, detail="Código ya existe")
    return repo.create(**libro.dict())

@router.get("/", response_model=List[LibroOut])
def get_libros(skip: int = Query(0, ge=0), limit: int = Query(100, ge=1, le=1000), db: Session = Depends(get_db)):
    repo = BaseRepository(Libro, db)
    return repo.get_all(skip, limit)

@router.get("/{libro_id}", response_model=LibroOut)
def get_libro(libro_id: int, db: Session = Depends(get_db)):
    repo = BaseRepository(Libro, db)
    libro = repo.get(libro_id)
    if not libro:
        raise HTTPException(status_code=404, detail="Libro no encontrado")
    return libro

@router.put("/{libro_id}", response_model=LibroOut, dependencies=[Depends(require_permiso("editar_libro"))])
def update_libro(libro_id: int, libro_update: LibroUpdate, db: Session = Depends(get_db)):
    repo = BaseRepository(Libro, db)
    libro = repo.get(libro_id)
    if not libro:
        raise HTTPException(status_code=404, detail="Libro no encontrado")
    update_data = libro_update.dict(exclude_unset=True)
    # Verificar código único si se cambia
    if "codigo" in update_data:
        existing = repo.db.query(Libro).filter(Libro.codigo == update_data["codigo"], Libro.id != libro_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Código ya está en uso")
    for key, value in update_data.items():
        setattr(libro, key, value)
    db.commit()
    db.refresh(libro)
    return libro

@router.delete("/{libro_id}", dependencies=[Depends(require_permiso("eliminar_libro"))])
def delete_libro(libro_id: int, db: Session = Depends(get_db)):
    repo = BaseRepository(Libro, db)
    if not repo.delete(libro_id):
        raise HTTPException(status_code=404, detail="Libro no encontrado")
    return {"detail": "Libro eliminado"}