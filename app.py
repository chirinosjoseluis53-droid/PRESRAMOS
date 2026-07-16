"""
Gestor de Préstamos - Versión Python/Flask
=====================================
Aplicación web completa para gestión de préstamos con:
- Backend: Flask + SQLAlchemy
- Frontend: HTML/CSS/JS con diseño dark theme
- Base de datos: SQLite
- Funcionalidades: Login, registro, clientes, préstamos, pagos, reportes
"""

from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash, send_file
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from datetime import datetime, timedelta
import json
import os
import uuid
import pandas as pd
from io import BytesIO
from fpdf import FPDF

# Configuración de la aplicación
app = Flask(__name__)
app.config['SECRET_KEY'] = 'tu-clave-secreta-aqui-cambiar-en-produccion'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///gestor_prestamos.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Habilitar CORS para acceso desde móviles
CORS(app)

# Inicializar base de datos
db = SQLAlchemy(app)

# Configurar carpeta uploads (ruta absoluta basada en la ubicación de la app)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'pdf'}
if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# ============================================
# MODELOS DE BASE DE DATOS
# ============================================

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
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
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
    descripcion = db.Column(db.Text)
    comprobante_url = db.Column(db.String(500))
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
            'descripcion': self.descripcion,
            'comprobante_url': self.comprobante_url,
            'pagos': [pago.to_dict() for pago in self.pagos],
            'created_at': self.created_at.isoformat() if self.created_at else None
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
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Mensaje(db.Model):
    """Modelo de Mensaje para Soporte"""
    __tablename__ = 'mensajes'
    
    id = db.Column(db.String(50), primary_key=True)
    cliente_id = db.Column(db.String(50), db.ForeignKey('clientes.id'), nullable=False)
    remitente = db.Column(db.String(20), nullable=False)  # 'cliente', 'admin', 'bot'
    mensaje = db.Column(db.Text, nullable=False)
    leido = db.Column(db.Boolean, default=False)
    fecha = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'cliente_id': self.cliente_id,
            'remitente': self.remitente,
            'mensaje': self.mensaje,
            'leido': self.leido,
            'fecha': self.fecha.isoformat() if self.fecha else None
        }

# ============================================
# RUTAS DE LA API
# ============================================

@app.route('/api/health')
def health_check():
    """Endpoint de verificación de salud"""
    return jsonify({'status': 'ok', 'message': 'Servidor funcionando correctamente'})


@app.route('/api/login', methods=['POST'])
def login():
    """Autenticación de usuarios"""
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    print(f"DEBUG LOGIN - username: {username}, password: {'*' * len(password) if password else 'None'}")

    if not username or not password:
        return jsonify({'success': False, 'error': 'Usuario y contraseña requeridos'}), 400

    # Login de administrador
    if username == 'admin' and password == '1234':
        print("DEBUG LOGIN - Admin login exitoso")
        return jsonify({
            'success': True,
            'user': {
                'id': 'admin',
                'nombre': 'Administrador',
                'rol': 'admin',
                'username': 'admin'
            }
        })

    # Buscar cliente por cédula (username)
    cliente = Cliente.query.filter_by(cedula=username).first()

    print(f"DEBUG LOGIN - Cliente encontrado: {cliente is not None}")
    if cliente:
        print(f"DEBUG LOGIN - Cliente cedula: {cliente.cedula}, id: {cliente.id}")
        password_valid = cliente.check_password(password)
        print(f"DEBUG LOGIN - Password valid: {password_valid}")

    if cliente and cliente.check_password(password):
        print("DEBUG LOGIN - Cliente login exitoso")
        return jsonify({
            'success': True,
            'user': {
                **cliente.to_dict(),
                'password': None  # No enviar password
            }
        })

    print("DEBUG LOGIN - Credenciales incorrectas")
    return jsonify({'success': False, 'error': 'Credenciales incorrectas'}), 401


@app.route('/api/register', methods=['POST'])
def register():
    """Registro de nuevos clientes (soporta registro completo e incompleto)"""
    data = request.get_json()
    
    # Validar campos básicos requeridos
    basic_required = ['nombre', 'apellido', 'cedula', 'telefono', 'correo', 'password']
    for field in basic_required:
        if not data.get(field):
            return jsonify({'success': False, 'error': f'Campo {field} es requerido'}), 400
    
    # Verificar si ya existe cliente con esa cédula
    existing = Cliente.query.filter_by(cedula=data['cedula']).first()
    if existing:
        return jsonify({'success': False, 'error': 'Ya existe un cliente con esa cédula'}), 400
    else:
        # Crear nuevo cliente
        cliente = Cliente(
            id=f"cliente_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex[:8]}",
            nombre=data['nombre'],
            apellido=data['apellido'],
            cedula=data['cedula'],
            telefono=data['telefono'],
            correo=data['correo'],
            rol='cliente',
            registro_completo=data.get('registro_completo', False)
        )
        cliente.set_password(data['password'])
    
    # Si es un registro completo, validar campos adicionales
    if data.get('registro_completo', False):
        complete_required = ['direccion', 'referencia']
        for field in complete_required:
            if not data.get(field):
                return jsonify({'success': False, 'error': f'Campo {field} es requerido para completar registro'}), 400
        
        # Actualizar campos adicionales
        cliente.direccion = data['direccion']
        cliente.donde_vive = data.get('referencia', '')
        cliente.foto_persona = data.get('foto_usuario', '')
        cliente.registro_completo = True
        
        # Aquí se podrían guardar las imágenes en un servidor real
        # Por ahora, guardamos los nombres de archivo como referencia
        cliente.foto_cedula_frente = data.get('foto_cedula_frente', '')
        cliente.foto_cedula_reverso = data.get('foto_cedula_reverso', '')
        
        db.session.add(cliente)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': '¡Registro completado exitosamente!',
            'user': cliente.to_dict()
        })
    else:
        # Registro parcial (inicial)
        db.session.add(cliente)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'message': 'Cuenta creada exitosamente. Por favor completa tu perfil.',
            'data': cliente.to_dict()
        }), 201


