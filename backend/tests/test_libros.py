def test_create_libro(client, db_session, get_token):
    token = get_token(client, "admin", "adminpass")  # Función auxiliar
    headers = {"Authorization": f"Bearer {token}"}
    data = {"codigo": "TEST-001", "titulo": "Libro Test", "autor": "Autor Test"}
    response = client.post("/libros/", json=data, headers=headers)
    assert response.status_code == 200
    assert response.json()["codigo"] == "TEST-001"