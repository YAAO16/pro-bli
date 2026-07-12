from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks
from sqlalchemy.orm import Session, joinedload
from typing import Optional, List
from app.core.database import get_db
from app.core.logging import logger
from app.domain.models import PrestamoEquipo, ActivoFijo
from app.domain.schemas import (
    PrestamoEquipoCreate,
    PrestamoEquipoUpdate,
    PrestamoEquipoOut
)
from app.api.dependencies import require_permiso, get_current_user
from app.infrastructure.repositories.base_repository import BaseRepository
from app.api.routes.email import enviar_correo, obtener_plantilla, generar_cuerpo_correo

router = APIRouter(prefix="/prestamos-equipos", tags=["Préstamos de Equipos"])

@router.post("/", response_model=PrestamoEquipoOut, dependencies=[Depends(require_permiso("crear_prestamo_equipo"))])
def create_prestamo(
    prestamo: PrestamoEquipoCreate,
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db),
    background_tasks: BackgroundTasks = None
):
    logger.info(f"Payload recibido en POST /prestamos-equipos: {prestamo.dict()}")
    
    # Validar que el activo exista
    activo = db.query(ActivoFijo).filter(ActivoFijo.id == prestamo.activo_id).first()
    if not activo:
        raise HTTPException(status_code=404, detail="El equipo/activo no existe")
    
    data = prestamo.dict()
    data["registrado_por"] = current_user.nombre
    repo = BaseRepository(PrestamoEquipo, db)
    nuevo_prestamo = repo.create(**data)
    
    # 📧 Enviar correo de confirmación (en segundo plano)
    try:
        plantilla = obtener_plantilla(db, "confirmacion_prestamo")
        if plantilla:
            db.refresh(nuevo_prestamo)
            nombre_material = activo.nombre_activo if activo else "Equipo"
            
            datos_plantilla = {
                "nombre_completo": data["nombre_completo"],
                "tipo_material": "Equipo",
                "nombre_material": nombre_material,
                "fecha_prestamo": nuevo_prestamo.fecha_prestamo.strftime("%d/%m/%Y"),
                "fecha_devolucion": nuevo_prestamo.fecha_devolucion_esperada.strftime("%d/%m/%Y"),
                "imagen_pie": plantilla.imagen_pie_pagina or ""
            }
            
            cuerpo = generar_cuerpo_correo(plantilla, datos_plantilla)
            if background_tasks:
                background_tasks.add_task(
                    enviar_correo,
                    data["correo_electronico"],
                    plantilla.asunto,
                    cuerpo
                )
            else:
                # Si no hay background tasks (por si acaso), enviar síncrono
                enviar_correo(data["correo_electronico"], plantilla.asunto, cuerpo)
            
            logger.info(f"Correo de confirmación encolado para {data['correo_electronico']}")
    except Exception as e:
        logger.error(f"Error al enviar correo de confirmación: {e}")
    
    return nuevo_prestamo

@router.get("/", response_model=List[PrestamoEquipoOut])
def get_prestamos(
    skip: int = 0,
    limit: int = 100,
    estado: Optional[str] = None,
    identificacion: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(PrestamoEquipo).options(joinedload(PrestamoEquipo.equipo))
    if estado:
        query = query.filter(PrestamoEquipo.estado == estado)
    if identificacion:
        query = query.filter(PrestamoEquipo.identificacion == identificacion)
    prestamos = query.offset(skip).limit(limit).all()
    
    result = []
    for p in prestamos:
        p_dict = {
            "id": p.id,
            "identificacion": p.identificacion,
            "nombre_completo": p.nombre_completo,
            "correo_electronico": p.correo_electronico,
            "telefono": p.telefono,
            "activo_id": p.activo_id,
            "activo_nombre": p.equipo.nombre_activo if p.equipo else "Sin nombre",
            "activo_placa": p.equipo.placa if p.equipo else "Sin placa",
            "fecha_prestamo": p.fecha_prestamo,
            "fecha_devolucion_esperada": p.fecha_devolucion_esperada,
            "fecha_devolucion_real": p.fecha_devolucion_real,
            "estado": p.estado,
            "observaciones": p.observaciones,
            "registrado_por": p.registrado_por,
            "fecha_creacion": p.fecha_creacion
        }
        result.append(p_dict)
    
    return result

@router.get("/{prestamo_id}", response_model=PrestamoEquipoOut)
def get_prestamo(prestamo_id: int, db: Session = Depends(get_db)):
    repo = BaseRepository(PrestamoEquipo, db)
    prestamo = repo.get(prestamo_id)
    if not prestamo:
        raise HTTPException(status_code=404, detail="Préstamo no encontrado")
    return prestamo

@router.put("/{prestamo_id}", response_model=PrestamoEquipoOut, dependencies=[Depends(require_permiso("editar_prestamo_equipo"))])
def update_prestamo(
    prestamo_id: int,
    prestamo_update: PrestamoEquipoUpdate,
    db: Session = Depends(get_db)
):
    repo = BaseRepository(PrestamoEquipo, db)
    prestamo = repo.get(prestamo_id)
    if not prestamo:
        raise HTTPException(status_code=404, detail="Préstamo no encontrado")
    
    # Actualizar solo los campos permitidos
    update_data = prestamo_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(prestamo, key, value)
    
    db.commit()
    db.refresh(prestamo)
    
    # Cargar la relación equipo manualmente
    prestamo.equipo = db.query(ActivoFijo).filter(ActivoFijo.id == prestamo.activo_id).first()
    
    # Construir respuesta completa
    result = {
        "id": prestamo.id,
        "identificacion": prestamo.identificacion,
        "nombre_completo": prestamo.nombre_completo,
        "correo_electronico": prestamo.correo_electronico,
        "telefono": prestamo.telefono,
        "activo_id": prestamo.activo_id,
        "activo_nombre": prestamo.equipo.nombre_activo if prestamo.equipo else "Sin nombre",
        "activo_placa": prestamo.equipo.placa if prestamo.equipo else "Sin placa",
        "fecha_prestamo": prestamo.fecha_prestamo,
        "fecha_devolucion_esperada": prestamo.fecha_devolucion_esperada,
        "fecha_devolucion_real": prestamo.fecha_devolucion_real,
        "estado": prestamo.estado,
        "observaciones": prestamo.observaciones,
        "registrado_por": prestamo.registrado_por,
        "fecha_creacion": prestamo.fecha_creacion
    }
    
    return result

@router.delete("/{prestamo_id}", dependencies=[Depends(require_permiso("eliminar_prestamo_equipo"))])
def delete_prestamo(prestamo_id: int, db: Session = Depends(get_db)):
    repo = BaseRepository(PrestamoEquipo, db)
    if not repo.delete(prestamo_id):
        raise HTTPException(status_code=404, detail="Préstamo no encontrado")
    return {"detail": "Préstamo eliminado"}