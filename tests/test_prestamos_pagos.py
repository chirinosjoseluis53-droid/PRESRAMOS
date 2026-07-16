def test_prestamo_and_pago_flow(client):
    # Register and get tokens
    payload = {
        'nombre': 'Loan',
        'apellido': 'User',
        'cedula': f"V{__import__('uuid').uuid4().hex[:8]}",
        'telefono': '5555555',
        'correo': 'loan@example.com',
        'password': 'securepass'
    }
    resp = client.post('/api/v1/auth/register', json=payload)
    print('register resp:', resp.status_code, resp.get_json())
    assert resp.status_code == 201
    data = resp.get_json()
    token = data['access_token']

    headers = {'Authorization': f'Bearer {token}'}

    # Create a prestamo
    prestamo_payload = {
        'cliente_id': data['user']['id'],
        'monto': 1000,
        'tasa': 10,
        'cuotas': 2
    }
    resp2 = client.post('/api/v1/prestamos', json=prestamo_payload, headers=headers)
    assert resp2.status_code == 201
    p = resp2.get_json()['data']

    # Create a pago for the prestamo
    pago_payload = {
        'prestamo_id': p['id'],
        'monto': p['monto_cuota']
    }
    resp3 = client.post('/api/v1/pagos', json=pago_payload, headers=headers)
    assert resp3.status_code == 201
    pago = resp3.get_json()['data']
    assert pago['prestamo_id'] == p['id']
