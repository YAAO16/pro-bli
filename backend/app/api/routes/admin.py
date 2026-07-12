from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, date
from typing import Optional
import re
import subprocess
import os
import subprocess
import os
import tempfile
import platform
from app.core.database import engine, get_db
from app.core.logging import logger
from app.core.config import settings
from app.api.dependencies import require_admin
from app.domain.schemas import AddColumnRequest, ConfiguracionUpdate
from app.domain.models import (
    Usuario, Libro, ActivoFijo, PrestamoLibro, PrestamoEquipo,
    ConfiguracionSistema, LogAuditoria
)
from fastapi.responses import FileResponse

router = APIRouter(prefix="/admin", tags=["Administración"])

@router.post("/add-column", dependencies=[Depends(require_admin)])
def add_column(req: AddColumnRequest):
    tablas_permitidas = [
        "usuarios", "activos_fijos", "libros", "plantillas_correo",
        "prestamos_libros", "prestamos_equipos", "permisos_bibliotecario"
    ]
    if req.tabla not in tablas_permitidas:
        raise HTTPException(status_code=400, detail="Tabla no permitida")
    if not re.match(r'^[a-zA-Z_][a-zA-Z0-9_]*$', req.columna):
        raise HTTPException(status_code=400, detail="Nombre de columna inválido")
    tipo_sql = req.tipo.upper()
    tipo_mapping = {
        "STRING": "VARCHAR(255)", "TEXT": "TEXT", "INT": "INT",
        "INTEGER": "INT", "FLOAT": "FLOAT", "DECIMAL": "DECIMAL(15,2)",
        "DATE": "DATE", "BOOLEAN": "BOOLEAN"
    }
    if tipo_sql in tipo_mapping:
        tipo_sql = tipo_mapping[tipo_sql]
    nullable = "NULL" if req.nullable else "NOT NULL"
    default = f"DEFAULT {req.default}" if req.default is not None else ""
    sql = f"ALTER TABLE {req.tabla} ADD COLUMN {req.columna} {tipo_sql} {nullable} {default}"
    try:
        with engine.connect() as conn:
            conn.execute(text(sql))
            conn.commit()
        logger.info(f"Columna {req.columna} agregada a {req.tabla} por admin")
    except Exception as e:
        logger.error(f"Error al agregar columna: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    return {"detail": f"Columna {req.columna} agregada a {req.tabla}"}

router_dashboard = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router_dashboard.get("/metrics", dependencies=[Depends(require_admin)])
def get_metrics(db: Session = Depends(get_db)):
    total_usuarios = db.query(Usuario).count()
    total_libros = db.query(Libro).count()
    total_activos = db.query(ActivoFijo).count()
    prestamos_libros_activos = db.query(PrestamoLibro).filter(PrestamoLibro.estado == "prestado").count()
    prestamos_equipos_activos = db.query(PrestamoEquipo).filter(PrestamoEquipo.estado == "prestado").count()
    prestamos_vencidos_libros = db.query(PrestamoLibro).filter(
        PrestamoLibro.estado == "vencido"
    ).count()
    prestamos_vencidos_equipos = db.query(PrestamoEquipo).filter(
        PrestamoEquipo.estado == "vencido"
    ).count()
    
    # Préstamos por mes (últimos 12 meses)
    hoy = datetime.now().date()
    meses = []
    datos = []
    for i in range(12, 0, -1):
        mes_actual = hoy.replace(day=1) - timedelta(days=(i-1)*30)
        mes_siguiente = mes_actual.replace(day=28) + timedelta(days=4)
        mes_siguiente = mes_siguiente.replace(day=1)
        count = db.query(PrestamoLibro).filter(
            PrestamoLibro.fecha_prestamo >= mes_actual,
            PrestamoLibro.fecha_prestamo < mes_siguiente
        ).count()
        count += db.query(PrestamoEquipo).filter(
            PrestamoEquipo.fecha_prestamo >= mes_actual,
            PrestamoEquipo.fecha_prestamo < mes_siguiente
        ).count()
        meses.append(mes_actual.strftime("%b %Y"))
        datos.append(count)
    
    return {
        "total_usuarios": total_usuarios,
        "total_libros": total_libros,
        "total_activos": total_activos,
        "prestamos_activos": prestamos_libros_activos + prestamos_equipos_activos,
        "prestamos_vencidos": prestamos_vencidos_libros + prestamos_vencidos_equipos,
        "prestamos_por_mes": {
            "meses": meses,
            "datos": datos
        }
    }

@router_dashboard.get("/logs", dependencies=[Depends(require_admin)])
def get_logs(
    skip: int = 0,
    limit: int = 100,
    usuario_id: Optional[int] = None,
    entidad: Optional[str] = None,
    fecha_desde: Optional[date] = None,
    fecha_hasta: Optional[date] = None,
    db: Session = Depends(get_db)
):
    query = db.query(LogAuditoria)
    if usuario_id:
        query = query.filter(LogAuditoria.usuario_id == usuario_id)
    if entidad:
        query = query.filter(LogAuditoria.entidad == entidad)
    if fecha_desde:
        query = query.filter(LogAuditoria.fecha >= fecha_desde)
    if fecha_hasta:
        query = query.filter(LogAuditoria.fecha <= fecha_hasta)
    
    total = query.count()
    logs = query.order_by(LogAuditoria.fecha.desc()).offset(skip).limit(limit).all()
    
    return {
        "total": total,
        "logs": logs
    }

@router_dashboard.get("/configuracion", dependencies=[Depends(require_admin)])
def get_configuracion(db: Session = Depends(get_db)):
    configs = db.query(ConfiguracionSistema).all()
    return {c.clave: c.valor for c in configs}

@router_dashboard.put("/configuracion/{clave}", dependencies=[Depends(require_admin)])
def update_configuracion(clave: str, data: ConfiguracionUpdate, db: Session = Depends(get_db)):
    config = db.query(ConfiguracionSistema).filter(ConfiguracionSistema.clave == clave).first()
    if not config:
        raise HTTPException(404, "Configuración no encontrada")
    config.valor = data.valor
    db.commit()
    return {"detail": "Configuración actualizada"}


@router_dashboard.get("/backup", dependencies=[Depends(require_admin)])
def backup_database():
    try:
        # Determinar el sistema operativo
        sistema = platform.system()
        
        # Parsear URL de la base de datos
        db_url = settings.DATABASE_URL
        import urllib.parse
        parsed = urllib.parse.urlparse(db_url)
        user = parsed.username
        password = parsed.password or ""
        host = parsed.hostname or "localhost"
        dbname = parsed.path.lstrip('/')
        
        # Generar nombre del archivo
        filename = f"backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.sql"
        
        # Usar directorio temporal
        temp_dir = tempfile.gettempdir()
        filepath = os.path.join(temp_dir, filename)
        
        # Comando según sistema operativo
        if sistema == "Windows":
            # En Windows, buscar mysqldump en PATH o en instalación típica
            mysqldump_path = "mysqldump"
            # Intentar rutas comunes de instalación de MySQL
            posibles_rutas = [
                r"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysqldump.exe",
                r"C:\Program Files\MySQL\MySQL Server 5.7\bin\mysqldump.exe",
                r"C:\xampp\mysql\bin\mysqldump.exe",
                r"C:\wamp64\bin\mysql\mysql8.0.31\bin\mysqldump.exe",
            ]
            for ruta in posibles_rutas:
                if os.path.exists(ruta):
                    mysqldump_path = ruta
                    break
            
            cmd = f'"{mysqldump_path}" -h {host} -u {user} -p{password} {dbname} > "{filepath}"'
            logger.info(f"Ejecutando comando: {cmd}")
            subprocess.run(cmd, shell=True, check=True, capture_output=True, text=True)
        else:
            # Linux/Mac
            cmd = f"mysqldump -h {host} -u {user} -p{password} {dbname} > {filepath}"
            subprocess.run(cmd, shell=True, check=True, capture_output=True, text=True)
        
        # Verificar que el archivo se creó
        if not os.path.exists(filepath) or os.path.getsize(filepath) == 0:
            raise Exception("El respaldo se generó vacío o no se pudo crear")
        
        logger.info(f"Respaldo generado: {filepath}")
        
        return FileResponse(
            filepath,
            media_type="application/sql",
            filename=filename,
            background=lambda: os.unlink(filepath)  # Eliminar después de descargar
        )
    except Exception as e:
        logger.error(f"Error en backup: {str(e)}")
        raise HTTPException(500, f"Error al generar respaldo: {str(e)}")