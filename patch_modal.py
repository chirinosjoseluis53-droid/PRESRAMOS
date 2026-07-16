import os
import re

app_html_path = r"C:\Users\jlchz\Desktop\Nueva carpeta (3)\GestorPrestamo-Python\templates\app.html"
app_js_path = r"C:\Users\jlchz\Desktop\Nueva carpeta (3)\GestorPrestamo-Python\static\js\app.js"

# 1. Update app.html
with open(app_html_path, "r", encoding="utf-8") as f:
    html_content = f.read()

# Remove the old modal (be careful to remove exactly the block)
# It starts with <!-- Modal Admin Registro Cliente --> and ends with <!-- Modal para ver fotos --> or <script
modal_pattern = re.compile(r"<!-- Modal Admin Registro Cliente -->.*?</div>\s*</div>\s*</div>", re.DOTALL)
html_content = re.sub(modal_pattern, "", html_content)

# Update the + Nuevo Cliente button
html_content = html_content.replace(
    """<button class="btn btn-primary btn-small" onclick="document.getElementById('modalAdminRegistroCliente').classList.add('active')">+ Nuevo Cliente</button>""",
    """<button class="btn btn-primary btn-small" onclick="showScreen('adminRegistroClienteScreen')">+ Nuevo Cliente</button>"""
)

# Create the new screen HTML
new_screen_html = """
            <!-- Admin Registro Cliente Screen -->
            <div class="screen" id="adminRegistroClienteScreen">
                <div class="screen-header">
                    <button class="btn btn-icon" onclick="showScreen('clientes')" title="Volver">
                        <span style="font-size: 20px;">←</span> Volver
                    </button>
                    <h2>👤 Registrar Nuevo Cliente</h2>
                </div>
                <div class="form-card" style="max-width: 600px; margin: 20px auto; padding: 20px; background: var(--bg-card); border-radius: 12px; box-shadow: var(--shadow);">
                    <div class="input-row">
                        <div class="input-group half">
                            <label class="input-label">Nombre *</label>
                            <input type="text" id="adminRegNombre" class="text-input" placeholder="Nombre">
                        </div>
                        <div class="input-group half">
                            <label class="input-label">Apellido *</label>
                            <input type="text" id="adminRegApellido" class="text-input" placeholder="Apellido">
                        </div>
                    </div>
                    <div class="input-group">
                        <label class="input-label">Cédula *</label>
                        <input type="text" id="adminRegCedula" class="text-input" placeholder="Número de cédula">
                    </div>
                    <div class="input-group">
                        <label class="input-label">Teléfono *</label>
                        <input type="tel" id="adminRegTelefono" class="text-input" placeholder="04121234567">
                    </div>
                    <div class="input-group">
                        <label class="input-label">Correo *</label>
                        <input type="email" id="adminRegCorreo" class="text-input" placeholder="email@ejemplo.com">
                    </div>
                    <div class="input-group">
                        <label class="input-label">Contraseña Temporal *</label>
                        <input type="password" id="adminRegPassword" class="text-input" placeholder="Contraseña">
                    </div>
                    
                    <button class="btn btn-primary" style="width: 100%; margin-top: 15px;" onclick="adminRegistrarCliente()">Guardar Cliente</button>
                </div>
            </div>
"""

# Insert the new screen right after clienteDetalleScreen ends.
# We look for <div class="screen" id="prestamosScreen"> and insert it right before.
html_content = html_content.replace(
    """<div class="screen" id="prestamosScreen">""",
    new_screen_html + "\n            <div class=\"screen\" id=\"prestamosScreen\">"
)

with open(app_html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

# 2. Update app.js
with open(app_js_path, "r", encoding="utf-8") as f:
    js_content = f.read()

# Replace document.getElementById('modalAdminRegistroCliente').classList.remove('active');
# with showScreen('clientes');
js_content = js_content.replace(
    "document.getElementById('modalAdminRegistroCliente').classList.remove('active');",
    "showScreen('clientes');"
)

with open(app_js_path, "w", encoding="utf-8") as f:
    f.write(js_content)

print("Modal converted to screen successfully!")
