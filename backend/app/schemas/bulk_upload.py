from pydantic import BaseModel
from typing import List, Optional


class BulkUploadError(BaseModel):
    """Representa un error en la carga masiva"""
    row: int
    field: str
    message: str


class BulkUploadResponse(BaseModel):
    """Respuesta de carga masiva"""
    success: bool
    total_records: int
    successful: int
    failed: int
    errors: Optional[List[BulkUploadError]] = None
    message: str

    class Config:
        schema_extra = {
            "example": {
                "success": True,
                "total_records": 10,
                "successful": 9,
                "failed": 1,
                "errors": [
                    {
                        "row": 5,
                        "field": "email",
                        "message": "Email inválido"
                    }
                ],
                "message": "Se cargaron 9 de 10 registros exitosamente"
            }
        }
