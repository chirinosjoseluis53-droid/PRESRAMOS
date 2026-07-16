from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required

from app.extensions import db
from app.models import Cliente, Prestamo

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/dashboard/stats', methods=['GET'])
@jwt_required()
def get_stats():
    total_clientes = Cliente.query.count()
    total_prestamos = Prestamo.query.count()
    prestamos_activos = Prestamo.query.filter_by(estado='activo').count()
    prestamos_completados = Prestamo.query.filter_by(estado='completado').count()
    total_monto_prestado = db.session.query(db.func.sum(Prestamo.monto_total)).scalar() or 0
    total_cobrado = db.session.query(db.func.sum(Prestamo.total_pagado)).scalar() or 0
    total_por_cobrar = total_monto_prestado - total_cobrado
    return jsonify({
        'success': True,
        'data': {
            'total_clientes': total_clientes,
            'total_prestamos': total_prestamos,
            'prestamos_activos': prestamos_activos,
            'prestamos_completados': prestamos_completados,
            'total_monto_prestado': total_monto_prestado,
            'total_cobrado': total_cobrado,
            'total_por_cobrar': total_por_cobrar,
        }
    })
