from marshmallow import Schema, fields, validate, validates_schema, ValidationError


class ClienteSchema(Schema):
    id = fields.String(dump_only=True)
    nombre = fields.String(required=True, validate=validate.Length(min=1))
    apellido = fields.String(required=True, validate=validate.Length(min=1))
    cedula = fields.String(required=True, validate=validate.Length(min=3))
    telefono = fields.String(required=True)
    correo = fields.Email(required=True)
    password = fields.String(load_only=True, required=True, validate=validate.Length(min=6))
    registro_completo = fields.Boolean(load_default=False)


class PrestamoSchema(Schema):
    id = fields.String(dump_only=True)
    cliente_id = fields.String(required=True)
    monto = fields.Float(required=True)
    tasa = fields.Float(required=True)
    tipo_pago = fields.String(load_default='cuota', validate=validate.OneOf(['cuota', 'unico']))
    cuotas = fields.Integer(load_default=1)
    dia_pago = fields.Integer()
    descripcion = fields.String()


class PagoSchema(Schema):
    id = fields.String(dump_only=True)
    prestamo_id = fields.String(required=True)
    monto = fields.Float(required=True)
    cuota_numero = fields.Integer()
    metodo_pago = fields.String()
    notas = fields.String()


class LoginSchema(Schema):
    username = fields.String(required=True)
    password = fields.String(required=True)