@app.route('/api/clientes', methods=['GET'])
def get_clientes():
    """Obtener todos los clientes"""
    clientes = Cliente.query.all()
    return jsonify({
        'success': True,
        'data': [cliente.to_dict() for cliente in clientes],
        'total': len(clientes)
    })


@app.route('/api/clientes/<cliente_id>', methods=['GET'])
def get_cliente(cliente_id):
    """Obtener un cliente específico"""
    cliente = Cliente.query.get(cliente_id)
    if not cliente:
        return jsonify({'success': False, 'error': 'Cliente no encontrado'}), 404
    
    return jsonify({
        'success': True,
        'data': cliente.to_dict()
    })


@app.route('/api/clientes/<cliente_id>', methods=['PUT'])
def update_cliente(cliente_id):
    """Actualizar un cliente"""
    cliente = Cliente.query.get(cliente_id)
    if not cliente:
        return jsonify({'success': False, 'error': 'Cliente no encontrado'}), 404
    
    data = request.get_json()
    
    # Actualizar campos
    cliente.nombre = data.get('nombre', cliente.nombre)
    cliente.apellido = data.get('apellido', cliente.apellido)
    cliente.telefono = data.get('telefono', cliente.telefono)
    cliente.correo = data.get('correo', cliente.correo)
    cliente.direccion = data.get('direccion', cliente.direccion)
    cliente.donde_vive = data.get('donde_vive', cliente.donde_vive)
    cliente.pais = data.get('pais', cliente.pais)
    cliente.foto_cedula_frente = data.get('foto_cedula_frente', cliente.foto_cedula_frente)
    cliente.foto_cedula_reverso = data.get('foto_cedula_reverso', cliente.foto_cedula_reverso)
    cliente.foto_persona = data.get('foto_persona', cliente.foto_persona)
    cliente.registro_completo = data.get('registro_completo', cliente.registro_completo)
    
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': 'Cliente actualizado',
        'user': cliente.to_dict()  # Cambiado de 'data' a 'user' para consistencia
    })


@app.route('/api/clientes/<cliente_id>', methods=['DELETE'])
def delete_cliente(cliente_id):
    """Eliminar un cliente"""
    cliente = Cliente.query.get(cliente_id)
    if not cliente:
        return jsonify({'success': False, 'error': 'Cliente no encontrado'}), 404
    
    db.session.delete(cliente)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': 'Cliente eliminado correctamente'
    })


@app.route('/api/prestamos', methods=['GET'])
def get_prestamos():
    """Obtener todos los préstamos"""
    prestamos = Prestamo.query.all()
    return jsonify({
        'success': True,
        'data': [prestamo.to_dict() for prestamo in prestamos],
        'total': len(prestamos)
    })


@app.route('/api/prestamos', methods=['POST'])
def create_prestamo():
    """Crear un nuevo préstamo"""
    data = request.get_json()
    
    # Validar campos requeridos
    if not data.get('cliente_id') or not data.get('monto') or not data.get('tasa'):
        return jsonify({'success': False, 'error': 'Campos requeridos: cliente_id, monto, tasa'}), 400
    
    # Verificar que el cliente existe
    cliente = Cliente.query.get(data['cliente_id'])
    if not cliente:
        return jsonify({'success': False, 'error': 'Cliente no encontrado'}), 404
    
    # Calcular monto total con tasa (con redondeo a 2 decimales para precisión)
    monto = round(float(data['monto']), 2)
    tasa = float(data['tasa'])
    monto_total = round(monto + (monto * tasa / 100), 2)
    
    # Calcular monto cuota
    tipo_pago = data.get('tipo_pago', 'cuota')
    cuotas = data.get('cuotas')
    if cuotas:
        cuotas = int(cuotas)
    else:
        cuotas = 1
        
    monto_cuota = round(monto_total / cuotas, 2)
    
    # Crear préstamo
    prestamo = Prestamo(
        id=f"prestamo_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}_{uuid.uuid4().hex[:8]}",
        cliente_id=data['cliente_id'],
        monto=monto,
        tasa=tasa,
        monto_total=monto_total,
        tipo_pago=tipo_pago,
        cuotas=cuotas,
        monto_cuota=monto_cuota,
        dia_pago=data.get('dia_pago'),
        saldo_pendiente=monto_total,
        descripcion=data.get('descripcion', ''),
        comprobante_url=data.get('comprobante_url'),
        fecha_inicio=datetime.utcnow(),
        fecha_fin=data.get('fecha_fin')
    )
    
    db.session.add(prestamo)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': 'Préstamo creado exitosamente',
        'data': prestamo.to_dict()
    }), 201


