from fastapi import Request, status
from fastapi.responses import JSONResponse
from app.core.logging import logger
from app.application.exceptions import AppException
import traceback

async def error_handler_middleware(request: Request, call_next):
    try:
        return await call_next(request)
    except AppException as e:
        logger.error(f"AppException: {e.detail} (status {e.status_code})")
        return JSONResponse(status_code=e.status_code, content={"detail": e.detail})
    except Exception as e:
        logger.error(f"Unhandled exception: {traceback.format_exc()}")
        return JSONResponse(status_code=500, content={"detail": "Internal Server Error"})