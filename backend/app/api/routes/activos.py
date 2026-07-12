from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import io
import pandas as pd
from fastapi.responses import StreamingResponse
from datetime import datetime
from app.core.database import get_db
from app.core.logging import logger
from app.domain.models import ActivoFijo, PrestamoEquipo
from app.domain.schemas import ActivoFijoCreate, ActivoFijoUpdate, ActivoFijoOut
from app.api.dependencies import require_permiso
from app.infrastructure.repositories.base_repository import BaseRepository

router = APIRouter(prefix="/activos", tags=["Activos Fijos"])

# ==================== RUTAS FIJAS ====================

@router.get("/plantilla", dependencies=[Depends(require_permiso("crear_activo"))])
def descargar_plantilla_activos():
    """Descarga una plantilla Excel vacía para activos fijos."""
    try:
        df = pd.DataFrame(columns=[
            'placa', 'codigo', 'nombre_activo', 'fecha_ingreso', 'fecha_adquisicion',
            'tipo_ingreso', 'estado', 'valor_adquisicion', 'vida_util_meses'
        ])
        df.loc[0] = ['EQ-9999', 'COD-9999', 'Ejemplo de activo', '2024-01-01', '2024-01-01',
                     'Compra', 'Activo', 1000.00, 60]
        
        output = io.BytesIO()
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Activos')
        output.seek(0)
        
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=plantilla_activos.xlsx"}
        )
    except Exception as e:
        logger.error(f"Error al generar plantilla de activos: {e}")
        raise HTTPException(500, f"Error al generar plantilla: {str(e)}")


@router.post("/importar", dependencies=[Depends(require_permiso("crear_activo"))])
async def importar_activos(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Importa activos fijos desde un archivo Excel o CSV."""
    if not file.filename.endswith(('.xlsx', '.xls', '.csv')):
        raise HTTPException(400, "Formato de archivo no soportado. Use .xlsx, .xls o .csv")
    
    try:
        content = await file.read()
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(content))
        else:
            df = pd.read_excel(io.BytesIO(content), engine='openpyxl')
        
        columnas_requeridas = ['placa', 'nombre_activo', 'fecha_ingreso', 'fecha_adquisicion',
                               'valor_adquisicion', 'vida_util_meses']
        for col in columnas_requeridas:
            if col not in df.columns:
                raise HTTPException(400, f"Falta la columna '{col}' en el archivo")
        
        df = df.fillna('')
        activos_creados = 0
        activos_actualizados = 0
        errores = []
        
        for idx, row in df.iterrows():
            try:
                placa = str(row.get('placa', '')).strip()
                if not placa:
                    errores.append(f"Fila {idx+2}: placa es obligatoria")
                    continue
                
                # Validar fechas
                fecha_ingreso = row.get('fecha_ingreso')
                fecha_adquisicion = row.get('fecha_adquisicion')
                if isinstance(fecha_ingreso, str):
                    try:
                        fecha_ingreso = datetime.strptime(fecha_ingreso, '%Y-%m-%d').date()
                    except ValueError:
                        errores.append(f"Fila {idx+2}: fecha_ingreso inválida (use YYYY-MM-DD)")
                        continue
                if isinstance(fecha_adquisicion, str):
                    try:
                        fecha_adquisicion = datetime.strptime(fecha_adquisicion, '%Y-%m-%d').date()
                    except ValueError:
                        errores.append(f"Fila {idx+2}: fecha_adquisicion inválida (use YYYY-MM-DD)")
                        continue
                
                valor_adquisicion = float(row.get('valor_adquisicion', 0))
                vida_util_meses = int(row.get('vida_util_meses', 0))
                if vida_util_meses <= 0:
                    errores.append(f"Fila {idx+2}: vida útil debe ser mayor que 0")
                    continue
                
                codigo = str(row.get('codigo', '')).strip() or None
                nombre_activo = str(row.get('nombre_activo', '')).strip()
                tipo_ingreso = str(row.get('tipo_ingreso', '')).strip() or None
                estado = str(row.get('estado', 'Activo')).strip() or 'Activo'
                
                if not nombre_activo:
                    errores.append(f"Fila {idx+2}: nombre_activo es obligatorio")
                    continue
                
                activo_existente = db.query(ActivoFijo).filter(ActivoFijo.placa == placa).first()
                if activo_existente:
                    activo_existente.codigo = codigo
                    activo_existente.nombre_activo = nombre_activo
                    activo_existente.fecha_ingreso = fecha_ingreso
                    activo_existente.fecha_adquisicion = fecha_adquisicion
                    activo_existente.tipo_ingreso = tipo_ingreso
                    activo_existente.estado = estado
                    activo_existente.valor_adquisicion = valor_adquisicion
                    activo_existente.vida_util_meses = vida_util_meses
                    activos_actualizados += 1
                else:
                    nuevo_activo = ActivoFijo(
                        placa=placa,
                        codigo=codigo,
                        nombre_activo=nombre_activo,
                        fecha_ingreso=fecha_ingreso,
                        fecha_adquisicion=fecha_adquisicion,
                        tipo_ingreso=tipo_ingreso,
                        estado=estado,
                        valor_adquisicion=valor_adquisicion,
                        vida_util_meses=vida_util_meses
                    )
                    db.add(nuevo_activo)
                    activos_creados += 1
            except Exception as e:
                errores.append(f"Fila {idx+2}: {str(e)}")
        
        db.commit()
        
        return {
            "mensaje": "Importación completada",
            "creados": activos_creados,
            "actualizados": activos_actualizados,
            "errores": errores
        }
    
    except Exception as e:
        logger.error(f"Error en importación de activos: {e}")
        raise HTTPException(500, f"Error al procesar el archivo: {str(e)}")


# ==================== RUTAS CON PARÁMETROS ====================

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
    # Verificar si tiene préstamos activos
    prestamos_activos = db.query(PrestamoEquipo).filter(
        PrestamoEquipo.activo_id == activo_id,
        PrestamoEquipo.estado.in_(["prestado", "vencido"])
    ).count()
    
    if prestamos_activos > 0:
        raise HTTPException(
            status_code=400,
            detail=f"No se puede eliminar el activo porque tiene {prestamos_activos} préstamo(s) activo(s)."
        )
    
    repo = BaseRepository(ActivoFijo, db)
    if not repo.delete(activo_id):
        raise HTTPException(status_code=404, detail="Activo no encontrado")
    return {"detail": "Activo eliminado correctamente"}