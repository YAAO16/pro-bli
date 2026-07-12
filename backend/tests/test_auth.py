from app.core.security import get_password_hash
from app.domain.models import Usuario, RolEnum

def test_login_success(client, db_session):
    # Crear usuario de prueba
    user = Usuario(
        nombre="Test", usuario="testuser",
        password_hash=get_password_hash("testpass"),
        rol=RolEnum.bibliotecario
    )
    db_session.add(user)
    db_session.commit()
    response = client.post("/auth/token", data={"username": "testuser", "password": "testpass"})
    assert response.status_code == 200
    assert "access_token" in response.json()

def test_login_fail(client):
    response = client.post("/auth/token", data={"username": "wrong", "password": "wrong"})
    assert response.status_code == 401