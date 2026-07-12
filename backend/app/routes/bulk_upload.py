from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import pandas as pd
import io
from typing import List
from datetime import datetime

from app.database import get_db
from app.schemas.bulk_upload import BulkUploadResponse, BulkUploadError
from app.core.security import get_current_user
from app.models import User

router = APIRouter(prefix="/api/bulk", tags=["bulk_upload"])

# Configuración de validación
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB
ALLOWED_EXTENSIONS = {'xlsx', 'xls', 'csv'}


def validate_file(file: UploadFile) -> None:
    """Valida que el archivo sea del tipo y tamaño permitido"""
    if not file.filename:
        raise HTTPException(status_code=400, detail="No se proporcionó nombre de archivo")
    
    ext = file.filename.split('.')[-1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Formato no permitido. Use: {', '.join(ALLOWED_EXTENSIONS)}"
        )


def read_excel_or_csv(file: UploadFile) -> pd.DataFrame:
    """Lee un archivo Excel o CSV y retorna un DataFrame"""
    try:
        contents = file.file.read()
        
        if file.filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(contents), dtype=str)
        else:
            df = pd.read_excel(io.BytesIO(contents), dtype=str)
        
        # Limpiar espacios en blanco en nombres de columnas
        df.columns = df.columns.str.strip()
        
        # Remover filas completamente vacías
        df = df.dropna(how='all')
        
        return df
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Error al leer el archivo: {str(e)}"
        )


