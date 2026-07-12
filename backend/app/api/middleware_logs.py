from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from app.core.logging import logger
import time
from app.core.config import settings
import jwt
from datetime import datetime
from app.domain.models import Usuario
from app.core.database import SessionLocal


class LoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start_time = time.time()
        response = await call_next(request)
        process_time = time.time() - start_time
        logger.info(
            f"{request.method} {request.url.path} - "
            f"Status: {response.status_code} - "
            f"Tiempo: {process_time:.3f}s"
        )
        return response
    

class SessionMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Obtener token del header
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            try:
                payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
                username = payload.get("sub")
                if username:
                    db = SessionLocal()
                    try:
                        user = db.query(Usuario).filter(Usuario.usuario == username).first()
                        if user:
                            user.ultimo_acceso = datetime.utcnow()
                            db.commit()
                    except Exception as e:
                        pass
                    finally:
                        db.close()
            except:
                pass

        response = await call_next(request)
        return response