@app.route('/api/prestamos/<prestamo_id>', methods=['PUT'])
def update_prestamo(prestamo_id):
    """Actualizar un préstamo"""
    prestamo = Prestamo.query.get(prestamo_id)
    if not prestamo:
        return jsonify({'success': False, 'error': 'Préstamo no encontrado'}), 404
        
    data = request.get_json()
    
    # Obtener valores actualizados
    monto = round(float(data.get('monto', prestamo.monto)), 2)
    tasa = float(data.get('tasa', prestamo.tasa))
    tipo_pago = data.get('tipo_pago', prestamo.tipo_pago)
    cuotas = int(data.get('cuotas', prestamo.cuotas or 1))
    
    # Calcular nuevos montos
    monto_total = round(monto + (monto * tasa / 100), 2)
    monto_cuota = round(monto_total / cuotas, 2)
    
    # Calcular nuevo saldo pendiente basado en los pagos ya hechos
    total_pagado = prestamo.total_pagado or 0
    saldo_pendiente = round(max(0, monto_total - total_pagado), 2)
    
    # Actualizar campos
    prestamo.monto = monto
    prestamo.tasa = tasa
    prestamo.monto_total = monto_total
    prestamo.tipo_pago = tipo_pago
    prestamo.cuotas = cuotas
    prestamo.monto_cuota = monto_cuota
    prestamo.saldo_pendiente = saldo_pendiente
    prestamo.dia_pago = int(data.get('dia_pago', prestamo.dia_pago or 1))
    prestamo.descripcion = data.get('descripcion', prestamo.descripcion)
    
    if data.get('fecha_inicio'):
        try:
            # Soportar ISO 8601 string
            fecha_str = data['fecha_inicio']
            if 'T' in fecha_str:
                fecha_str = fecha_str.split('T')[0]
            prestamo.fecha_inicio = datetime.strptime(fecha_str, '%Y-%m-%d')
        except ValueError:
            pass
            
    # Si está totalmente pagado, actualizar estado
    if saldo_pendiente <= 0.01:
        prestamo.estado = 'completado'
        prestamo.fecha_fin = datetime.utcnow()
        prestamo.saldo_pendiente = 0
    else:
        prestamo.estado = 'activo'
        prestamo.fecha_fin = None
        
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': 'Préstamo actualizado exitosamente',
        'data': prestamo.to_dict()
    })


@app.route('/api/prestamos/cliente/<cliente_id>', methods=['GET'])
def get_prestamos_cliente(cliente_id):
    """Obtener préstamos de un cliente específico"""
    prestamos = Prestamo.query.filter_by(cliente_id=cliente_id).all()
    return jsonify({
        'success': True,
        'data': [prestamo.to_dict() for prestamo in prestamos],
        'total': len(prestamos)
    })


@app.route('/api/prestamos/<prestamo_id>', methods=['DELETE'])
def delete_prestamo(prestamo_id):
    """Eliminar un préstamo y sus pagos"""
    prestamo = Prestamo.query.get(prestamo_id)
    if not prestamo:
        return jsonify({'success': False, 'error': 'Préstamo no encontrado'}), 404
    
    # Eliminar todos los pagos asociados
    Pago.query.filter_by(prestamo_id=prestamo_id).delete()
    
    # Eliminar el préstamo
    db.session.delete(prestamo)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': 'Préstamo eliminado correctamente'
    })


@app.route('/api/prestamos/<prestamo_id>/pagar', methods=['POST'])
def registrar_pago(prestamo_id):
    """Registrar un pago de préstamo - crea un registro por cada cuota pagada"""
    prestamo = Prestamo.query.get(prestamo_id)
    if not prestamo:
        return jsonify({'success': False, 'error': 'Préstamo no encontrado'}), 404
    
    data = request.get_json()
    monto_total = float(data.get('monto', 0))
    tipo = data.get('tipo', 'efectivo')  # 'efectivo' o 'transferencia'
    
    if monto_total <= 0:
        return jsonify({'success': False, 'error': 'Monto debe ser mayor a 0'}), 400
    
    # Obtener cuotas a pagar
    cuotas_pagadas = data.get('cuotas_pagadas', [])
    monto_cuota = prestamo.monto_cuota or 0
    
    if not cuotas_pagadas:
        return jsonify({'success': False, 'error': 'No se especificaron cuotas a pagar'}), 400
    
    # Calcular vuelto si es efectivo
    vuelto = 0
    cuota_con_descuento = None
    nueva_cuota_monto = None
    
    if tipo == 'efectivo' and monto_cuota > 0:
        cuotas_completas = len(cuotas_pagadas)
        monto_cuotas_completas = cuotas_completas * monto_cuota
        vuelto_calculado = monto_total - monto_cuotas_completas
        
        # El vuelto se aplica a la siguiente cuota (descuento)
        if vuelto_calculado > 0 and cuotas_completas >= 1:
            siguiente_cuota = cuotas_pagadas[-1] + 1
            if siguiente_cuota <= (prestamo.cuotas or 0):
                vuelto = vuelto_calculado
                cuota_con_descuento = siguiente_cuota
                nueva_cuota_monto = max(0, monto_cuota - vuelto)
    
    # Crear un pago individual por cada cuota
    pagos_creados = []
    base_time = datetime.utcnow()
    
    for i, num_cuota in enumerate(cuotas_pagadas):
        # Generar timestamp único para cada pago
        timestamp = (base_time + timedelta(seconds=i)).strftime('%Y%m%d%H%M%S')
        
        pago = Pago(
            id=f"pago_{timestamp}_{uuid.uuid4().hex[:8]}",
            prestamo_id=prestamo_id,
            monto=monto_cuota if monto_cuota > 0 else (monto_total / len(cuotas_pagadas)),
            cuota_numero=num_cuota,
            tipo='cuota',
            metodo_pago=tipo,
            notas=data.get('notas', f'Pago cuota #{num_cuota}') if i == 0 else f'Pago cuota #{num_cuota}',
            vuelto=vuelto if i == len(cuotas_pagadas) - 1 else 0,  # Vuelto solo en última cuota
            cuota_con_descuento=cuota_con_descuento if i == len(cuotas_pagadas) - 1 else None,
            referencia=data.get('referencia', '') if tipo == 'transferencia' and i == 0 else None,
            comprobante_url=data.get('comprobante', '') if tipo == 'transferencia' and i == 0 else None
        )
        db.session.add(pago)
        pagos_creados.append(pago)
    
    # Actualizar préstamo (redondear a 2 decimales para evitar problemas de punto flotante)
    prestamo.total_pagado = round(prestamo.total_pagado + monto_total, 2)
    prestamo.saldo_pendiente = round(max(0, prestamo.saldo_pendiente - monto_total), 2)
    
    # Verificar si el préstamo está completado
    # Criterio 1: Saldo pendiente <= 0.01 (tolerancia punto flotante)
    # Criterio 2: Se pagaron todas las cuotas pendientes
    saldo_cubierto = prestamo.saldo_pendiente <= 0.01
    
    # Calcular cuotas únicas pagadas en el préstamo
    cuotas_pagadas_existentes = set()
    for p in prestamo.pagos:
        if p.cuota_numero:
            cuotas_pagadas_existentes.add(p.cuota_numero)
    
    # Total de cuotas únicas pagadas después de este pago
    total_cuotas_pagadas = len(cuotas_pagadas_existentes) + len(cuotas_pagadas)
    total_cuotas = prestamo.cuotas or 1
    todas_cuotas_pagadas = total_cuotas_pagadas >= total_cuotas
    
    if saldo_cubierto or todas_cuotas_pagadas:
        prestamo.estado = 'completado'
        prestamo.fecha_fin = datetime.utcnow()
        prestamo.saldo_pendiente = 0  # Forzar a 0 para evitar valores negativos pequeños
    
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': f'{len(pagos_creados)} pagos registrados exitosamente',
        'data': {
            'pagos': [p.to_dict() for p in pagos_creados],
            'cuotas_pagadas': cuotas_pagadas,
            'prestamo': prestamo.to_dict(),
            'vuelto_aplicado': {
                'vuelto': vuelto,
                'cuota_con_descuento': cuota_con_descuento,
                'nueva_cuota_monto': nueva_cuota_monto
            } if vuelto > 0 else None
        }
    })


