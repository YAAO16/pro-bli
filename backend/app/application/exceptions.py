class AppException(Exception):
    def __init__(self, detail: str, status_code: int = 400):
        self.detail = detail
        self.status_code = status_code
        super().__init__(detail)

class NotFoundError(AppException):
    def __init__(self, entity: str, id: int):
        super().__init__(f"{entity} con id {id} no encontrado", 404)

class ConflictError(AppException):
    def __init__(self, detail: str):
        super().__init__(detail, 409)

class UnauthorizedError(AppException):
    def __init__(self, detail: str = "No autorizado"):
        super().__init__(detail, 401)

class ForbiddenError(AppException):
    def __init__(self, detail: str = "Permiso denegado"):
        super().__init__(detail, 403)