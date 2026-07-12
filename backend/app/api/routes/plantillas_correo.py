from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.domain.models import PlantillaCorreo
from app.domain.schemas import PlantillaCorreoCreate, PlantillaCorreoUpdate, PlantillaCorreoOut
from app.api.dependencies import require_permiso
from app.infrastructure.repositories.base_repository import BaseRepository

router = APIRouter(prefix="/plantillas-correo", tags=["Plantillas Correo"])

@router.post("/", response_model=PlantillaCorreoOut, dependencies=[Depends(require_permiso("crear_plantilla"))])
def create_plantilla(plantilla: PlantillaCorreoCreate, db: Session = Depends(get_db)):
    repo = BaseRepository(PlantillaCorreo, db)
    if repo.db.query(PlantillaCorreo).filter(PlantillaCorreo.nombre == plantilla.nombre).first():
        raise HTTPException(status_code=400, detail="Nombre de plantilla ya existe")
    return repo.create(**plantilla.dict())

@router.get("/", response_model=List[PlantillaCorreoOut])
def get_plantillas(skip: int = Query(0, ge=0), limit: int = Query(100, ge=1, le=1000), db: Session = Depends(get_db)):
    repo = BaseRepository(PlantillaCorreo, db)
    return repo.get_all(skip, limit)

@router.get("/{plantilla_id}", response_model=PlantillaCorreoOut)
def get_plantilla(plantilla_id: int, db: Session = Depends(get_db)):
    repo = BaseRepository(PlantillaCorreo, db)
    plantilla = repo.get(plantilla_id)
    if not plantilla:
        raise HTTPException(status_code=404, detail="Plantilla no encontrada")
    return plantilla

@router.put("/{plantilla_id}", response_model=PlantillaCorreoOut, dependencies=[Depends(require_permiso("editar_plantilla"))])
def update_plantilla(plantilla_id: int, plantilla_update: PlantillaCorreoUpdate, db: Session = Depends(get_db)):
    repo = BaseRepository(PlantillaCorreo, db)
    plantilla = repo.get(plantilla_id)
    if not plantilla:
        raise HTTPException(status_code=404, detail="Plantilla no encontrada")
    for key, value in plantilla_update.dict(exclude_unset=True).items():
        setattr(plantilla, key, value)
    db.commit()
    db.refresh(plantilla)
    return plantilla

@router.delete("/{plantilla_id}", dependencies=[Depends(require_permiso("eliminar_plantilla"))])
def delete_plantilla(plantilla_id: int, db: Session = Depends(get_db)):
    repo = BaseRepository(PlantillaCorreo, db)
    if not repo.delete(plantilla_id):
        raise HTTPException(status_code=404, detail="Plantilla no encontrada")
    return {"detail": "Plantilla eliminada"}