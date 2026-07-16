import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app import create_app
from app.extensions import db

app = create_app()
app.config['TESTING'] = True
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'

# mimic pytest fixture environment
import os
os.environ['FLASK_ENV'] = 'testing'

with app.app_context():
    db.create_all()
    client = app.test_client()
    payload = {
        'nombre': 'Loan',
        'apellido': 'User',
        'cedula': 'V99999999',
        'telefono': '5555555',
        'correo': 'loan@example.com',
        'password': 'securepass'
    }
    resp = client.post('/api/v1/auth/register', json=payload)
    print('register status', resp.status_code, resp.get_json())
    data = resp.get_json()
    token = data['access_token']
    headers = {'Authorization': f'Bearer {token}'}
    prestamo_payload = {
        'cliente_id': data['user']['id'],
        'monto': 1000,
        'tasa': 10,
        'cuotas': 2
    }
    resp2 = client.post('/api/v1/prestamos', json=prestamo_payload, headers=headers)
    print('prestamo status', resp2.status_code, resp2.get_json())
