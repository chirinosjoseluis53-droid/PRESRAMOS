def test_register_and_login(client):
    # Register a new user
    payload = {
        'nombre': 'Test',
        'apellido': 'User',
        'cedula': 'V12345678',
        'telefono': '123456789',
        'correo': 'test@example.com',
        'password': 'password123'
    }
    resp = client.post('/api/v1/auth/register', json=payload)
    assert resp.status_code == 201
    data = resp.get_json()
    assert data['success'] is True
    assert 'access_token' in data

    # Login with the new user
    resp2 = client.post('/api/v1/auth/login', json={'username': 'V12345678', 'password': 'password123'})
    assert resp2.status_code == 200
    data2 = resp2.get_json()
    assert data2['success'] is True
    assert 'access_token' in data2
