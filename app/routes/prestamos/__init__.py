from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from marshmallow import ValidationError
import os
import uuid
from datetime import datetime
from werkzeug.utils import secure_filename

from app.schemas import PrestamoSchema


from app.extensions import db
from app.models import Cliente, Prestamo

prestamos_bp = Blueprint('prestamos', __name__)

@prestamos_bp.route('/prestamos', methods=['GET'])
@jwt_required()
def get_prestamos():
    prestamos = Prestamo.query.all()
    return jsonify({
        'success': True,
        'data': [p.to_dict() for p in prestamos],
        'total': len(prestamos)
    })

@prestamos_bp.route('/prestamos', methods=['POST'])
@jwt_required()
def create_prestamo():
    data = request.get_json() or {}
    try:
        validated = PrestamoSchema().load(data)
    except ValidationError as err:
        return jsonify({'success': False, 'errors': err.messages}), 400

    cliente = Cliente.query.get(validated['cliente_id'])
    if not cliente:
        return jsonify({'success': False, 'error': 'Cliente no encontrado'}), 404

    monto = float(validated['monto'])
    tasa = float(validated['tasa'])
    # Calcular monto total con interés y redondear a 2 decimales
    monto_total = round(monto + (monto * tasa / 100), 2)

    tipo_pago = validated.get('tipo_pago', 'cuota')
    cuotas = validated.get('cuotas')
    if cuotas:
        cuotas = int(cuotas)
    else:
        cuotas = 1

    if tipo_pago == 'unico':
        monto_cuota = monto_total
        cuotas = 1
    else:
        monto_cuota = round(monto_total / cuotas, 2)

    comprobante_url = data.get('comprobante_url')

    # Convertir fecha_fin si viene
    fecha_fin_val = None
    if validated.get('fecha_fin'):
        try:
            fecha_fin_val = datetime.fromisoformat(validated.get('fecha_fin'))
        except ValueError:
            fecha_fin_val = None

    prestamo = Prestamo(
        id=f"prestamo_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex[:8]}",
        cliente_id=validated['cliente_id'],
        monto=monto,
        tasa=tasa,
        monto_total=monto_total,
        tipo_pago=tipo_pago,
        cuotas=cuotas,
        monto_cuota=monto_cuota,
        dia_pago=data.get('dia_pago'),
        saldo_pendiente=monto_total,
        descripcion=validated.get('descripcion', ''),
        fecha_inicio=datetime.utcnow(),
        fecha_fin=fecha_fin_val,
        comprobante_url=comprobante_url
    )
    db.session.add(prestamo)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Préstamo creado', 'data': prestamo.to_dict()}), 201

@prestamos_bp.route('/prestamos/<prestamo_id>', methods=['GET'])
@jwt_required()
def get_prestamo(prestamo_id):
    prestamo = Prestamo.query.get_or_404(prestamo_id)
    return jsonify({'success': True, 'data': prestamo.to_dict()})

@prestamos_bp.route('/prestamos/<prestamo_id>', methods=['DELETE'])
@jwt_required()
def delete_prestamo(prestamo_id):
    prestamo = Prestamo.query.get_or_404(prestamo_id)
    # Delete associated pagos via cascade
    db.session.delete(prestamo)
    db.session.commit()
    return jsonify({'success': True, 'message': 'Préstamo eliminado'})
