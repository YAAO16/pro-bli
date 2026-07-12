from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.domain.models import Usuario, Libro, ActivoFijo, PrestamoLibro, PrestamoEquipo
from app.api.dependencies import require_admin, require_bibliotecario
from datetime import datetime, timedelta

# ==================== ROUTER ADMIN ====================
router = APIRouter(prefix="/dashboard", tags=["Dashboard Administrador"])

@router.get("/metrics", dependencies=[Depends(require_admin)])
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


# ==================== ROUTER BIBLIOTECARIO ====================
router_bibliotecario = APIRouter(prefix="/bibliotecario", tags=["Dashboard Bibliotecario"])

@router_bibliotecario.get("/dashboard", dependencies=[Depends(require_bibliotecario)])
def get_bibliotecario_dashboard(db: Session = Depends(get_db)):
    hoy = datetime.now().date()
    hace_3_dias = hoy - timedelta(days=3)
    
    # Métricas básicas
    total_libros = db.query(Libro).count()
    total_activos = db.query(ActivoFijo).count()
    
    # Préstamos de libros
    prestamos_libros_activos = db.query(PrestamoLibro).filter(
        PrestamoLibro.estado == "prestado"
    ).count()
    prestamos_libros_vencidos = db.query(PrestamoLibro).filter(
        PrestamoLibro.estado == "vencido"
    ).count()
    
    # Préstamos de equipos
    prestamos_equipos_activos = db.query(PrestamoEquipo).filter(
        PrestamoEquipo.estado == "prestado"
    ).count()
    prestamos_equipos_vencidos = db.query(PrestamoEquipo).filter(
        PrestamoEquipo.estado == "vencido"
    ).count()
    
    prestamos_activos = prestamos_libros_activos + prestamos_equipos_activos
    prestamos_vencidos = prestamos_libros_vencidos + prestamos_equipos_vencidos
    
    # Préstamos de hoy
    prestamos_hoy = db.query(PrestamoLibro).filter(
        PrestamoLibro.fecha_prestamo == hoy
    ).count() + db.query(PrestamoEquipo).filter(
        PrestamoEquipo.fecha_prestamo == hoy
    ).count()
    
    # Préstamos próximos a vencer (próximos 3 días)
    prestamos_proximos = db.query(PrestamoLibro).filter(
        PrestamoLibro.fecha_devolucion_esperada <= hoy + timedelta(days=3),
        PrestamoLibro.fecha_devolucion_esperada >= hoy,
        PrestamoLibro.estado == "prestado"
    ).count() + db.query(PrestamoEquipo).filter(
        PrestamoEquipo.fecha_devolucion_esperada <= hoy + timedelta(days=3),
        PrestamoEquipo.fecha_devolucion_esperada >= hoy,
        PrestamoEquipo.estado == "prestado"
    ).count()
    
    # Préstamos por mes (últimos 12 meses)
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
    
    # Préstamos por estado (para gráfico circular)
    prestamos_por_estado = [
        {"estado": "Prestado", "cantidad": prestamos_libros_activos + prestamos_equipos_activos},
        {"estado": "Vencido", "cantidad": prestamos_libros_vencidos + prestamos_equipos_vencidos},
        {"estado": "Devuelto", "cantidad": db.query(PrestamoLibro).filter(PrestamoLibro.estado == "devuelto").count() + db.query(PrestamoEquipo).filter(PrestamoEquipo.estado == "devuelto").count()},
        {"estado": "Extraviado", "cantidad": db.query(PrestamoLibro).filter(PrestamoLibro.estado == "extraviado").count()},
        {"estado": "En Mantenimiento", "cantidad": db.query(PrestamoEquipo).filter(PrestamoEquipo.estado == "en_mantenimiento").count()},
    ]
    # Filtrar estados con cantidad 0 para no mostrarlos en el gráfico (opcional)
    prestamos_por_estado = [p for p in prestamos_por_estado if p["cantidad"] > 0]
    
    return {
        "total_libros": total_libros,
        "total_activos": total_activos,
        "prestamos_activos": prestamos_activos,
        "prestamos_vencidos": prestamos_vencidos,
        "prestamos_hoy": prestamos_hoy,
        "prestamos_proximos": prestamos_proximos,
        "prestamos_por_mes": {
            "meses": meses,
            "datos": datos,
        },
        "prestamos_por_estado": prestamos_por_estado,
    }