@app.route('/api/pagos/<pago_id>', methods=['DELETE'])
def eliminar_pago(pago_id):
    """Eliminar un pago y actualizar el préstamo"""
    from urllib.parse import unquote
    
    # Decodificar URL encoding si existe
    pago_id_decoded = unquote(pago_id)
    print(f"DEBUG eliminar_pago - pago_id raw: '{pago_id}'")
    print(f"DEBUG eliminar_pago - pago_id decoded: '{pago_id_decoded}'")
    
    # Intentar buscar con el ID decodificado
    pago = Pago.query.get(pago_id_decoded)
    
    # Si no se encuentra, intentar con el ID original
    if not pago:
        pago = Pago.query.get(pago_id)
    
    if not pago:
        print(f"DEBUG - Pago no encontrado en BD. Buscando todos los pagos...")
        todos_pagos = Pago.query.all()
        print(f"DEBUG - Total pagos en BD: {len(todos_pagos)}")
        if todos_pagos:
            print(f"DEBUG - Primeros 3 IDs: {[p.id for p in todos_pagos[:3]]}")
        return jsonify({'success': False, 'error': 'Pago no encontrado'}), 404
    
    prestamo = Prestamo.query.get(pago.prestamo_id)
    if not prestamo:
        return jsonify({'success': False, 'error': 'Préstamo no encontrado'}), 404
    
    # Revertir el pago del préstamo (redondear a 2 decimales)
    prestamo.total_pagado = round(max(0, prestamo.total_pagado - pago.monto), 2)
    prestamo.saldo_pendiente = round(min(prestamo.monto_total, prestamo.saldo_pendiente + pago.monto), 2)
    
    # Si el préstamo estaba completado, volver a activo
    if prestamo.estado == 'completado':
        prestamo.estado = 'activo'
        prestamo.fecha_fin = None
    
    db.session.delete(pago)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': 'Pago eliminado correctamente',
        'data': {
            'prestamo': prestamo.to_dict()
        }
    })


@app.route('/api/pagos/<pago_id>', methods=['PUT'])
def editar_pago(pago_id):
    """Editar un pago y actualizar el préstamo"""
    pago = Pago.query.get(pago_id)
    if not pago:
        return jsonify({'success': False, 'error': 'Pago no encontrado'}), 404
    
    prestamo = Prestamo.query.get(pago.prestamo_id)
    if not prestamo:
        return jsonify({'success': False, 'error': 'Préstamo no encontrado'}), 404
    
    data = request.get_json()
    nuevo_monto = float(data.get('monto', pago.monto))
    nuevas_notas = data.get('notas', pago.notas)
    nuevo_metodo = data.get('metodo_pago', pago.metodo_pago)
    
    # Calcular diferencia de monto
    diferencia = nuevo_monto - pago.monto
    
    # Actualizar el pago
    pago.monto = round(nuevo_monto, 2)
    pago.notas = nuevas_notas
    pago.metodo_pago = nuevo_metodo
    
    # Actualizar el préstamo
    prestamo.total_pagado = round(prestamo.total_pagado + diferencia, 2)
    prestamo.saldo_pendiente = round(max(0, prestamo.saldo_pendiente - diferencia), 2)
    
    # Verificar si el préstamo debe cambiar de estado
    if prestamo.estado == 'completado' and prestamo.saldo_pendiente > 0.01:
        # Si estaba completado y ahora tiene saldo pendiente, volver a activo
        prestamo.estado = 'activo'
        prestamo.fecha_fin = None
    elif prestamo.estado == 'activo' and prestamo.saldo_pendiente <= 0.01:
        # Si estaba activo y ahora está pagado, marcar como completado
        prestamo.estado = 'completado'
        prestamo.fecha_fin = datetime.utcnow()
        prestamo.saldo_pendiente = 0
    
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': 'Pago actualizado correctamente',
        'data': {
            'pago': pago.to_dict(),
            'prestamo': prestamo.to_dict()
        }
    })


@app.route('/api/dashboard/stats')
def get_dashboard_stats():
    """Obtener estadísticas del dashboard"""
    total_clientes = Cliente.query.count()
    total_prestamos = Prestamo.query.count()
    prestamos_activos = Prestamo.query.filter_by(estado='activo').count()
    prestamos_completados = Prestamo.query.filter_by(estado='completado').count()
    
    # Calcular totales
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
            'total_por_cobrar': total_por_cobrar
        }
    })


