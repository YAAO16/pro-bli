from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.domain.models import ActivoFijo, PrestamoEquipo
from app.domain.schemas import ActivoFijoCreate, ActivoFijoUpdate, ActivoFijoOut
from app.api.dependencies import require_permiso
from app.infrastructure.repositories.base_repository import BaseRepository
from app.core.logging import logger  # <--- AGREGAR ESTA LÍNEA

router = APIRouter(prefix="/activos", tags=["Activos Fijos"])

@router.post("/", response_model=ActivoFijoOut, dependencies=[Depends(require_permiso("crear_activo"))])
def create_activo(activo: ActivoFijoCreate, db: Session = Depends(get_db)):
    repo = BaseRepository(ActivoFijo, db)
    if repo.db.query(ActivoFijo).filter(ActivoFijo.placa == activo.placa).first():
        raise HTTPException(status_code=400, detail="Placa ya existe")
    return repo.create(**activo.dict())

@router.get("/", response_model=List[ActivoFijoOut])
def get_activos(skip: int = Query(0, ge=0), limit: int = Query(100, ge=1, le=1000), db: Session = Depends(get_db)):
    repo = BaseRepository(ActivoFijo, db)
    return repo.get_all(skip, limit)

@router.get("/{activo_id}", response_model=ActivoFijoOut)
def get_activo(activo_id: int, db: Session = Depends(get_db)):
    repo = BaseRepository(ActivoFijo, db)
    activo = repo.get(activo_id)
    if not activo:
        raise HTTPException(status_code=404, detail="Activo no encontrado")
    return activo

@router.put("/{activo_id}", response_model=ActivoFijoOut, dependencies=[Depends(require_permiso("editar_activo"))])
def update_activo(activo_id: int, activo_update: ActivoFijoUpdate, db: Session = Depends(get_db)):
    repo = BaseRepository(ActivoFijo, db)
    activo = repo.get(activo_id)
    if not activo:
        raise HTTPException(status_code=404, detail="Activo no encontrado")
    update_data = activo_update.dict(exclude_unset=True)
    if "placa" in update_data:
        existing = repo.db.query(ActivoFijo).filter(ActivoFijo.placa == update_data["placa"], ActivoFijo.id != activo_id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Placa ya está en uso")
    for key, value in update_data.items():
        setattr(activo, key, value)
    db.commit()
    db.refresh(activo)
    return activo

@router.delete("/{activo_id}", dependencies=[Depends(require_permiso("eliminar_activo"))])
def delete_activo(activo_id: int, db: Session = Depends(get_db)):
    # Verificar si el activo existe
    activo = db.query(ActivoFijo).filter(ActivoFijo.id == activo_id).first()
    if not activo:
        raise HTTPException(status_code=404, detail="Activo no encontrado")
    
    # Verificar si tiene préstamos activos
    prestamos_activos = db.query(PrestamoEquipo).filter(
        PrestamoEquipo.activo_id == activo_id,
        PrestamoEquipo.estado.in_(["prestado", "vencido"])
    ).count()
    
    if prestamos_activos > 0:
        raise HTTPException(
            status_code=400,
            detail=f"No se puede eliminar el activo porque tiene {prestamos_activos} préstamo(s) activo(s). Devuelva el equipo primero."
        )
    
    # Si tiene préstamos devueltos, se puede eliminar (opcional: también se puede prevenir)
    prestamos_devueltos = db.query(PrestamoEquipo).filter(
        PrestamoEquipo.activo_id == activo_id,
        PrestamoEquipo.estado == "devuelto"
    ).count()
    
    if prestamos_devueltos > 0:
        # Opción 1: Permitir eliminación (los préstamos históricos quedan)
        # Opción 2: También prevenir
        # Por ahora, permitimos la eliminación si solo tiene préstamos devueltos
        logger.info(f"Eliminando activo {activo_id} con {prestamos_devueltos} préstamos históricos")
    
    # Eliminar el activo
    repo = BaseRepository(ActivoFijo, db)
    if not repo.delete(activo_id):
        raise HTTPException(status_code=404, detail="Activo no encontrado")
    
    return {"detail": "Activo eliminado correctamente"}