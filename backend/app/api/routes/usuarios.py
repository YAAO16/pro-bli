from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.domain.models import Usuario, PermisoBibliotecario
from app.domain.schemas import UsuarioCreate, UsuarioUpdate, UsuarioOut, PermisoCreate, PermisoOut
from app.core.security import get_password_hash
from app.api.dependencies import require_admin
from app.infrastructure.repositories.usuario_repository import UsuarioRepository

router = APIRouter(prefix="/usuarios", tags=["Usuarios"], dependencies=[Depends(require_admin)])

@router.post("/", response_model=UsuarioOut)
def create_user(user: UsuarioCreate, db: Session = Depends(get_db)):
    repo = UsuarioRepository(db)
    if repo.get_by_usuario(user.usuario):
        raise HTTPException(status_code=400, detail="Usuario ya existe")
    hashed = get_password_hash(user.password)
    new_user = repo.create(
        nombre=user.nombre,
        usuario=user.usuario,
        password_hash=hashed,
        rol=user.rol
    )
    return new_user

@router.get("/", response_model=list[UsuarioOut])
def get_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    repo = UsuarioRepository(db)
    return repo.get_all(skip, limit)

@router.get("/{user_id}", response_model=UsuarioOut)
def get_user(user_id: int, db: Session = Depends(get_db)):
    repo = UsuarioRepository(db)
    user = repo.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return user

@router.put("/{user_id}", response_model=UsuarioOut)
def update_user(user_id: int, user_update: UsuarioUpdate, db: Session = Depends(get_db)):
    repo = UsuarioRepository(db)
    user = repo.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    update_data = user_update.dict(exclude_unset=True)
    if "password" in update_data:
        update_data["password_hash"] = get_password_hash(update_data.pop("password"))
    if "usuario" in update_data:
        existing = repo.get_by_usuario(update_data["usuario"])
        if existing and existing.id != user_id:
            raise HTTPException(status_code=400, detail="Nombre de usuario ya en uso")
    for key, value in update_data.items():
        setattr(user, key, value)
    db.commit()
    db.refresh(user)
    return user

@router.delete("/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db)):
    repo = UsuarioRepository(db)
    if not repo.delete(user_id):
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return {"detail": "Usuario eliminado"}

# Permisos
@router.post("/permisos", response_model=PermisoOut)
def asignar_permiso(permiso: PermisoCreate, db: Session = Depends(get_db)):
    user = db.query(Usuario).filter(Usuario.id == permiso.usuario_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    existing = db.query(PermisoBibliotecario).filter(
        PermisoBibliotecario.usuario_id == permiso.usuario_id,
        PermisoBibliotecario.permiso == permiso.permiso
    ).first()
    if existing:
        existing.activo = True
        db.commit()
        db.refresh(existing)
        return existing
    new_perm = PermisoBibliotecario(usuario_id=permiso.usuario_id, permiso=permiso.permiso)
    db.add(new_perm)
    db.commit()
    db.refresh(new_perm)
    return new_perm

@router.delete("/permisos/{permiso_id}", dependencies=[Depends(require_admin)])
def quitar_permiso(permiso_id: int, db: Session = Depends(get_db)):
    perm = db.query(PermisoBibliotecario).filter(PermisoBibliotecario.id == permiso_id).first()
    if not perm:
        raise HTTPException(status_code=404, detail="Permiso no encontrado")
    perm.activo = False
    db.commit()
    return {"detail": "Permiso desactivado"}

@router.get("/permisos/usuario/{usuario_id}", response_model=list[PermisoOut])
def get_permisos_usuario(usuario_id: int, db: Session = Depends(get_db)):
    return db.query(PermisoBibliotecario).filter(PermisoBibliotecario.usuario_id == usuario_id).all()