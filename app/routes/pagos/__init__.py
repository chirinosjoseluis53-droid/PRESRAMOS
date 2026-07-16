from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError
import uuid
from datetime import datetime

from app.extensions import db
from app.models import Pago, Prestamo, Cliente
from app.schemas import PagoSchema

pagos_bp = Blueprint('pagos', __name__)

# Helper to format payment dict
def payment_to_dict(pago):
    return {
        "id": pago.id,
        "prestamo_id": pago.prestamo_id,
        "monto": pago.monto,
        "fecha": pago.fecha.isoformat() if pago.fecha else None,
        "cuota_numero": pago.cuota_numero,
        "tipo": pago.tipo,
        "metodo_pago": pago.metodo_pago,
        "notas": pago.notas,
        "vuelto": pago.vuelto,
        "cuota_con_descuento": pago.cuota_con_descuento,
        "referencia": pago.referencia,
        "comprobante_url": pago.comprobante_url,
        "created_at": pago.created_at.isoformat() if pago.created_at else None,
    }

@pagos_bp.route('/pagos', methods=['GET'])
@jwt_required()
def list_pagos():
    """List all pagos (optionally filter by prestamo_id)."""
    prestamo_id = request.args.get('prestamo_id')
    query = Pago.query
    if prestamo_id:
        query = query.filter_by(prestamo_id=prestamo_id)
    pagos = query.order_by(Pago.fecha.desc()).all()
    return jsonify({"success": True, "data": [payment_to_dict(p) for p in pagos]})

@pagos_bp.route('/pagos/<string:pago_id>', methods=['GET'])
@jwt_required()
def get_pago(pago_id):
    pago = Pago.query.get_or_404(pago_id)
    return jsonify({"success": True, "data": payment_to_dict(pago)})

@pagos_bp.route('/pagos', methods=['POST'])
@jwt_required()
def create_pago():
    """Register a new pago. Expected JSON keys:
    - prestamo_id (str)
    - monto (float)
    - tipo (str) optional
    - cuota_numero (int) optional
    - metodo_pago (str) optional
    - notas (str) optional
    - other optional fields (vuelto, cuota_con_descuento, referencia, comprobante_url)
    """
    data = request.get_json() or {}
    try:
        validated = PagoSchema().load(data)
    except ValidationError as err:
        return jsonify({'success': False, 'errors': err.messages}), 400

    prestamo = Prestamo.query.get(validated['prestamo_id'])
    if not prestamo:
        return jsonify({"success": False, "error": "Préstamo no encontrado"}), 404
    # Create pago record
    pago = Pago(
        id=f"pago_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex[:8]}",
        prestamo_id=validated['prestamo_id'],
        monto=float(validated['monto']),
        tipo=validated.get('tipo'),
        cuota_numero=validated.get('cuota_numero'),
        metodo_pago=validated.get('metodo_pago'),
        notas=validated.get('notas'),
        vuelto=validated.get('vuelto', 0),
        cuota_con_descuento=validated.get('cuota_con_descuento'),
        referencia=validated.get('referencia'),
        comprobante_url=validated.get('comprobante_url')
    )
    db.session.add(pago)
    # Update loan balances (simple logic – add monto to total_pagado and reduce saldo)
    prestamo.total_pagado = round(prestamo.total_pagado + pago.monto, 2)
    prestamo.saldo_pendiente = round(max(0, prestamo.saldo_pendiente - pago.monto), 2)
    if prestamo.saldo_pendiente <= 0.01:
        prestamo.estado = 'completado'
        prestamo.fecha_fin = datetime.utcnow()
    db.session.commit()
    return jsonify({"success": True, "data": payment_to_dict(pago)}), 201

@pagos_bp.route('/pagos/<string:pago_id>', methods=['PUT'])
@jwt_required()
def update_pago(pago_id):
    pago = Pago.query.get_or_404(pago_id)
    data = request.get_json() or {}
    # Only allow updating certain mutable fields
    if 'monto' in data:
        # Adjust loan balances accordingly
        diff = float(data['monto']) - pago.monto
        pago.monto = float(data['monto'])
        prestamo = Prestamo.query.get(pago.prestamo_id)
        prestamo.total_pagado = round(prestamo.total_pagado + diff, 2)
        prestamo.saldo_pendiente = round(max(0, prestamo.saldo_pendiente - diff), 2)
    if 'notas' in data:
        pago.notas = data['notas']
    if 'metodo_pago' in data:
        pago.metodo_pago = data['metodo_pago']
    # Additional optional fields
    for field in ['tipo', 'cuota_numero', 'vuelto', 'cuota_con_descuento', 'referencia', 'comprobante_url']:
        if field in data:
            setattr(pago, field, data[field])
    db.session.commit()
    return jsonify({"success": True, "data": payment_to_dict(pago)})

@pagos_bp.route('/pagos/<string:pago_id>', methods=['DELETE'])
@jwt_required()
def delete_pago(pago_id):
    pago = Pago.query.get_or_404(pago_id)
    prestamo = Prestamo.query.get(pago.prestamo_id)
    # Revert loan balances
    if prestamo:
        prestamo.total_pagado = round(max(0, prestamo.total_pagado - pago.monto), 2)
        prestamo.saldo_pendiente = round(prestamo.saldo_pendiente + pago.monto, 2)
        if prestamo.estado == 'completado' and prestamo.saldo_pendiente > 0.01:
            prestamo.estado = 'activo'
            prestamo.fecha_fin = None
    db.session.delete(pago)
    db.session.commit()
    return jsonify({"success": True, "message": "Pago eliminado"})
