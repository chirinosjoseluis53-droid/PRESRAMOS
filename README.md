# 💰 Gestor de Préstamos - Versión Python

Aplicación web completa para gestión de préstamos desarrollada en Python con Flask.

## ✨ Características

- 🌐 **Interfaz Web Moderna**: Diseño responsive con tema oscuro
- 👥 **Gestión de Clientes**: Registro, edición y eliminación
- 💰 **Préstamos**: Creación, seguimiento y gestión de cuotas
- 💳 **Pagos**: Registro de pagos y cálculo automático de saldos
- 📊 **Dashboard**: Estadísticas en tiempo real
- 📈 **Reportes**: Exportación a CSV
- 🔐 **Autenticación**: Sistema de login para admin y clientes
- 📱 **Responsive**: Funciona en desktop, tablet y móvil

## 🚀 Instalación

### 1. Crear entorno virtual (recomendado)

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Linux/Mac
python3 -m venv venv
source venv/bin/activate
```

### 2. Instalar dependencias

```bash
pip install -r requirements.txt
```

### 3. Iniciar la aplicación

```bash
python app.py
```

### 4. Migraciones de la base de datos (Flask-Migrate)

Se recomienda usar `Flask-Migrate` para manejar cambios en el esquema sin perder datos.

Usando el helper incluido (`scripts/manage_migrations.py`):

```bash
# Inicializar el directorio migrations (solo la primera vez)
python scripts/manage_migrations.py init

# Generar una migración automática desde los modelos
python scripts/manage_migrations.py migrate -m "create initial schema"

# Aplicar migraciones a la base de datos
python scripts/manage_migrations.py upgrade

# Crear una nueva revisión vacía
python scripts/manage_migrations.py revision -m "mensaje"

# Marcar la DB como actual sin aplicar migraciones (útil en algunos despliegues)
python scripts/manage_migrations.py stamp head
```

Si prefieres usar el CLI de Flask-Migrate directamente, exporta la app:

```bash
export FLASK_APP=manage.py
flask db init
flask db migrate -m "mensaje"
flask db upgrade
```

El servidor se iniciará en:
- 📍 Local: http://localhost:5000
- 🌐 Red: http://192.168.1.XXX:5000 (tu IP local)

## 📋 Credenciales de prueba

### Administrador
- **Usuario:** `admin`
- **Contraseña:** `1234`

### Clientes Demo
| Cédula | Contraseña | Nombre |
|--------|------------|--------|
| 12345678 | demo123 | Juan Pérez |
| 87654321 | demo123 | María González |
| 11223344 | demo123 | Carlos Rodríguez |
| 55667788 | demo123 | Ana Martínez |
| 99887766 | demo123 | Luis Hernández |

## 🏗️ Estructura del Proyecto

```
GestorPrestamo-Python/
├── app.py                 # Aplicación principal Flask
├── requirements.txt       # Dependencias
├── README.md             # Este archivo
├── gestor_prestamos.db   # Base de datos SQLite (auto-generada)
├── static/
│   ├── css/
│   │   └── style.css     # Estilos con tema oscuro
│   └── js/
│       └── app.js        # Lógica de la interfaz
└── templates/
    ├── index.html        # Login y registro
    └── app.html          # Dashboard principal
```

## 🔧 Tecnologías Utilizadas

- **Backend**: Flask, SQLAlchemy, Flask-CORS
- **Base de Datos**: SQLite
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Diseño**: CSS Grid, Flexbox, Variables CSS
- **Seguridad**: Werkzeug (hashing de contraseñas)

## 📱 Acceso desde el Teléfono

1. Asegúrate de que tu PC y teléfono estén en la misma red WiFi
2. Inicia el servidor con `python app.py`
3. Abre en tu teléfono: `http://[IP-DE-TU-PC]:5000`

Para ver tu IP local, el servidor la muestra al iniciar.

## 🔌 API Endpoints

### Autenticación
- `POST /api/login` - Iniciar sesión
- `POST /api/register` - Registrar cliente

### Clientes
- `GET /api/clientes` - Listar todos
- `GET /api/clientes/<id>` - Obtener uno
- `PUT /api/clientes/<id>` - Actualizar
- `DELETE /api/clientes/<id>` - Eliminar

### Préstamos
- `GET /api/prestamos` - Listar todos
- `POST /api/prestamos` - Crear préstamo
- `GET /api/prestamos/cliente/<id>` - Por cliente
- `POST /api/prestamos/<id>/pagar` - Registrar pago

### Dashboard
- `GET /api/dashboard/stats` - Estadísticas
- `GET /api/health` - Verificar servidor

## 🎨 Personalización

### Cambiar colores
Edita `static/css/style.css` y modifica las variables CSS:

```css
:root {
    --bg-primary: #0f0f0f;      /* Fondo principal */
    --accent-primary: #007AFF;   /* Color principal */
    --accent-secondary: #00C853;  /* Éxito/Progreso */
    --accent-danger: #FF5252;    /* Errores */
}
```

### Cambiar puerto
En `app.py`, modifica la última línea:

```python
app.run(host='0.0.0.0', port=5000, debug=True)
```

## 🔒 Seguridad

- Contraseñas hasheadas con Werkzeug
- Validación de datos en backend
- Protección contra SQL Injection (SQLAlchemy)
- CORS habilitado para acceso desde móviles

## 🐛 Solución de Problemas

### Error: "No se puede conectar al servidor"
1. Verifica que el servidor esté corriendo
2. Comprueba el firewall de Windows
3. Asegúrate de usar la IP correcta

### Error: "No module named 'flask'"
```bash
pip install flask flask-sqlalchemy flask-cors werkzeug
```

### Puerto ocupado
Cambia el puerto en `app.py`:
```python
app.run(host='0.0.0.0', port=5001)  # Puerto diferente
```

## 📝 Changelog

### v1.0.0 (2026-04-27)
- ✅ Migración completa de React Native a Python/Flask
- ✅ Diseño dark theme responsive
- ✅ Todas las funcionalidades originales
- ✅ Exportación a CSV
- ✅ Sistema de autenticación

## 📄 Licencia

MIT License - Libre uso y modificación.

## 🤝 Soporte

¿Problemas o preguntas? El servidor muestra mensajes de log detallados en la consola para debugging.

---

**Desarrollado con ❤️ usando Python + Flask**