# ============================================
# RUTAS DE LA INTERFAZ WEB
# ============================================

@app.route('/')
def index():
    """Página principal - Login"""
    return render_template('index.html')


@app.route('/app')
def app_main():
    """Aplicación principal"""
    return render_template('app.html')


# ============================================
# INICIALIZACIÓN
# ============================================

@app.route('/upload', methods=['POST'])
def upload_file():
    """Subir archivo"""
    print(f"DEBUG: Upload endpoint llamado")
    print(f"DEBUG: Files en request: {list(request.files.keys())}")
    
    if 'file' not in request.files:
        print("DEBUG: No se encontró el archivo en request.files")
        return jsonify({'error': 'No se encontró el archivo'}), 400
    
    file = request.files['file']
    print(f"DEBUG: Archivo recibido: {file.filename}")
    
    if file.filename == '':
        print("DEBUG: Nombre de archivo vacío")
        return jsonify({'error': 'No se seleccionó ningún archivo'}), 400
    
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        # Generar nombre único para evitar sobrescribir
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        unique_filename = f"{timestamp}_{filename}"
        
        print(f"DEBUG: Nombre único generado: {unique_filename}")
        print(f"DEBUG: Ruta completa: {os.path.join(UPLOAD_FOLDER, unique_filename)}")
        
        filepath = os.path.join(UPLOAD_FOLDER, unique_filename)
        file.save(filepath)
        
        print(f"DEBUG: Archivo guardado exitosamente")
        
        return jsonify({
            'success': True,
            'filename': unique_filename,
            'original_filename': file.filename
        })
    
    print(f"DEBUG: Tipo de archivo no permitido: {file.filename}")
    return jsonify({'error': 'Tipo de archivo no permitido'}), 400

@app.route('/uploads/<filename>')
def serve_file(filename):
    """Servir archivos estáticos desde la carpeta uploads"""
    filepath = os.path.join(UPLOAD_FOLDER, filename)
    print(f"DEBUG: Intentando servir archivo: {filename}")
    print(f"DEBUG: Ruta completa: {filepath}")
    print(f"DEBUG: Archivo existe: {os.path.exists(filepath)}")
    
    try:
        return send_file(filepath)
    except FileNotFoundError:
        print(f"DEBUG: Archivo no encontrado: {filepath}")
        return jsonify({'error': 'Archivo no encontrado'}), 404


# ============================================
# EXPORTAR REPORTES EN PDF
# ============================================

class PDFReport(FPDF):
    """Clase personalizada para generar reportes PDF"""
    def header(self):
        # Logo o título
        self.set_font('Arial', 'B', 16)
        self.set_text_color(33, 37, 41)
        self.cell(0, 10, 'Gestor de Prestamos', 0, 1, 'C')
        self.set_font('Arial', '', 10)
        self.set_text_color(108, 117, 125)
        self.cell(0, 5, f'Generado: {datetime.now().strftime("%d/%m/%Y %H:%M")}', 0, 1, 'C')
        self.ln(10)
        # Linea separadora
        self.set_draw_color(222, 226, 230)
        self.line(10, self.get_y(), 200, self.get_y())
        self.ln(5)
    
    def footer(self):
        self.set_y(-15)
        self.set_font('Arial', 'I', 8)
        self.set_text_color(128, 128, 128)
        self.cell(0, 10, f'Pagina {self.page_no()}', 0, 0, 'C')
    
    def chapter_title(self, title):
        self.set_font('Arial', 'B', 14)
        self.set_text_color(33, 37, 41)
        self.cell(0, 10, title, 0, 1, 'L')
        self.ln(2)
    
    def table_header(self, headers, widths):
        self.set_font('Arial', 'B', 10)
        self.set_fill_color(240, 240, 240)
        self.set_text_color(33, 37, 41)
        for header, width in zip(headers, widths):
            self.cell(width, 8, header, 1, 0, 'C', True)
        self.ln()
    
    def table_row(self, data, widths, align='L'):
        self.set_font('Arial', '', 9)
        self.set_text_color(33, 37, 41)
        for text, width in zip(data, widths):
            # Truncar texto si es muy largo
            text_str = str(text) if text is not None else ''
            if len(text_str) > 30:
                text_str = text_str[:27] + '...'
            self.cell(width, 7, text_str, 1, 0, align)
        self.ln()


@app.route('/api/reportes/clientes/pdf', methods=['GET'])
def export_clientes_pdf():
    """Exportar lista de clientes en PDF"""
    clientes = Cliente.query.all()
    
    pdf = PDFReport()
    pdf.add_page()
    pdf.chapter_title('Reporte de Clientes')
    
    # Estadísticas
    pdf.set_font('Arial', 'B', 11)
    pdf.cell(0, 8, f'Total de clientes: {len(clientes)}', 0, 1, 'L')
    pdf.ln(5)
    
    # Tabla de clientes
    headers = ['ID', 'Nombre', 'Cedula', 'Telefono', 'Correo', 'Estado']
    widths = [25, 40, 25, 30, 50, 20]
    pdf.table_header(headers, widths)
    
    for cliente in clientes:
        estado = 'Completo' if cliente.registro_completo else 'Pendiente'
        data = [
            cliente.id[:8] + '...',
            f"{cliente.nombre} {cliente.apellido}",
            cliente.cedula,
            cliente.telefono,
            cliente.correo,
            estado
        ]
        pdf.table_row(data, widths)
    
    # Generar PDF en memoria
    output = BytesIO()
    pdf.output(output)
    output.seek(0)
    
    return send_file(
        output,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f'clientes_{datetime.now().strftime("%Y%m%d_%H%M%S")}.pdf'
    )


