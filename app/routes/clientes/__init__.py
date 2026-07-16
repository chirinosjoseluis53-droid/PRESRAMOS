from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError

from app.extensions import db
from app.models import Cliente
from app.schemas import ClienteSchema

clientes_bp = Blueprint('clientes', __name__)

@clientes_bp.route('/clientes', methods=['GET'])
@jwt_required()
def get_clientes():
    clientes = Cliente.query.all()
    return jsonify({
        'success': True,
        'data': [c.to_dict() for c in clientes],
        'total': len(clientes)
    })

@clientes_bp.route('/clientes/<cliente_id>', methods=['GET'])
@jwt_required()
def get_cliente(cliente_id):
    cliente = Cliente.query.get_or_404(cliente_id)
    return jsonify({'success': True, 'data': cliente.to_dict()})

@clientes_bp.route('/clientes/<cliente_id>', methods=['PUT'])
@jwt_required()
def update_cliente(cliente_id):
    cliente = Cliente.query.get_or_404(cliente_id)
    data = request.get_json() or {}
    try:
        validated = ClienteSchema(partial=True).load(data)
    except ValidationError as err:
        return jsonify({'success': False, 'errors': err.messages}), 400
    # Apply validated fields
    for key, value in validated.items():
        if key == 'password':
            cliente.set_password(value)
        else:
            setattr(cliente, key, value)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Cliente actualizado', 'user': cliente.to_dict()})

@clientes_bp.route('/clientes/<cliente_id>', methods=['DELETE'])
@jwt_required()
def delete_cliente(cliente_id):
    cliente = Cliente.query.get_or_404(cliente_id)
    db.session.delete(cliente)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Cliente eliminado'})