@router.post("/books/upload", response_model=BulkUploadResponse)
async def upload_books(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Carga masiva de libros desde archivo XLSX/CSV"""
    validate_file(file)
    
    try:
        df = read_excel_or_csv(file)
        
        # Validar columnas requeridas
        required_columns = {'titulo', 'autor', 'isbn', 'anio_publicacion'}
        missing_columns = required_columns - set(df.columns)
        if missing_columns:
            raise ValueError(f"Columnas faltantes: {', '.join(missing_columns)}")
        
        errors: List[BulkUploadError] = []
        successful = 0
        
        # Procesar cada fila
        for idx, row in df.iterrows():
            row_number = idx + 2  # +2 porque la fila 1 es encabezado
            
            try:
                # Aquí va tu lógica de validación y creación de libro
                # Este es un ejemplo básico
                
                if not row.get('titulo') or not row.get('autor'):
                    errors.append(BulkUploadError(
                        row=row_number,
                        field="titulo/autor",
                        message="Título y autor son requeridos"
                    ))
                    continue
                
                # Crear el libro en la base de datos
                # book = Libro(...)
                # db.add(book)
                
                successful += 1
            except Exception as e:
                errors.append(BulkUploadError(
                    row=row_number,
                    field="general",
                    message=str(e)
                ))
        
        db.commit()
        
        return BulkUploadResponse(
            success=len(errors) == 0,
            total_records=len(df),
            successful=successful,
            failed=len(errors),
            errors=errors,
            message=f"Se cargaron {successful} de {len(df)} registros exitosamente"
        )
    
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.post("/assets/upload", response_model=BulkUploadResponse)
async def upload_assets(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Carga masiva de activos fijos desde archivo XLSX/CSV"""
    validate_file(file)
    
    try:
        df = read_excel_or_csv(file)
        
        # Validar columnas requeridas
        required_columns = {'nombre', 'codigo', 'categoria'}
        missing_columns = required_columns - set(df.columns)
        if missing_columns:
            raise ValueError(f"Columnas faltantes: {', '.join(missing_columns)}")
        
        errors: List[BulkUploadError] = []
        successful = 0
        
        # Procesar cada fila
        for idx, row in df.iterrows():
            row_number = idx + 2
            
            try:
                if not row.get('nombre') or not row.get('codigo'):
                    errors.append(BulkUploadError(
                        row=row_number,
                        field="nombre/codigo",
                        message="Nombre y código son requeridos"
                    ))
                    continue
                
                # Crear el activo en la base de datos
                # asset = Activo(...)
                # db.add(asset)
                
                successful += 1
            except Exception as e:
                errors.append(BulkUploadError(
                    row=row_number,
                    field="general",
                    message=str(e)
                ))
        
        db.commit()
        
        return BulkUploadResponse(
            success=len(errors) == 0,
            total_records=len(df),
            successful=successful,
            failed=len(errors),
            errors=errors,
            message=f"Se cargaron {successful} de {len(df)} registros exitosamente"
        )
    
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.post("/users/upload", response_model=BulkUploadResponse)
async def upload_users(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Carga masiva de usuarios desde archivo XLSX/CSV"""
    validate_file(file)
    
    try:
        df = read_excel_or_csv(file)
        
        # Validar columnas requeridas
        required_columns = {'nombre', 'email', 'rol'}
        missing_columns = required_columns - set(df.columns)
        if missing_columns:
            raise ValueError(f"Columnas faltantes: {', '.join(missing_columns)}")
        
        errors: List[BulkUploadError] = []
        successful = 0
        
        # Procesar cada fila
        for idx, row in df.iterrows():
            row_number = idx + 2
            
            try:
                if not row.get('nombre') or not row.get('email'):
                    errors.append(BulkUploadError(
                        row=row_number,
                        field="nombre/email",
                        message="Nombre y email son requeridos"
                    ))
                    continue
                
                # Validar email
                if '@' not in row.get('email', ''):
                    errors.append(BulkUploadError(
                        row=row_number,
                        field="email",
                        message="Email inválido"
                    ))
                    continue
                
                # Crear el usuario en la base de datos
                # user = User(...)
                # db.add(user)
                
                successful += 1
            except Exception as e:
                errors.append(BulkUploadError(
                    row=row_number,
                    field="general",
                    message=str(e)
                ))
        
        db.commit()
        
        return BulkUploadResponse(
            success=len(errors) == 0,
            total_records=len(df),
            successful=successful,
            failed=len(errors),
            errors=errors,
            message=f"Se cargaron {successful} de {len(df)} registros exitosamente"
        )
    
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


@router.get("/books/template")
async def download_books_template():
    """Descarga plantilla de ejemplo para libros"""
    df = pd.DataFrame({
        'titulo': ['Ejemplo de Libro'],
        'autor': ['Nombre del Autor'],
        'isbn': ['978-3-16-148410-0'],
        'anio_publicacion': [2023],
        'editorial': ['Editorial Ejemplo'],
        'cantidad': [1],
        'descripcion': ['Descripción del libro']
    })
    
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Libros')
    
    output.seek(0)
    return FileResponse(
        io.BytesIO(output.getvalue()),
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename='plantilla_libros.xlsx'
    )


@router.get("/assets/template")
async def download_assets_template():
    """Descarga plantilla de ejemplo para activos"""
    df = pd.DataFrame({
        'nombre': ['Ejemplo de Activo'],
        'codigo': ['ACT-001'],
        'categoria': ['Electrónica'],
        'descripcion': ['Descripción del activo'],
        'valor_inicial': [1000.00],
        'estado': ['Activo'],
        'ubicacion': ['Oficina 1']
    })
    
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Activos')
    
    output.seek(0)
    return FileResponse(
        io.BytesIO(output.getvalue()),
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename='plantilla_activos.xlsx'
    )


@router.get("/users/template")
async def download_users_template():
    """Descarga plantilla de ejemplo para usuarios"""
    df = pd.DataFrame({
        'nombre': ['Juan Pérez'],
        'email': ['juan@example.com'],
        'rol': ['bibliotecario'],
        'telefono': ['3001234567'],
        'estado': ['activo']
    })
    
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Usuarios')
    
    output.seek(0)
    return FileResponse(
        io.BytesIO(output.getvalue()),
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename='plantilla_usuarios.xlsx'
    )