@app.route('/api/reportes/prestamos/pdf', methods=['GET'])
def export_prestamos_pdf():
    """Exportar lista de prestamos en PDF"""
    prestamos = Prestamo.query.all()
    
    pdf = PDFReport()
    pdf.add_page()
    pdf.chapter_title('Reporte de Prestamos')
    
    # Estadísticas
    total_activos = sum(1 for p in prestamos if p.estado == 'activo')
    total_completados = sum(1 for p in prestamos if p.estado == 'completado')
    monto_total = sum(p.monto_total for p in prestamos)
    
    pdf.set_font('Arial', 'B', 11)
    pdf.cell(0, 8, f'Total prestamos: {len(prestamos)} | Activos: {total_activos} | Completados: {total_completados}', 0, 1, 'L')
    pdf.cell(0, 8, f'Monto total: ${monto_total:,.2f}', 0, 1, 'L')
    pdf.ln(5)
    
    # Tabla de prestamos
    headers = ['ID', 'Cliente', 'Monto', 'Tasa', 'Total', 'Estado', 'Saldo']
    widths = [25, 35, 25, 15, 25, 25, 25]
    pdf.table_header(headers, widths)
    
    for prestamo in prestamos:
        cliente_nombre = prestamo.cliente.nombre if prestamo.cliente else 'N/A'
        data = [
            prestamo.id[:8] + '...',
            cliente_nombre[:15],
            f"${prestamo.monto:,.0f}",
            f"{prestamo.tasa}%",
            f"${prestamo.monto_total:,.0f}",
            prestamo.estado.upper(),
            f"${prestamo.saldo_pendiente:,.0f}"
        ]
        pdf.table_row(data, widths, align='C')
    
    output = BytesIO()
    pdf.output(output)
    output.seek(0)
    
    return send_file(
        output,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f'prestamos_{datetime.now().strftime("%Y%m%d_%H%M%S")}.pdf'
    )


@app.route('/api/reportes/pagos/pdf', methods=['GET'])
def export_pagos_pdf():
    """Exportar historial de pagos en PDF"""
    pagos = Pago.query.order_by(Pago.fecha.desc()).all()
    
    pdf = PDFReport()
    pdf.add_page()
    pdf.chapter_title('Reporte de Pagos')
    
    # Estadísticas
    total_pagos = len(pagos)
    monto_total = sum(p.monto for p in pagos)
    
    pdf.set_font('Arial', 'B', 11)
    pdf.cell(0, 8, f'Total de pagos: {total_pagos}', 0, 1, 'L')
    pdf.cell(0, 8, f'Monto total recaudado: ${monto_total:,.2f}', 0, 1, 'L')
    pdf.ln(5)
    
    # Tabla de pagos
    headers = ['ID', 'Fecha', 'Cliente', 'Cuota', 'Monto', 'Metodo']
    widths = [30, 25, 40, 20, 25, 30]
    pdf.table_header(headers, widths)
    
    for pago in pagos:
        cliente_nombre = pago.prestamo.cliente.nombre if pago.prestamo and pago.prestamo.cliente else 'N/A'
        fecha_str = pago.fecha.strftime('%d/%m/%Y') if pago.fecha else '-'
        data = [
            pago.id[:10] + '...',
            fecha_str,
            cliente_nombre[:15],
            f"#{pago.cuota_numero}" if pago.cuota_numero else '-',
            f"${pago.monto:,.0f}",
            pago.metodo_pago or 'Efectivo'
        ]
        pdf.table_row(data, widths, align='C')
    
    output = BytesIO()
    pdf.output(output)
    output.seek(0)
    
    return send_file(
        output,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f'pagos_{datetime.now().strftime("%Y%m%d_%H%M%S")}.pdf'
    )


def init_db():
    """Inicializar base de datos (sin datos de ejemplo)"""
    with app.app_context():
        db.create_all()
        print("✅ Base de datos inicializada (vacía)")
