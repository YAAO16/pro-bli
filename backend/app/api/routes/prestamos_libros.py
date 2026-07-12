from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from typing import Optional, List
from app.core.database import get_db
from app.core.logging import logger  # <--- AGREGAR ESTA LÍNEA
from app.domain.models import PrestamoLibro, Libro
from app.domain.schemas import PrestamoLibroCreate, PrestamoLibroUpdate, PrestamoLibroOut
from app.api.dependencies import require_permiso, get_current_user
from app.infrastructure.repositories.base_repository import BaseRepository
from fastapi import APIRouter, Depends, HTTPException, Query, BackgroundTasks  # <--- Agregar BackgroundTasks
from app.api.routes.email import enviar_correo, obtener_plantilla, generar_cuerpo_correo  # <--- Importar funciones

router = APIRouter(prefix="/prestamos-libros", tags=["Préstamos de Libros"])

@router.post("/", response_model=PrestamoLibroOut, dependencies=[Depends(require_permiso("crear_prestamo_libro"))])
def create_prestamo(
    prestamo: PrestamoLibroCreate,
    current_user = Depends(get_current_user),
    db: Session = Depends(get_db),
    background_tasks: BackgroundTasks = None  # <--- Agregar BackgroundTasks
):
    logger.info(f"Payload recibido en POST /prestamos-libros: {prestamo.dict()}")
    
    data = prestamo.dict()
    data["registrado_por"] = current_user.nombre
    repo = BaseRepository(PrestamoLibro, db)
    nuevo_prestamo = repo.create(**data)
    
    # 📧 Enviar correo de confirmación (en segundo plano)
    try:
        plantilla = obtener_plantilla(db, "confirmacion_prestamo")
        if plantilla:
            # Obtener el título del libro (cargar relación)
            db.refresh(nuevo_prestamo)  # Asegurar que la relación esté cargada
            nombre_material = nuevo_prestamo.libro.titulo if nuevo_prestamo.libro else "Libro"
            
            datos_plantilla = {
                "nombre_completo": data["nombre_completo"],
                "tipo_material": "Libro",
                "nombre_material": nombre_material,
                "fecha_prestamo": nuevo_prestamo.fecha_prestamo.strftime("%d/%m/%Y"),
                "fecha_devolucion": nuevo_prestamo.fecha_devolucion_esperada.strftime("%d/%m/%Y"),
                "imagen_pie": plantilla.imagen_pie_pagina or ""
            }
            
            cuerpo = generar_cuerpo_correo(plantilla, datos_plantilla)
            background_tasks.add_task(
                enviar_correo,
                data["correo_electronico"],
                plantilla.asunto,
                cuerpo
            )
            logger.info(f"Correo de confirmación encolado para {data['correo_electronico']}")
    except Exception as e:
        logger.error(f"Error al enviar correo de confirmación: {e}")
    
    return nuevo_prestamo

@router.get("/", response_model=List[PrestamoLibroOut])
def get_prestamos(
    skip: int = 0,
    limit: int = 100,
    estado: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(PrestamoLibro).options(joinedload(PrestamoLibro.libro))
    if estado:
        query = query.filter(PrestamoLibro.estado == estado)
    prestamos = query.offset(skip).limit(limit).all()
    
    result = []
    for p in prestamos:
        p_dict = {
            "id": p.id,
            "identificacion": p.identificacion,
            "nombre_completo": p.nombre_completo,
            "correo_electronico": p.correo_electronico,
            "telefono": p.telefono,
            "libro_id": p.libro_id,
            "libro_titulo": p.libro.titulo if p.libro else "Sin título",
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

@router.get("/{prestamo_id}", response_model=PrestamoLibroOut)
def get_prestamo(prestamo_id: int, db: Session = Depends(get_db)):
    repo = BaseRepository(PrestamoLibro, db)
    prestamo = repo.get(prestamo_id)
    if not prestamo:
        raise HTTPException(status_code=404, detail="Préstamo no encontrado")
    return prestamo

@router.put("/{prestamo_id}", response_model=PrestamoLibroOut, dependencies=[Depends(require_permiso("editar_prestamo_libro"))])
def update_prestamo(prestamo_id: int, prestamo_update: PrestamoLibroUpdate, db: Session = Depends(get_db)):
    repo = BaseRepository(PrestamoLibro, db)
    prestamo = repo.get(prestamo_id)
    if not prestamo:
        raise HTTPException(status_code=404, detail="Préstamo no encontrado")
    for key, value in prestamo_update.dict(exclude_unset=True).items():
        setattr(prestamo, key, value)
    db.commit()
    db.refresh(prestamo)
    return prestamo

@router.delete("/{prestamo_id}", dependencies=[Depends(require_permiso("eliminar_prestamo_libro"))])
def delete_prestamo(prestamo_id: int, db: Session = Depends(get_db)):
    repo = BaseRepository(PrestamoLibro, db)
    if not repo.delete(prestamo_id):
        raise HTTPException(status_code=404, detail="Préstamo no encontrado")
    return {"detail": "Préstamo eliminado"}