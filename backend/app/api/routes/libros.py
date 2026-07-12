from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import io
import pandas as pd
from fastapi.responses import StreamingResponse
from app.core.database import get_db
from app.core.logging import logger
from app.domain.models import Libro
from app.domain.schemas import LibroCreate, LibroUpdate, LibroOut
from app.api.dependencies import require_permiso, get_current_user
from app.infrastructure.repositories.base_repository import BaseRepository

router = APIRouter(prefix="/libros", tags=["Libros"])

# ==================== RUTAS FIJAS (sin parámetros variables) ====================

@router.get("/plantilla", dependencies=[Depends(require_permiso("crear_libro"))])
def descargar_plantilla_libros():
    """Descarga una plantilla Excel vacía para libros."""
    try:
        df = pd.DataFrame(columns=[
            'codigo', 'titulo', 'autor', 'ubicacion', 'observacion'
        ])
        # Agregar una fila de ejemplo
        df.loc[0] = ['PYS-9999', 'Ejemplo de título', 'Autor Ejemplo', 'Estante A1', 'Observación de prueba']
        
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Libros')
        output.seek(0)
        
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=plantilla_libros.xlsx"}
        )
    except Exception as e:
        logger.error(f"Error al generar plantilla: {e}")
        raise HTTPException(500, f"Error al generar plantilla: {str(e)}")


@router.post("/importar", dependencies=[Depends(require_permiso("crear_libro"))])
async def importar_libros(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Importa libros desde un archivo Excel o CSV."""
    if not file.filename.endswith(('.xlsx', '.xls', '.csv')):
        raise HTTPException(400, "Formato de archivo no soportado. Use .xlsx, .xls o .csv")
    
    try:
        content = await file.read()
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(content))
        else:
            df = pd.read_excel(io.BytesIO(content), engine='openpyxl')
        
        columnas_requeridas = ['codigo', 'titulo']
        for col in columnas_requeridas:
            if col not in df.columns:
                raise HTTPException(400, f"Falta la columna '{col}' en el archivo")
        
        df = df.fillna('')
        libros_creados = 0
        libros_actualizados = 0
        errores = []
        
        for idx, row in df.iterrows():
            try:
                codigo = str(row.get('codigo', '')).strip()
                titulo = str(row.get('titulo', '')).strip()
                autor = str(row.get('autor', '')).strip() or None
                ubicacion = str(row.get('ubicacion', '')).strip() or None
                observacion = str(row.get('observacion', '')).strip() or None
                
                if not codigo or not titulo:
                    errores.append(f"Fila {idx+2}: código y título son obligatorios")
                    continue
                
                libro_existente = db.query(Libro).filter(Libro.codigo == codigo).first()
                if libro_existente:
                    libro_existente.titulo = titulo
                    libro_existente.autor = autor
                    libro_existente.ubicacion = ubicacion
                    libro_existente.observacion = observacion
                    libros_actualizados += 1
                else:
                    nuevo_libro = Libro(
                        codigo=codigo,
                        titulo=titulo,
                        autor=autor,
                        ubicacion=ubicacion,
                        observacion=observacion
                    )
                    db.add(nuevo_libro)
                    libros_creados += 1
            except Exception as e:
                errores.append(f"Fila {idx+2}: {str(e)}")
        
        db.commit()
        
        return {
            "mensaje": "Importación completada",
            "creados": libros_creados,
            "actualizados": libros_actualizados,
            "errores": errores
        }
    
    except Exception as e:
        logger.error(f"Error en importación: {e}")
        raise HTTPException(500, f"Error al procesar el archivo: {str(e)}")


# ==================== RUTAS CON PARÁMETROS VARIABLES (/{id}) ====================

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