@app.route('/api/reportes/mi-historial/<cliente_id>/pdf', methods=['GET'])
def export_historial_cliente_pdf(cliente_id):
    """Exportar historial de préstamos y pagos de un cliente en PDF"""
    cliente = Cliente.query.get_or_404(cliente_id)
    tipo = request.args.get('tipo', 'completo')  # activos, completados, pagos, completo
    
    prestamos = Prestamo.query.filter_by(cliente_id=cliente_id).all()
    pagos = Pago.query.join(Prestamo).filter(Prestamo.cliente_id == cliente_id).order_by(Pago.fecha.desc()).all()
    
    pdf = PDFReport()
    pdf.add_page()
    
    titulos = {
        'activos': 'Reporte de Prestamos Activos',
        'completados': 'Reporte de Prestamos Realizados',
        'pagos': 'Reporte de Pagos',
        'completo': 'Historial Completo de Cliente'
    }
    
    pdf.chapter_title(f"{titulos.get(tipo, 'Reporte de Cliente')}: {cliente.nombre} {cliente.apellido}")
    
    # Datos del cliente
    pdf.set_font('Arial', '', 11)
    pdf.cell(0, 6, f'Cedula: {cliente.cedula}', 0, 1)
    pdf.cell(0, 6, f'Telefono: {cliente.telefono}', 0, 1)
    pdf.cell(0, 6, f'Correo: {cliente.correo}', 0, 1)
    pdf.ln(5)
    
    activos = [p for p in prestamos if p.estado == 'activo']
    completados = [p for p in prestamos if p.estado == 'completado']
    
    if tipo == 'completo':
        # Estadísticas generales
        pdf.set_font('Arial', 'B', 12)
        pdf.cell(0, 8, 'Resumen de Prestamos', 0, 1, 'L')
        pdf.set_font('Arial', '', 11)
        pdf.cell(0, 6, f'Prestamos Activos: {len(activos)}', 0, 1)
        pdf.cell(0, 6, f'Prestamos Completados: {len(completados)}', 0, 1)
        pdf.ln(5)
        
    if tipo in ['completo', 'activos']:
        if activos:
            pdf.set_font('Arial', 'B', 11)
            pdf.cell(0, 8, 'Prestamos Activos:', 0, 1)
            pdf.set_font('Arial', '', 10)
            headers = ['ID', 'Monto', 'Total', 'Saldo', 'Cuotas']
            widths = [25, 30, 30, 30, 25]
            pdf.table_header(headers, widths)
            for p in activos:
                data = [
                    p.id[:8] + '...',
                    f'${p.monto:,.2f}',
                    f'${p.monto_total:,.2f}',
                    f'${p.saldo_pendiente:,.2f}',
                    str(p.cuotas) if p.cuotas else 'Unico'
                ]
                pdf.table_row(data, widths)
            pdf.ln(5)
        elif tipo == 'activos':
            pdf.set_font('Arial', '', 11)
            pdf.cell(0, 8, 'No tienes prestamos activos en este momento.', 0, 1, 'L')
            
    if tipo in ['completo', 'completados']:
        if completados:
            pdf.set_font('Arial', 'B', 11)
            pdf.cell(0, 8, 'Prestamos Realizados (Completados):', 0, 1)
            pdf.set_font('Arial', '', 10)
            headers = ['ID', 'Monto', 'Total Pagado', 'Fecha Fin']
            widths = [25, 30, 30, 40]
            pdf.table_header(headers, widths)
            for p in completados:
                fecha_fin_str = p.fecha_fin.strftime('%Y-%m-%d') if p.fecha_fin else 'N/A'
                data = [
                    p.id[:8] + '...',
                    f'${p.monto:,.2f}',
                    f'${p.total_pagado:,.2f}',
                    fecha_fin_str
                ]
                pdf.table_row(data, widths)
            pdf.ln(5)
        elif tipo == 'completados':
            pdf.set_font('Arial', '', 11)
            pdf.cell(0, 8, 'No tienes prestamos completados.', 0, 1, 'L')
            
    if tipo in ['completo', 'pagos']:
        pdf.set_font('Arial', 'B', 12)
        pdf.cell(0, 8, 'Historial de Pagos', 0, 1, 'L')
        if pagos:
            headers = ['Fecha', 'Monto', 'Tipo', 'Metodo', 'Comprobante']
            widths = [35, 30, 30, 30, 60]
            pdf.table_header(headers, widths)
            for pago in pagos:
                comprobante = 'Si (Ver adjunto/URL)' if pago.comprobante_url else 'No'
                data = [
                    pago.fecha.strftime('%Y-%m-%d %H:%M'),
                    f'${pago.monto:,.2f}',
                    pago.tipo.capitalize() if pago.tipo else 'N/A',
                    pago.metodo_pago.capitalize() if pago.metodo_pago else 'N/A',
                    comprobante
                ]
                pdf.table_row(data, widths)
        else:
            pdf.set_font('Arial', '', 11)
            pdf.cell(0, 8, 'No hay pagos registrados.', 0, 1, 'L')
            
    output = BytesIO()
    pdf.output(output)
    output.seek(0)
    
    return send_file(
        output,
        mimetype='application/pdf',
        as_attachment=True,
        download_name=f'reporte_{tipo}_{cliente.nombre}_{cliente.apellido}.pdf'
    )

# ============================================
# RUTAS DE SOPORTE (CHAT)
# ============================================

@app.route('/api/soporte/conversaciones', methods=['GET'])
def get_conversaciones():
    """Obtener lista de clientes para el panel de admin con el último mensaje"""
    clientes = Cliente.query.all()
    conversaciones = []
    
    for c in clientes:
        if c.rol == 'admin': continue
        ultimo_mensaje = Mensaje.query.filter_by(cliente_id=c.id).order_by(Mensaje.fecha.desc()).first()
        mensajes_sin_leer = Mensaje.query.filter_by(cliente_id=c.id, remitente='cliente', leido=False).count()
        
        conversaciones.append({
            'cliente': c.to_dict(),
            'ultimo_mensaje': ultimo_mensaje.to_dict() if ultimo_mensaje else None,
            'sin_leer': mensajes_sin_leer
        })
        
    # Ordenar: primero los que tienen mensajes sin leer, luego por fecha del último mensaje
    conversaciones.sort(key=lambda x: (
        x['sin_leer'] == 0, 
        -(datetime.strptime(x['ultimo_mensaje']['fecha'], "%Y-%m-%dT%H:%M:%S.%f") if x['ultimo_mensaje'] and '.' in x['ultimo_mensaje']['fecha'] else (datetime.strptime(x['ultimo_mensaje']['fecha'], "%Y-%m-%dT%H:%M:%S") if x['ultimo_mensaje'] else datetime.min)).timestamp()
    ))
    return jsonify(conversaciones)

@app.route('/api/soporte/mensajes/<cliente_id>', methods=['GET'])
def get_mensajes(cliente_id):
    """Obtener historial de chat de un cliente y marcar como leídos"""
    mensajes = Mensaje.query.filter_by(cliente_id=cliente_id).order_by(Mensaje.fecha.asc()).all()
    
    # Si quien consulta es admin (lo asumimos por ahora al abrir el chat), marcamos como leídos los del cliente.
    # En una app real, pasaríamos el rol por parámetro o token.
    # Vamos a marcar todo lo que no sea nuestro como leído.
    rol = request.args.get('rol', 'cliente')
    
    for m in mensajes:
        if rol == 'admin' and m.remitente == 'cliente' and not m.leido:
            m.leido = True
        elif rol == 'cliente' and m.remitente != 'cliente' and not m.leido:
            m.leido = True
            
    db.session.commit()
    return jsonify([m.to_dict() for m in mensajes])

