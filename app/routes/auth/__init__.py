from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity, get_jwt

from app.extensions import db
from app.models import Cliente
from app.schemas import LoginSchema, ClienteSchema
from marshmallow import ValidationError
from datetime import datetime
import uuid
from app.models import LoginAttempt, RevokedToken
from flask import current_app

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/auth/login', methods=['POST'])
def login():
    """Authenticate a user and return JWT tokens.
    Expected JSON: {"username": "cedula", "password": "..."}
    """
    data = request.get_json() or {}
    try:
        validated = LoginSchema().load(data)
    except ValidationError as err:
        return jsonify({'success': False, 'errors': err.messages}), 400
    username = validated.get('username')
    password = validated.get('password')

    # Admin shortcut (you can keep this or move to a dedicated admin model)
    if username == 'admin' and password == '1234':
        access_token = create_access_token(identity='admin', additional_claims={'role': 'admin'})
        refresh_token = create_refresh_token(identity='admin', additional_claims={'role': 'admin'})
        return jsonify({
            'success': True,
            'access_token': access_token,
            'refresh_token': refresh_token,
            'user': {
                'id': 'admin',
                'nombre': 'Administrador',
                'rol': 'admin',
                'username': 'admin'
            }
        })

    # Check login attempt lock
    attempt = LoginAttempt.query.filter_by(username=username).first()
    if attempt and attempt.is_locked():
        return jsonify({'success': False, 'error': 'Cuenta temporalmente bloqueada por intentos fallidos. Intenta más tarde.'}), 429

    cliente = Cliente.query.filter_by(cedula=username).first()
    if not cliente or not cliente.check_password(password):
        # register failure
        if not attempt:
            attempt = LoginAttempt(username=username)
            db.session.add(attempt)
            db.session.commit()
        attempt.register_failure()
        return jsonify({'success': False, 'error': 'Credenciales incorrectas'}), 401

    access_token = create_access_token(identity=cliente.id, additional_claims={'role': cliente.rol})
    refresh_token = create_refresh_token(identity=cliente.id, additional_claims={'role': cliente.rol})
    # reset login attempts on success
    if attempt:
        attempt.reset()
    return jsonify({
        'success': True,
        'access_token': access_token,
        'refresh_token': refresh_token,
        'user': cliente.to_dict()
    })

@auth_bp.route('/auth/register', methods=['POST'])
def register():
    """Registro de nuevo cliente.
    Expected JSON includes at least: nombre, apellido, cedula, telefono, correo, password.
    Optional fields for a complete profile can be sent as well.
    """
    data = request.get_json() or {}
    try:
        validated = ClienteSchema().load(data)
    except ValidationError as err:
        return jsonify({'success': False, 'errors': err.messages}), 400

    existing = Cliente.query.filter_by(cedula=data['cedula']).first()
    if existing:
        return jsonify({'success': False, 'error': 'Ya existe un cliente con esa cédula'}), 400

    cliente = Cliente(
        id=f"cliente_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex[:8]}",
        nombre=validated['nombre'],
        apellido=validated['apellido'],
        cedula=validated['cedula'],
        telefono=validated['telefono'],
        correo=validated['correo'],
        rol='cliente',
        registro_completo=validated.get('registro_completo', False)
    )
    cliente.set_password(validated['password'])

    # Si se envían campos opcionales de registro completo, guardarlos
    if data.get('registro_completo'):
        cliente.direccion = data.get('direccion')
        cliente.donde_vive = data.get('referencia')
        cliente.foto_persona = data.get('foto_usuario')
        cliente.foto_cedula_frente = data.get('foto_cedula_frente')
        cliente.foto_cedula_reverso = data.get('foto_cedula_reverso')
        cliente.registro_completo = True

    db.session.add(cliente)
    db.session.commit()

    access_token = create_access_token(identity=cliente.id, additional_claims={'role': cliente.rol})
    refresh_token = create_refresh_token(identity=cliente.id, additional_claims={'role': cliente.rol})
    return jsonify({
        'success': True,
        'access_token': access_token,
        'refresh_token': refresh_token,
        'user': cliente.to_dict()
    }), 201


@auth_bp.route('/auth/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    """Use a refresh token to get a new access token"""
    identity = get_jwt_identity()
    access_token = create_access_token(identity=identity)
    return jsonify({'success': True, 'access_token': access_token})


@auth_bp.route('/auth/logout', methods=['POST'])
@jwt_required()
def logout():
    """Revoke current JWT (access or refresh)"""
    jti = get_jwt().get('jti')
    if not jti:
        return jsonify({'success': False, 'error': 'Token inválido'}), 400
    RevokedToken.revoke(jti)
    return jsonify({'success': True, 'message': 'Token revocado correctamente'})
