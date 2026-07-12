from sqlalchemy import Column, Integer, String, Date, DECIMAL, Boolean, Text, Enum, TIMESTAMP, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship  # <--- Importación correcta
from app.core.database import Base
import enum

# ==================== ENUMS ====================
class RolEnum(str, enum.Enum):
    administrador = "administrador"
    bibliotecario = "bibliotecario"

class EstadoPrestamoLibro(str, enum.Enum):
    prestado = "prestado"
    devuelto = "devuelto"
    vencido = "vencido"
    extraviado = "extraviado"

class EstadoPrestamoEquipo(str, enum.Enum):
    prestado = "prestado"
    devuelto = "devuelto"
    vencido = "vencido"
    en_mantenimiento = "en_mantenimiento"

# ==================== MODELOS ====================
class Usuario(Base):
    __tablename__ = "usuarios"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), nullable=False)
    usuario = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    rol = Column(Enum(RolEnum), nullable=False)
    fecha_creacion = Column(TIMESTAMP, server_default=func.current_timestamp())
    ultimo_acceso = Column(TIMESTAMP, nullable=True)
    activo = Column(Boolean, default=True)

class PermisoBibliotecario(Base):
    __tablename__ = "permisos_bibliotecario"
    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="CASCADE"), nullable=False)
    permiso = Column(String(100), nullable=False)
    activo = Column(Boolean, default=True)

class ActivoFijo(Base):
    __tablename__ = "activos_fijos"
    id = Column(Integer, primary_key=True, index=True)
    placa = Column(String(50), unique=True, nullable=False, index=True)
    codigo = Column(String(50), nullable=True)
    nombre_activo = Column(String(255), nullable=False)
    fecha_ingreso = Column(Date, nullable=False)
    fecha_adquisicion = Column(Date, nullable=False)
    tipo_ingreso = Column(String(100), nullable=True)
    estado = Column(String(50), default="Activo")
    valor_adquisicion = Column(DECIMAL(15,2), nullable=False)
    depreciacion_acumulada = Column(DECIMAL(15,2), default=0.00)
    vida_util_meses = Column(Integer, nullable=False)
    fecha_creacion = Column(TIMESTAMP, server_default=func.current_timestamp())
    fecha_actualizacion = Column(TIMESTAMP, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

class Libro(Base):
    __tablename__ = "libros"
    id = Column(Integer, primary_key=True, index=True)
    codigo = Column(String(50), unique=True, nullable=False, index=True)
    titulo = Column(String(255), nullable=False)
    autor = Column(String(255), nullable=True)
    ubicacion = Column(String(50), nullable=True)
    observacion = Column(Text, nullable=True)
    fecha_creacion = Column(TIMESTAMP, server_default=func.current_timestamp())

class PlantillaCorreo(Base):
    __tablename__ = "plantillas_correo"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String(100), unique=True, nullable=False, index=True)
    asunto = Column(String(255), nullable=False)
    cuerpo = Column(Text, nullable=False)
    imagen_pie_pagina = Column(String(255), nullable=True)
    fecha_creacion = Column(TIMESTAMP, server_default=func.current_timestamp())
    fecha_actualizacion = Column(TIMESTAMP, server_default=func.current_timestamp(), onupdate=func.current_timestamp())
    activo = Column(Boolean, default=True)

class PrestamoLibro(Base):
    __tablename__ = "prestamos_libros"
    id = Column(Integer, primary_key=True, index=True)
    identificacion = Column(String(50), nullable=False)
    nombre_completo = Column(String(200), nullable=False)
    correo_electronico = Column(String(150), nullable=False)
    telefono = Column(String(30), nullable=False)
    libro_id = Column(Integer, ForeignKey("libros.id", ondelete="RESTRICT"))
    fecha_prestamo = Column(Date, nullable=False, server_default=func.current_date())
    fecha_devolucion_esperada = Column(Date, nullable=False)
    fecha_devolucion_real = Column(Date, nullable=True)
    estado = Column(Enum(EstadoPrestamoLibro), default="prestado")
    observaciones = Column(Text, nullable=True)
    registrado_por = Column(String(100), nullable=False)
    fecha_creacion = Column(TIMESTAMP, server_default=func.current_timestamp())

    # Relación con Libro
    libro = relationship("Libro", foreign_keys=[libro_id])

class PrestamoEquipo(Base):
    __tablename__ = "prestamos_equipos"
    id = Column(Integer, primary_key=True, index=True)
    identificacion = Column(String(50), nullable=False)
    nombre_completo = Column(String(200), nullable=False)
    correo_electronico = Column(String(150), nullable=False)
    telefono = Column(String(30), nullable=False)
    activo_id = Column(Integer, ForeignKey("activos_fijos.id", ondelete="RESTRICT"))
    fecha_prestamo = Column(Date, nullable=False, server_default=func.current_date())
    fecha_devolucion_esperada = Column(Date, nullable=False)
    fecha_devolucion_real = Column(Date, nullable=True)
    estado = Column(Enum(EstadoPrestamoEquipo), default="prestado")
    observaciones = Column(Text, nullable=True)
    registrado_por = Column(String(100), nullable=False)
    fecha_creacion = Column(TIMESTAMP, server_default=func.current_timestamp())

    # Relación con ActivoFijo
    equipo = relationship("ActivoFijo", foreign_keys=[activo_id])

# ==================== NUEVAS CLASES (agregadas) ====================
class ConfiguracionSistema(Base):
    __tablename__ = "configuracion_sistema"
    id = Column(Integer, primary_key=True, index=True)
    clave = Column(String(100), unique=True, nullable=False)
    valor = Column(Text, nullable=False)
    descripcion = Column(String(255), nullable=True)
    fecha_actualizacion = Column(TIMESTAMP, server_default=func.current_timestamp(), onupdate=func.current_timestamp())

class LogAuditoria(Base):
    __tablename__ = "logs_auditoria"
    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, ForeignKey("usuarios.id", ondelete="SET NULL"), nullable=True)
    usuario_nombre = Column(String(100), nullable=True)
    accion = Column(String(255), nullable=False)
    entidad = Column(String(100), nullable=False)
    entidad_id = Column(Integer, nullable=True)
    detalles = Column(Text, nullable=True)
    ip = Column(String(45), nullable=True)
    fecha = Column(TIMESTAMP, server_default=func.current_timestamp())