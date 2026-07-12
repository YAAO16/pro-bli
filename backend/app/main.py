from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.logging import logger
from app.api.middleware import error_handler_middleware
from app.api.routes import auth, usuarios, libros, activos, prestamos_libros, prestamos_equipos, plantillas_correo, admin
from app.core.database import engine, Base
from app.core.config import settings
from app.api.routes import dashboard
from app.api.routes import email
from app.api.middleware_logs import SessionMiddleware


# Crear tablas (si no existen, en producción usar migraciones)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Biblioteca Activos API",
    version="1.0.0",
    description="API para gestión de biblioteca y activos fijos con roles y permisos",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Middleware de manejo de errores
app.middleware("http")(error_handler_middleware)

# Incluir routers
app.include_router(auth.router)
app.include_router(usuarios.router)
app.include_router(libros.router)
app.include_router(activos.router)
app.include_router(prestamos_libros.router)
app.include_router(prestamos_equipos.router)
app.include_router(plantillas_correo.router)
app.include_router(admin.router)               # Para /admin/...
app.include_router(admin.router_dashboard)     # <--- Para /dashboard/...
app.include_router(dashboard.router_bibliotecario)
app.include_router(email.router)  # <--- Agregar el router de email
app.add_middleware(SessionMiddleware)  # <--- Agregar el middleware de sesión

@app.get("/")
async def root():
    logger.info("Root endpoint accessed")
    return {"message": "API de Biblioteca y Activos Fijos", "status": "online"}