@app.route('/api/soporte/mensajes', methods=['POST'])
def send_mensaje():
    """Enviar un mensaje de chat y responder con bot si aplica"""
    data = request.json
    
    cliente_id = data.get('cliente_id')
    remitente = data.get('remitente') # 'cliente' o 'admin'
    texto = data.get('mensaje', '').strip()
    
    if not cliente_id or not remitente or not texto:
        return jsonify({'error': 'Faltan datos requeridos'}), 400
        
    nuevo_mensaje = Mensaje(
        id=str(uuid.uuid4()),
        cliente_id=cliente_id,
        remitente=remitente,
        mensaje=texto,
        leido=False
    )
    db.session.add(nuevo_mensaje)
    db.session.commit()
    
    respuesta_bot = None
    # Lógica básica del Chatbot si el remitente es el cliente
    if remitente == 'cliente':
        texto_lower = texto.lower()
        respuesta_texto = ""
        
        if "pago" in texto_lower or "comprobante" in texto_lower:
            respuesta_texto = "¡Hola! Veo que mencionas un pago. Si tu pago no se ha reflejado aún, recuerda que las transferencias pueden tardar unas horas en procesarse. Un administrador revisará tu comprobante en breve."
        elif "error" in texto_lower or "problema" in texto_lower:
            respuesta_texto = "Entiendo que tienes un problema. He notificado a soporte técnico para que revisen tu caso lo antes posible."
        elif "prestamo" in texto_lower or "préstamo" in texto_lower or "credito" in texto_lower:
            respuesta_texto = "Si tienes dudas sobre un préstamo activo o uno nuevo, por favor detalla tu consulta y un agente te responderá pronto."
        else:
            respuesta_texto = "Hemos recibido tu mensaje. En este momento nuestros administradores no están disponibles, pero te responderán a la brevedad."
            
        bot_mensaje = Mensaje(
            id=str(uuid.uuid4()),
            cliente_id=cliente_id,
            remitente='bot',
            mensaje=respuesta_texto,
            leido=False
        )
        db.session.add(bot_mensaje)
        db.session.commit()
        respuesta_bot = bot_mensaje.to_dict()

    return jsonify({
        'mensaje': nuevo_mensaje.to_dict(),
        'bot_reply': respuesta_bot
    })

@app.route('/api/soporte/no-leidos', methods=['GET'])
def get_no_leidos():
    rol = request.args.get('rol')
    cliente_id = request.args.get('cliente_id')
    
    if rol == 'admin':
        count = Mensaje.query.filter_by(remitente='cliente', leido=False).count()
    elif rol == 'cliente' and cliente_id:
        count = Mensaje.query.filter_by(cliente_id=cliente_id, remitente='admin', leido=False).count()
    else:
        count = 0
        
    return jsonify({'count': count})

@app.route('/api/soporte/upload', methods=['POST'])
def upload_soporte_imagen():
    if 'file' not in request.files:
        return jsonify({'error': 'No file part'}), 400
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No selected file'}), 400
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        # Add timestamp to avoid overwriting
        timestamp = int(datetime.utcnow().timestamp())
        filename = f"chat_{timestamp}_{filename}"
        file_path = os.path.join(UPLOAD_FOLDER, filename)
        file.save(file_path)
        
        url = f'/uploads/{filename}'
        return jsonify({'url': url})
    return jsonify({'error': 'File type not allowed'}), 400

@app.route('/api/alertas', methods=['GET'])
def get_alertas():
    rol = request.args.get('rol')
    cliente_id = request.args.get('cliente_id')
    
    today = datetime.utcnow()
    alertas = []
    
    if rol == 'admin':
        prestamos = Prestamo.query.filter_by(estado='activo').all()
    elif rol == 'cliente' and cliente_id:
        prestamos = Prestamo.query.filter_by(cliente_id=cliente_id, estado='activo').all()
    else:
        return jsonify({'error': 'Faltan parámetros'}), 400
        
    for p in prestamos:
        cliente = Cliente.query.get(p.cliente_id)
        if not cliente: continue
            
        dia_pago = p.dia_pago or 1
        import calendar
        _, last_day = calendar.monthrange(today.year, today.month)
        dia_pago_efectivo = min(dia_pago, last_day)
        
        last_pago = Pago.query.filter_by(prestamo_id=p.id).order_by(Pago.fecha.desc()).first()
        ha_pagado_este_mes = False
        if last_pago:
            if last_pago.fecha.month == today.month and last_pago.fecha.year == today.year:
                ha_pagado_este_mes = True
        
        if not ha_pagado_este_mes:
            if today.day > dia_pago_efectivo:
                alertas.append({
                    'tipo': 'atrasado',
                    'cliente': f"{cliente.nombre} {cliente.apellido}",
                    'mensaje': f"Pago atrasado del día {dia_pago_efectivo}",
                    'monto': p.monto_cuota
                })
            elif (dia_pago_efectivo - today.day) <= 2 and (dia_pago_efectivo - today.day) >= 0:
                dias_restantes = dia_pago_efectivo - today.day
                texto_dias = "hoy" if dias_restantes == 0 else f"en {dias_restantes} días"
                alertas.append({
                    'tipo': 'por_vencer',
                    'cliente': f"{cliente.nombre} {cliente.apellido}",
                    'mensaje': f"Pago vence {texto_dias}",
                    'monto': p.monto_cuota
                })
                
    return jsonify(alertas)

if __name__ == '__main__':
    init_db()
    
    # Obtener IP local
    import socket
    hostname = socket.gethostname()
    local_ip = socket.getaddrinfo(hostname, None, socket.AF_INET)[0][4][0]
    
    print(f"\n{'='*50}")
    print(f"🚀 Servidor iniciado")
    print(f"📍 Local:     http://localhost:5000")
    print(f"🌐 Red:       http://{local_ip}:5000")
    print(f"{'='*50}\n")
    
    # Iniciar servidor
    app.run(host='0.0.0.0', port=5000, debug=True)
