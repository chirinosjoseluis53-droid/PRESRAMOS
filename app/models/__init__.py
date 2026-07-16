from datetime import datetime
import uuid

from werkzeug.security import generate_password_hash, check_password_hash
from flask import current_app

from app.extensions import db
from sqlalchemy import func

# ==============================
# MODELOS DE BASE DE DATOS
# ==============================

class Cliente(db.Model):
    """Modelo de Cliente"""
    __tablename__ = 'clientes'

    id = db.Column(db.String(50), primary_key=True)
    nombre = db.Column(db.String(100), nullable=False)
    apellido = db.Column(db.String(100), nullable=False)
    cedula = db.Column(db.String(20), unique=True, nullable=False)
    telefono = db.Column(db.String(20), nullable=False)
    correo = db.Column(db.String(100), nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    direccion = db.Column(db.String(200))
    pais = db.Column(db.String(50), default='ve')
    donde_vive = db.Column(db.String(200))
    foto_persona = db.Column(db.String(500))
    foto_cedula_frente = db.Column(db.String(500))
    foto_cedula_reverso = db.Column(db.String(500))
    rol = db.Column(db.String(20), default='cliente')
    registro_completo = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    prestamos = db.relationship('Prestamo', backref='cliente', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'nombre': self.nombre,
            'apellido': self.apellido,
            'cedula': self.cedula,
            'telefono': self.telefono,
            'correo': self.correo,
            'direccion': self.direccion,
            'pais': self.pais,
            'donde_vive': self.donde_vive,
            'foto_persona': self.foto_persona,
            'foto_cedula_frente': self.foto_cedula_frente,
            'foto_cedula_reverso': self.foto_cedula_reverso,
            'rol': self.rol,
            'registro_completo': self.registro_completo,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)


class Prestamo(db.Model):
    """Modelo de Préstamo"""
    __tablename__ = 'prestamos'

    id = db.Column(db.String(50), primary_key=True)
    cliente_id = db.Column(db.String(50), db.ForeignKey('clientes.id'), nullable=False)
    monto = db.Column(db.Float, nullable=False)
    tasa = db.Column(db.Float, nullable=False)
    monto_total = db.Column(db.Float, nullable=False)
    tipo_pago = db.Column(db.String(20), nullable=False)  # 'cuota' o 'unico'
    cuotas = db.Column(db.Integer)
    monto_cuota = db.Column(db.Float)
    dia_pago = db.Column(db.Integer)
    estado = db.Column(db.String(20), default='activo')  # 'activo', 'completado', 'atrasado'
    saldo_pendiente = db.Column(db.Float, nullable=False)
    total_pagado = db.Column(db.Float, default=0)
    fecha_inicio = db.Column(db.DateTime, default=datetime.utcnow)
    fecha_fin = db.Column(db.DateTime)
    comprobante_url = db.Column(db.String(500))
    descripcion = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relaciones
    pagos = db.relationship('Pago', backref='prestamo', lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'cliente_id': self.cliente_id,
            'cliente_nombre': f"{self.cliente.nombre} {self.cliente.apellido}" if self.cliente else None,
            'monto': self.monto,
            'tasa': self.tasa,
            'monto_total': self.monto_total,
            'tipo_pago': self.tipo_pago,
            'cuotas': self.cuotas,
            'monto_cuota': self.monto_cuota,
            'dia_pago': self.dia_pago,
            'estado': self.estado,
            'saldo_pendiente': self.saldo_pendiente,
            'total_pagado': self.total_pagado,
            'fecha_inicio': self.fecha_inicio.isoformat() if self.fecha_inicio else None,
            'fecha_fin': self.fecha_fin.isoformat() if self.fecha_fin else None,
            'comprobante_url': self.comprobante_url,
            'descripcion': self.descripcion,
            'pagos': [p.to_dict() for p in self.pagos],
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


class Pago(db.Model):
    """Modelo de Pago"""
    __tablename__ = 'pagos'

    id = db.Column(db.String(50), primary_key=True)
    prestamo_id = db.Column(db.String(50), db.ForeignKey('prestamos.id'), nullable=False)
    monto = db.Column(db.Float, nullable=False)
    fecha = db.Column(db.DateTime, default=datetime.utcnow)
    cuota_numero = db.Column(db.Integer)
    tipo = db.Column(db.String(20))  # 'cuota', 'abono', 'completo'
    metodo_pago = db.Column(db.String(50))
    notas = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Campos para vuelto en efectivo
    vuelto = db.Column(db.Float, default=0)  # Monto del vuelto cuando paga en efectivo
    cuota_con_descuento = db.Column(db.Integer)  # Número de cuota que recibe el descuento
    referencia = db.Column(db.String(100))  # Referencia de transferencia
    comprobante_url = db.Column(db.String(500))  # URL del comprobante subido

    def to_dict(self):
        return {
            'id': self.id,
            'prestamo_id': self.prestamo_id,
            'monto': self.monto,
            'fecha': self.fecha.isoformat() if self.fecha else None,
            'cuota_numero': self.cuota_numero,
            'tipo': self.tipo,
            'metodo_pago': self.metodo_pago,
            'notas': self.notas,
            'vuelto': self.vuelto,
            'cuota_con_descuento': self.cuota_con_descuento,
            'referencia': self.referencia,
            'comprobante_url': self.comprobante_url,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
 
class RevokedToken(db.Model):
    """Tokens revocados para logout / blacklist."""
    __tablename__ = 'revoked_tokens'

    id = db.Column(db.Integer, primary_key=True)
    jti = db.Column(db.String(120), unique=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    @classmethod
    def revoke(cls, jti):
        if not cls.query.filter_by(jti=jti).first():
            db.session.add(cls(jti=jti))
            db.session.commit()


class LoginAttempt(db.Model):
    """Registro simple de intentos de login por usuario para prevención de bruteforce."""
    __tablename__ = 'login_attempts'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), index=True, nullable=False)
    attempts = db.Column(db.Integer, default=0)
    last_attempt = db.Column(db.DateTime, default=datetime.utcnow)

    LOCK_THRESHOLD = 5  # intentos
    WINDOW_SECONDS = 15 * 60  # 15 minutos

    def register_failure(self):
        self.attempts = (self.attempts or 0) + 1
        self.last_attempt = datetime.utcnow()
        db.session.add(self)
        db.session.commit()

    def reset(self):
        self.attempts = 0
        self.last_attempt = datetime.utcnow()
        db.session.add(self)
        db.session.commit()

    def is_locked(self):
        # Si el último intento fue fuera de la ventana, no está bloqueado
        if not self.last_attempt:
            return False
        delta = datetime.utcnow() - self.last_attempt
        if delta.total_seconds() > self.WINDOW_SECONDS:
            return False
        return (self.attempts or 0) >= self.LOCK_THRESHOLD
