from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import date, datetime
from typing import Optional, Any
from app.domain.models import RolEnum, EstadoPrestamoLibro, EstadoPrestamoEquipo

# ----- Usuarios -----
class UsuarioBase(BaseModel):
    nombre: str = Field(..., example="Gilberto Bibliotecario")
    usuario: str = Field(..., example="gi1b3rt0")
    rol: RolEnum

class UsuarioCreate(UsuarioBase):
    password: str = Field(..., min_length=6, example="secure123")

class UsuarioUpdate(BaseModel):
    nombre: Optional[str] = None
    usuario: Optional[str] = None
    password: Optional[str] = Field(None, min_length=6)
    rol: Optional[RolEnum] = None
    activo: Optional[bool] = None

class UsuarioOut(UsuarioBase):
    id: int
    fecha_creacion: datetime
    ultimo_acceso: Optional[datetime]
    activo: bool
    model_config = ConfigDict(from_attributes=True)

# ----- Permisos -----
class PermisoCreate(BaseModel):
    usuario_id: int
    permiso: str = Field(..., example="crear_libro")

class PermisoOut(BaseModel):
    id: int
    usuario_id: int
    permiso: str
    activo: bool
    model_config = ConfigDict(from_attributes=True)

# ----- Activos Fijos -----
class ActivoFijoBase(BaseModel):
    placa: str = Field(..., example="2070105")
    codigo: Optional[str] = Field(None, example="1635010909")
    nombre_activo: str = Field(..., example="Telón con trípode")
    fecha_ingreso: date
    fecha_adquisicion: date
    tipo_ingreso: Optional[str] = Field(None, example="Compra")
    estado: Optional[str] = "Activo"
    valor_adquisicion: float = Field(..., example=675000.00)
    depreciacion_acumulada: Optional[float] = 0.0
    vida_util_meses: int = Field(..., example=180)

class ActivoFijoCreate(ActivoFijoBase):
    pass

class ActivoFijoUpdate(BaseModel):
    placa: Optional[str] = None
    codigo: Optional[str] = None
    nombre_activo: Optional[str] = None
    fecha_ingreso: Optional[date] = None
    fecha_adquisicion: Optional[date] = None
    tipo_ingreso: Optional[str] = None
    estado: Optional[str] = None
    valor_adquisicion: Optional[float] = None
    depreciacion_acumulada: Optional[float] = None
    vida_util_meses: Optional[int] = None

class ActivoFijoOut(ActivoFijoBase):
    id: int
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    model_config = ConfigDict(from_attributes=True)

# ----- Libros -----
class LibroBase(BaseModel):
    codigo: str = Field(..., example="PYS-0235")
    titulo: str = Field(..., example="Física Cuántica")
    autor: Optional[str] = Field(None, example="Richard Feynman")
    ubicacion: Optional[str] = Field(None, example="Estante F-12")
    observacion: Optional[str] = None

class LibroCreate(LibroBase):
    pass

class LibroUpdate(BaseModel):
    codigo: Optional[str] = None
    titulo: Optional[str] = None
    autor: Optional[str] = None
    ubicacion: Optional[str] = None
    observacion: Optional[str] = None

class LibroOut(LibroBase):
    id: int
    fecha_creacion: datetime
    model_config = ConfigDict(from_attributes=True)

# ----- Plantillas Correo -----
class PlantillaCorreoBase(BaseModel):
    nombre: str = Field(..., example="recordatorio_prestamo")
    asunto: str = Field(..., example="Recordatorio de devolución")
    cuerpo: str = Field(..., example="<p>Estimado/a {nombre_completo}...</p>")
    imagen_pie_pagina: Optional[str] = None

class PlantillaCorreoCreate(PlantillaCorreoBase):
    pass

class PlantillaCorreoUpdate(BaseModel):
    nombre: Optional[str] = None
    asunto: Optional[str] = None
    cuerpo: Optional[str] = None
    imagen_pie_pagina: Optional[str] = None
    activo: Optional[bool] = None

class PlantillaCorreoOut(PlantillaCorreoBase):
    id: int
    activo: bool
    fecha_creacion: datetime
    fecha_actualizacion: datetime
    model_config = ConfigDict(from_attributes=True)

# ==================== PRÉSTAMOS DE LIBROS ====================
class PrestamoLibroBase(BaseModel):
    identificacion: str = Field(..., example="12345678")
    nombre_completo: str = Field(..., example="Juan Pérez")
    correo_electronico: EmailStr = Field(..., example="juan@email.com")
    telefono: str = Field(..., example="3001234567")
    libro_id: int
    fecha_prestamo: Optional[date] = None
    fecha_devolucion_esperada: date
    estado: Optional[EstadoPrestamoLibro] = "prestado"
    observaciones: Optional[str] = None

class PrestamoLibroCreate(PrestamoLibroBase):
    # No incluir registrado_por aquí
    pass

class PrestamoLibroUpdate(BaseModel):
    fecha_devolucion_real: Optional[date] = None
    estado: Optional[EstadoPrestamoLibro] = None
    observaciones: Optional[str] = None

class PrestamoLibroOut(PrestamoLibroBase):
    id: int
    fecha_devolucion_real: Optional[date]
    registrado_por: str  # <--- Solo aquí para las respuestas
    fecha_creacion: datetime
    libro_titulo: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

# ==================== PRÉSTAMOS DE EQUIPOS ====================
class PrestamoEquipoBase(BaseModel):
    identificacion: str
    nombre_completo: str
    correo_electronico: EmailStr
    telefono: str
    activo_id: int
    fecha_prestamo: Optional[date] = None
    fecha_devolucion_esperada: date
    estado: Optional[EstadoPrestamoEquipo] = "prestado"
    observaciones: Optional[str] = None

class PrestamoEquipoCreate(PrestamoEquipoBase):
    # No incluir registrado_por aquí
    pass

class PrestamoEquipoUpdate(BaseModel):
    fecha_devolucion_real: Optional[date] = None
    estado: Optional[EstadoPrestamoEquipo] = None
    observaciones: Optional[str] = None

class PrestamoEquipoOut(PrestamoEquipoBase):
    id: int
    fecha_devolucion_real: Optional[date]
    registrado_por: str  # <--- Solo aquí para las respuestas
    fecha_creacion: datetime
    activo_nombre: Optional[str] = None
    activo_placa: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

# ----- Token -----
class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int

class RefreshTokenRequest(BaseModel):
    refresh_token: str

# ----- Admin: Add Column -----
class AddColumnRequest(BaseModel):
    tabla: str = Field(..., example="libros")
    columna: str = Field(..., example="editorial")
    tipo: str = Field(..., example="VARCHAR(100)")
    nullable: bool = True
    default: Optional[Any] = None

class ConfiguracionCreate(BaseModel):
    clave: str
    valor: str
    descripcion: Optional[str] = None

class ConfiguracionUpdate(BaseModel):
    valor: str