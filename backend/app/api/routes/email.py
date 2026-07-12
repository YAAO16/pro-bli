from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session, joinedload
from datetime import datetime, timedelta, date
from typing import List
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from app.core.database import get_db
from app.core.config import settings
from app.core.logging import logger
from app.api.dependencies import require_bibliotecario, get_current_user
from app.domain.models import PrestamoLibro, PrestamoEquipo, PlantillaCorreo, Usuario, Libro, ActivoFijo

router = APIRouter(prefix="/email", tags=["Correos"])

def enviar_correo(destinatario: str, asunto: str, cuerpo_html: str):
    """Envía un correo usando la configuración SMTP"""
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = asunto
        msg['From'] = settings.EMAIL_FROM
        msg['To'] = destinatario

        html_part = MIMEText(cuerpo_html, 'html')
        msg.attach(html_part)

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
            server.starttls()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.sendmail(settings.EMAIL_FROM, destinatario, msg.as_string())
        
        logger.info(f"Correo enviado a {destinatario}")
        return True
    except Exception as e:
        logger.error(f"Error al enviar correo a {destinatario}: {e}")
        return False

def obtener_plantilla(db: Session, nombre: str = "recordatorio_prestamo"):
    """Obtiene la plantilla de correo desde la base de datos"""
    plantilla = db.query(PlantillaCorreo).filter(
        PlantillaCorreo.nombre == nombre,
        PlantillaCorreo.activo == True
    ).first()
    return plantilla

def generar_cuerpo_correo(plantilla: PlantillaCorreo, datos: dict) -> str:
    """Reemplaza las variables en la plantilla con los datos proporcionados"""
    cuerpo = plantilla.cuerpo
    for key, value in datos.items():
        cuerpo = cuerpo.replace(f"{{{key}}}", str(value))
    return cuerpo

@router.post("/send-reminders", dependencies=[Depends(require_bibliotecario)])
def send_reminders(
    background_tasks: BackgroundTasks,
    dias_antes: int = 3,
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user)
):
    hoy = date.today()
    fecha_limite = hoy + timedelta(days=dias_antes)
    
    # 1. Obtener préstamos de libros próximos a vencer (con relación libro)
    prestamos_libros = db.query(PrestamoLibro).options(
        joinedload(PrestamoLibro.libro)
    ).filter(
        PrestamoLibro.fecha_devolucion_esperada <= fecha_limite,
        PrestamoLibro.fecha_devolucion_esperada >= hoy,
        PrestamoLibro.estado == "prestado"
    ).all()
    
    # 2. Obtener préstamos de equipos próximos a vencer (con relación equipo)
    prestamos_equipos = db.query(PrestamoEquipo).options(
        joinedload(PrestamoEquipo.equipo)
    ).filter(
        PrestamoEquipo.fecha_devolucion_esperada <= fecha_limite,
        PrestamoEquipo.fecha_devolucion_esperada >= hoy,
        PrestamoEquipo.estado == "prestado"
    ).all()
    
    # 3. Obtener la plantilla de correo
    plantilla = obtener_plantilla(db)
    if not plantilla:
        raise HTTPException(400, "No hay plantilla activa configurada para recordatorios")
    
    # 4. Agrupar por correo electrónico
    destinatarios = {}
    
    # Procesar préstamos de libros
    for p in prestamos_libros:
        email = p.correo_electronico
        if email not in destinatarios:
            destinatarios[email] = {
                "nombre": p.nombre_completo,
                "prestamos": []
            }
        destinatarios[email]["prestamos"].append({
            "tipo": "Libro",
            "nombre": p.libro.titulo if p.libro else "Libro sin título",
            "fecha_devolucion": p.fecha_devolucion_esperada
        })
    
    # Procesar préstamos de equipos (con el nombre del equipo)
    for p in prestamos_equipos:
        email = p.correo_electronico
        if email not in destinatarios:
            destinatarios[email] = {
                "nombre": p.nombre_completo,
                "prestamos": []
            }
        destinatarios[email]["prestamos"].append({
            "tipo": "Equipo",
            "nombre": p.equipo.nombre_activo if p.equipo else "Equipo sin nombre",
            "fecha_devolucion": p.fecha_devolucion_esperada
        })
    
    # 5. Enviar correos en segundo plano
    total_enviados = 0
    for email, datos in destinatarios.items():
        # Construir lista de materiales en HTML
        lista_materiales = "<ul>"
        for prestamo in datos["prestamos"]:
            lista_materiales += f"<li><strong>{prestamo['tipo']}:</strong> {prestamo['nombre']} (vence el {prestamo['fecha_devolucion'].strftime('%d/%m/%Y')})</li>"
        lista_materiales += "</ul>"
        
        # Obtener la fecha de devolución más próxima (para el mensaje principal)
        fechas = [p["fecha_devolucion"] for p in datos["prestamos"]]
        fecha_mas_proxima = min(fechas) if fechas else fecha_limite
        
        datos_plantilla = {
            "nombre_completo": datos["nombre"],
            "fecha_devolucion_esperada": fecha_mas_proxima.strftime("%d/%m/%Y"),
            "lista_materiales": lista_materiales,
            "imagen_pie": plantilla.imagen_pie_pagina or ""
        }
        
        cuerpo_html = generar_cuerpo_correo(plantilla, datos_plantilla)
        
        background_tasks.add_task(
            enviar_correo,
            email,
            plantilla.asunto,
            cuerpo_html
        )
        total_enviados += 1
    
    logger.info(f"Recordatorios enviados a {total_enviados} destinatarios por {current_user.nombre}")
    
    return {
        "message": f"Se enviaron {total_enviados} recordatorios",
        "total_enviados": total_enviados,
        "dias_antes": dias_antes
    }

@router.get("/test-email", dependencies=[Depends(require_bibliotecario)])
def test_email(destinatario: str = "test@yopmail.com", db: Session = Depends(get_db)):
    plantilla = obtener_plantilla(db)
    if not plantilla:
        raise HTTPException(400, "No hay plantilla activa")
    
    datos = {
        "nombre_completo": "Usuario de Prueba",
        "fecha_devolucion_esperada": "15/07/2026",
        "lista_materiales": "<ul><li><strong>Libro:</strong> Cien años de soledad (vence el 15/07/2026)</li><li><strong>Equipo:</strong> Laptop HP ProBook (vence el 15/07/2026)</li></ul>",
        "imagen_pie": plantilla.imagen_pie_pagina or ""
    }
    
    cuerpo = generar_cuerpo_correo(plantilla, datos)
    enviado = enviar_correo(destinatario, plantilla.asunto, cuerpo)
    
    if enviado:
        return {"message": f"Correo de prueba enviado a {destinatario}"}
    else:
        raise HTTPException(500, "Error al enviar correo de prueba")