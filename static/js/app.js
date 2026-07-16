/**
 * GESTOR DE PRÉSTAMOS - JavaScript Principal
 * ==========================================
 * Maneja toda la lógica de la interfaz web
 */

// ============================================
// VARIABLES GLOBALES
// ============================================

let isSidebarOpen = true;
let currentUser = null;
let clientes = [];
let prestamos = [];
let currentScreen = 'dashboard';
let prestamoActual = null;

// Variables globales para el mapa
let mapaRegistro = null;
let marcadorRegistro = null;
const paisCoordinates = {
    've': [6.4238, -66.5897],
    'co': [4.5709, -74.2973],
    'pe': [-9.1900, -75.0152],
    'ec': [-1.8312, -78.1834],
    'ar': [-38.4161, -63.6167],
    'cl': [-35.6751, -71.5430],
    'mx': [23.6345, -102.5528],
    'us': [37.0902, -95.7129],
    'es': [40.4637, -3.7492],
    'do': [18.7357, -70.1627],
    'pa': [8.5380, -80.7821],
    'cr': [9.7489, -83.7534],
    'gt': [15.7835, -90.2308],
    'hn': [15.2000, -86.2419],
    'sv': [13.7942, -88.8965],
    'ni': [12.8654, -85.2072],
    'bo': [-16.2902, -63.5887],
    'py': [-23.4425, -58.4438],
    'uy': [-32.5228, -55.7658],
    'br': [-14.2350, -51.9253]
};

// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 App iniciada');
    checkAuth();
});

function checkAuth() {
    const user = localStorage.getItem('currentUser');
    if (user) {
        currentUser = JSON.parse(user);
        showApp();
    }
}

// ============================================
// NAVEGACIÓN
// ============================================

function showScreen(screen) {
    // Ocultar todas las pantallas
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    
    // Mostrar pantalla seleccionada
    const screenElement = document.getElementById(screen + 'Screen');
    if (screenElement) {
        screenElement.classList.add('active');
    }
    
    // Actualizar título
    const titles = {
        'dashboard': 'DASHBOARD',
        'clientes': 'CLIENTES',
        'adminRegistroCliente': 'NUEVO CLIENTE',
        'prestamos': 'PRÉSTAMOS',
        'nuevoPrestamo': 'NUEVO PRÉSTAMO',
        'pagos': 'PAGOS',
        'misDatos': 'MIS DATOS',
        'reportes': 'REPORTES',
        'reportePorClienteAdmin': 'REPORTE POR CLIENTES',
        'config': 'CONFIGURACIÓN'
    };
    document.getElementById('headerTitle').textContent = titles[screen] || 'DASHBOARD';

    // Actualizar menú
    document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
    event?.target?.classList.add('active');

    // Cerrar menú lateral
    toggleMenu(false);

    // Cargar datos según pantalla
    if (screen === 'dashboard') loadDashboard();
    if (screen === 'clientes') loadClientes();
    if (screen === 'prestamos') loadPrestamos();
    if (screen === 'nuevoPrestamo') loadNuevoPrestamo();
    if (screen === 'perfil') loadPerfil();
    if (screen === 'misDatos') loadMisDatos();
    if (screen === 'completarRegistro') showCompleteRegistration();
    if (screen === 'pagos') loadPagosData();
    if (screen === 'reportePorClienteAdmin') loadReportePorClienteAdmin();
    
    currentScreen = screen;
}

function toggleMenu(force) {
    const menu = document.getElementById('sideMenu');
    const overlay = document.getElementById('overlay');
    
    if (typeof force === 'boolean') {
        if (force) {
            menu.classList.add('active');
            overlay.classList.add('active');
        } else {
            menu.classList.remove('active');
            overlay.classList.remove('active');
        }
    } else {
        menu.classList.toggle('active');
        overlay.classList.toggle('active');
    }
}

function showApp() {
    // Configurar interfaz según rol
    configurarInterfazPorRol();
    
    // Siempre mostrar dashboard primero
    loadDashboard();
    
    // Después de cargar el dashboard, verificar si necesita completar registro
    setTimeout(() => {
        if (currentUser && currentUser.rol === 'cliente' && !currentUser.registro_completo) {
            // Mostrar notificación para completar registro
            mostrarNotificacionRegistroIncompleto();
        }
    }, 1000);
}

function configurarInterfazPorRol() {
    const isAdmin = currentUser && currentUser.rol === 'admin';
    const isCliente = currentUser && currentUser.rol === 'cliente';
    
    // Configurar menú según rol
    if (isCliente) {
        // Ocultar opciones de admin para clientes
        document.getElementById('menuClientes').style.display = 'none';
        document.getElementById('menuReportes').style.display = 'none';
        if (document.getElementById('menuReportePorClienteAdmin')) document.getElementById('menuReportePorClienteAdmin').style.display = 'none';

        // Mostrar opciones de cliente
        document.getElementById('menuPerfil').style.display = 'block';
        document.getElementById('menuReporteCliente').style.display = 'block';

        // Cambiar títulos
        document.getElementById('prestamosTitle').textContent = '💰 Mis Préstamos';
        document.getElementById('btnNuevoPrestamo').style.display = 'none';

        // Ocultar botones de acción en tarjetas
        ocultarBotonesAdminEnTarjetas();

    } else if (isAdmin) {
        // Mostrar todas las opciones para admin excepto cliente
        document.getElementById('menuClientes').style.display = 'block';
        document.getElementById('menuReportes').style.display = 'block';
        if (document.getElementById('menuReportePorClienteAdmin')) document.getElementById('menuReportePorClienteAdmin').style.display = 'block';
        document.getElementById('menuPerfil').style.display = 'none';
        document.getElementById('menuReporteCliente').style.display = 'none';

        // Cambiar títulos
        document.getElementById('prestamosTitle').textContent = '💰 Gestión de Préstamos';
        document.getElementById('btnNuevoPrestamo').style.display = 'block';
    }
}

function ocultarBotonesAdminEnTarjetas() {
    // Esta función se llama después de cargar los préstamos
    setTimeout(() => {
        const tarjetas = document.querySelectorAll('.prestamo-card');
        tarjetas.forEach(tarjeta => {
            // Ocultar botones de editar, eliminar y pagar para clientes
            const btnEditar = tarjeta.querySelector('.btn-editar');
            const btnEliminar = tarjeta.querySelector('.btn-eliminar');
            const btnPagar = tarjeta.querySelector('.action-btn.success');
            
            if (btnEditar) btnEditar.style.display = 'none';
            if (btnEliminar) btnEliminar.style.display = 'none';
            if (btnPagar) btnPagar.style.display = 'none';
        });
    }, 100);
}

// ============================================
// AUTENTICACIÓN
// ============================================

function showRegister() {
    const loginScreen = document.getElementById('loginScreen');
    const registerScreen = document.getElementById('registerScreen');
    
    if (loginScreen) loginScreen.classList.add('hidden');
    if (registerScreen) registerScreen.classList.remove('hidden');
}

function mostrarNotificacionRegistroIncompleto() {
    console.log('Verificando notificación - currentUser:', currentUser);
    console.log('registro_completo:', currentUser ? currentUser.registro_completo : 'no currentUser');
    
    // Verificar si ya existe una notificación
    if (document.querySelector('.notification-dashboard')) {
        console.log('Notificación ya existe, no se muestra');
        return;
    }
    
    // Crear notificación persistente en el dashboard
    const notification = document.createElement('div');
    notification.className = 'notification-dashboard';
    notification.id = 'notificacionRegistroIncompleto';
    notification.innerHTML = `
        <div class="notification-dashboard-content">
            <div class="notification-dashboard-icon">⚠️</div>
            <div class="notification-dashboard-text">
                <h4>Complete su registro</h4>
                <p>Para acceder a todas las funcionalidades, debe completar su perfil. Haga clic aquí para continuar.</p>
            </div>
            <button class="notification-dashboard-close" onclick="cerrarNotificacionDashboard()">×</button>
        </div>
    `;
    
    // Agregar evento click a toda la notificación
    notification.addEventListener('click', function(e) {
        if (!e.target.classList.contains('notification-dashboard-close')) {
            irACompletarRegistro();
        }
    });
    
    // Insertar al inicio del dashboard
    const dashboardScreen = document.getElementById('dashboardScreen');
    if (dashboardScreen) {
        dashboardScreen.insertBefore(notification, dashboardScreen.firstChild);
    }
}

function cerrarNotificacionDashboard() {
    const notification = document.getElementById('notificacionRegistroIncompleto');
    if (notification && notification.parentNode) {
        notification.parentNode.removeChild(notification);
    }
}

function cerrarNotificacion() {
    const notification = document.querySelector('.notification');
    if (notification) {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }
}

function irACompletarRegistro() {
    cerrarNotificacion();
    showCompleteRegistration();
}

function showCompleteRegistration() {
    // Ocultar todas las pantallas primero
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    
    // Mostrar pantalla de completar registro
    const completarScreen = document.getElementById('completarRegistroScreen');
    if (completarScreen) {
        completarScreen.classList.add('active');
    }
    
    // Actualizar título
    document.getElementById('headerTitle').textContent = 'COMPLETAR REGISTRO';
    
    // Cargar datos del usuario actual
    if (currentUser && currentUser.rol === 'cliente') {
        registroData = currentUser;
        actualizarResumenRegistro();
        
        // Configurar uploads
        setTimeout(() => {
            setupUpload('inputCedulaFrente', 'previewCedulaFrente');
            setupUpload('inputCedulaReverso', 'previewCedulaReverso');
            setupUpload('inputFotoUsuario', 'previewFotoUsuario');
            
            // Inicializar mapa
            initMapaRegistro();
        }, 100);
    }
    
    // Actualizar menú activo
    document.querySelectorAll('.menu-item').forEach(item => item.classList.remove('active'));
}

function initMapaRegistro() {
    if (mapaRegistro) {
        setTimeout(() => { mapaRegistro.invalidateSize(); }, 500);
        return; // Ya inicializado
    }
    
    // Default a Venezuela
    mapaRegistro = L.map('registroMap').setView([6.4238, -66.5897], 5);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(mapaRegistro);
    
    mapaRegistro.on('click', function(e) {
        if (marcadorRegistro) {
            mapaRegistro.removeLayer(marcadorRegistro);
        }
        marcadorRegistro = L.marker(e.latlng).addTo(mapaRegistro);
        document.getElementById('compLatitud').value = e.latlng.lat;
        document.getElementById('compLongitud').value = e.latlng.lng;
    });
    
    // Listen a cambio de país para centrar el mapa
    const paisSelect = document.getElementById('compPais');
    if (paisSelect) {
        paisSelect.addEventListener('change', function() {
            const pais = this.value;
            if (paisCoordinates[pais] && mapaRegistro) {
                mapaRegistro.setView(paisCoordinates[pais], 5);
            }
        });
    }
    
    // Fix leaflet grey tile issue on modals/hidden divs
    setTimeout(() => { mapaRegistro.invalidateSize(); }, 500);
}

function showLogin() {
    const loginScreen = document.getElementById('loginScreen');
    const registerScreen = document.getElementById('registerScreen');
    
    if (loginScreen) loginScreen.classList.remove('hidden');
    if (registerScreen) registerScreen.classList.add('hidden');
}

// Variables globales para el registro completo
let registroData = {};

function actualizarResumenRegistro() {
    document.getElementById('summaryNombre').textContent = `${registroData.nombre || ''} ${registroData.apellido || ''}`;
    document.getElementById('summaryCedula').textContent = registroData.cedula || '';
    document.getElementById('summaryTelefono').textContent = registroData.telefono || '';
    document.getElementById('summaryCorreo').textContent = registroData.correo || '';
    document.getElementById('summaryDireccion').textContent = registroData.direccion || '';
    document.getElementById('summaryReferencia').textContent = registroData.referencia || '';
}

// Funciones para manejar uploads
function setupUpload(inputId, previewId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    
    if (!input || !preview) {
        console.warn(`Elementos no encontrados: ${inputId} o ${previewId}`);
        return;
    }
    
    const uploadArea = input.parentElement;
    
    input.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    preview.src = e.target.result;
                    preview.style.display = 'block';
                    uploadArea.classList.add('upload-success');
                    uploadArea.querySelector('.upload-content').style.color = 'var(--accent-secondary)';
                    uploadArea.querySelector('.upload-icon').textContent = '✅';
                    uploadArea.querySelector('.upload-text').textContent = 'Imagen cargada correctamente';
                };
                reader.readAsDataURL(file);
            } else {
                alert('Por favor selecciona una imagen válida');
                input.value = '';
            }
        }
    });
    
    // Drag and drop
    uploadArea.addEventListener('dragover', function(e) {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', function(e) {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', function(e) {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type.startsWith('image/')) {
            input.files = files;
            const event = new Event('change', { bubbles: true });
            input.dispatchEvent(event);
        }
    });
}

// Función para manejar la selección de archivos desde el HTML
function handleFileSelect(input, previewId, uploadAreaId) {
    const file = input.files[0];
    if (file) {
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = function(e) {
                const preview = document.getElementById(previewId);
                const uploadArea = document.getElementById(uploadAreaId);
                
                preview.src = e.target.result;
                preview.style.display = 'block';
                uploadArea.classList.add('upload-success');
                
                const icon = uploadArea.querySelector('.upload-icon');
                const text = uploadArea.querySelector('.upload-text');
                const content = uploadArea.querySelector('.upload-content');
                
                if (icon) icon.textContent = '✅';
                if (text) text.textContent = 'Imagen cargada correctamente';
                if (content) content.style.color = 'var(--accent-secondary)';
            };
            reader.readAsDataURL(file);
        } else {
            alert('Por favor selecciona una imagen válida');
            input.value = '';
        }
    }
}

// Verificación de versión
console.log('=== VERSIÓN DEL CÓDIGO: 1.1 ===');
alert('Código versión 1.1 cargado correctamente');

// Inicializar uploads al cargar la página
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM cargado, verificando ruta:', window.location.pathname);
    
    // Solo inicializar si estamos en la página de login
    if (window.location.pathname === '/' || window.location.pathname.includes('index.html')) {
        console.log('Inicializando uploads para página de login');
        setupUpload('inputCedulaFrente', 'previewCedulaFrente');
        setupUpload('inputCedulaReverso', 'previewCedulaReverso');
        setupUpload('inputFotoUsuario', 'previewFotoUsuario');
    }
    
    // Si estamos en la app principal
    if (window.location.pathname === '/app' || window.location.pathname.includes('app.html')) {
        console.log('Cargando app principal');
        // Configurar upload del comprobante de entrega en nuevo préstamo
        setupUpload('inputComprobanteNuevo', 'previewComprobanteNuevo');
        
        // Verificar si currentUser está disponible
        if (typeof currentUser !== 'undefined') {
            console.log('currentUser disponible:', currentUser);
        } else {
            console.log('currentUser no disponible aún');
        }
    }
});

// Función para actualizar la confirmación en tiempo real
function actualizarConfirmacionRegistro() {
    const direccion = document.getElementById('compDireccion').value.trim();
    const referencia = document.getElementById('compReferencia').value.trim();
    const pais = document.getElementById('compPais').value;
    
    // Actualizar campos de confirmación
    const summaryDireccion = document.getElementById('summaryDireccion');
    const summaryReferencia = document.getElementById('summaryReferencia');
    
    if (summaryDireccion) {
        summaryDireccion.textContent = direccion || '-';
    }
    
    if (summaryReferencia) {
        summaryReferencia.textContent = referencia || '-';
    }
    
    // Actualizar país en confirmación si existe el campo
    const summaryPais = document.getElementById('summaryPais');
    if (summaryPais && pais) {
        const paisSelect = document.getElementById('compPais');
        const selectedOption = paisSelect.options[paisSelect.selectedIndex];
        summaryPais.textContent = selectedOption ? selectedOption.textContent : '-';
    }
}

async function confirmarRegistro() {
    console.log('=== INICIANDO confirmarRegistro ===');
    
    const direccion = document.getElementById('compDireccion').value.trim();
    const referencia = document.getElementById('compReferencia').value.trim();
    const pais = document.getElementById('compPais').value;
    const lat = document.getElementById('compLatitud').value;
    const lng = document.getElementById('compLongitud').value;
    
    console.log('Datos del formulario:', { direccion, referencia, pais, lat, lng });
    
    // Validar campos adicionales
    if (!direccion || !referencia || !pais) {
        alert('Por favor completa todos los campos obligatorios, incluyendo el país');
        return;
    }
    
    if (!lat || !lng) {
        alert('Por favor marca tu ubicación en el mapa haciendo clic en él');
        return;
    }
    
    // Validar que se hayan subido las imágenes
    const cedulaFrente = document.getElementById('inputCedulaFrente').files[0];
    const cedulaReverso = document.getElementById('inputCedulaReverso').files[0];
    const fotoUsuario = document.getElementById('inputFotoUsuario').files[0];
    
    console.log('Archivos seleccionados:', {
        cedulaFrente: cedulaFrente ? cedulaFrente.name : 'NO',
        cedulaReverso: cedulaReverso ? cedulaReverso.name : 'NO',
        fotoUsuario: fotoUsuario ? fotoUsuario.name : 'NO'
    });
    
    if (!cedulaFrente || !cedulaReverso || !fotoUsuario) {
        alert('Por favor sube todas las imágenes requeridas');
        return;
    }
    
    // Mostrar loading
    const btn = event.target;
    const originalText = btn.innerHTML;
    btn.innerHTML = '⏳ Subiendo imágenes...';
    btn.disabled = true;
    
    try {
        console.log('=== INICIANDO SUBIDA DE ARCHIVOS ===');
        
        // Subir archivos uno por uno
        const uploadPromises = [];
        
        // Subir cédula frente
        console.log('Subiendo cédula frente:', cedulaFrente.name);
        const formDataFrente = new FormData();
        formDataFrente.append('file', cedulaFrente);
        uploadPromises.push(fetch('/upload', {
            method: 'POST',
            body: formDataFrente
        }));
        
        // Subir cédula reverso
        console.log('Subiendo cédula reverso:', cedulaReverso.name);
        const formDataReverso = new FormData();
        formDataReverso.append('file', cedulaReverso);
        uploadPromises.push(fetch('/upload', {
            method: 'POST',
            body: formDataReverso
        }));
        
        // Subir foto personal
        console.log('Subiendo foto personal:', fotoUsuario.name);
        const formDataPersonal = new FormData();
        formDataPersonal.append('file', fotoUsuario);
        uploadPromises.push(fetch('/upload', {
            method: 'POST',
            body: formDataPersonal
        }));
        
        console.log('Enviando', uploadPromises.length, 'peticiones de upload...');
        
        // Esperar a que todas las imágenes se suban
        const uploadResults = await Promise.all(uploadPromises);
        
        console.log('Resultados de upload:', uploadResults.map(r => ({ status: r.status, ok: r.ok })));
        
        // Verificar que todas las subidas fueron exitosas
        const uploadErrors = uploadResults.filter(result => !result.ok);
        if (uploadErrors.length > 0) {
            console.error('Errores en upload:', uploadErrors);
            throw new Error('Error al subir algunas imágenes');
        }
        
        // Obtener nombres de archivos guardados
        const [resultFrente, resultReverso, resultPersonal] = await Promise.all(uploadResults.map(r => r.json()));
        
        console.log('Archivos subidos:', {
            cedula_frente: resultFrente.filename,
            cedula_reverso: resultReverso.filename,
            foto_persona: resultPersonal.filename
        });
        
        // Actualizar botón
        btn.innerHTML = '⏳ Guardando datos...';
        
        // Crear objeto con datos del registro y nombres de archivos
        let dondeViveData = referencia;
        if (lat && lng) {
            dondeViveData = JSON.stringify({
                texto: referencia,
                lat: lat,
                lng: lng
            });
        }
        
        const completarDatos = {
            id: registroData.id,
            nombre: registroData.nombre,
            apellido: registroData.apellido,
            cedula: registroData.cedula,
            telefono: registroData.telefono,
            correo: registroData.correo,
            direccion: direccion,
            donde_vive: dondeViveData,
            pais: pais,
            foto_cedula_frente: resultFrente.filename,
            foto_cedula_reverso: resultReverso.filename,
            foto_persona: resultPersonal.filename,
            registro_completo: true
        };
        
        console.log('Enviando datos de completar registro:', completarDatos);
        
        // Enviar datos del cliente
        const response = await fetch('/api/clientes/' + registroData.id, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(completarDatos)
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('✅ ¡Registro completado exitosamente!');
            currentUser = data.user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Redirigir a la app
            window.location.href = '/app';
        } else {
            alert('❌ ' + (data.error || 'Error al completar registro'));
        }
    } catch (error) {
        console.error('Error en confirmarRegistro:', error);
        console.error('Stack trace:', error.stack);
        alert('❌ Error: ' + error.message);
    } finally {
        // Restaurar botón
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// ============================================
// PERFIL
// ============================================

async function loadPerfil() {
    if (!currentUser || currentUser.rol !== 'cliente') return;
    
    // Asegurar que el menú esté configurado correctamente
    configurarInterfazPorRol();
    
    console.log('=== CARGANDO PERFIL DESDE SERVIDOR ===');
    console.log('currentUser actual:', currentUser);
    
    try {
        const response = await fetch(`/api/clientes/${currentUser.id}`);
        const data = await response.json();
        
        console.log('Respuesta del servidor:', data);
        
        if (data.success) {
            const cliente = data.data;
            console.log('Datos del cliente cargados:', cliente);
            
            // Actualizar vista normal
            document.getElementById('profileNombre').textContent = `${cliente.nombre} ${cliente.apellido}`;
            document.getElementById('profileRol').textContent = cliente.rol.charAt(0).toUpperCase() + cliente.rol.slice(1);
            document.getElementById('profileNombreCompleto').textContent = `${cliente.nombre} ${cliente.apellido}`;
            document.getElementById('profileCedula').textContent = cliente.cedula;
            document.getElementById('profileTelefono').textContent = cliente.telefono;
            document.getElementById('profileCorreo').textContent = cliente.correo;
            document.getElementById('profileDireccion').textContent = cliente.direccion || 'No especificada';
            document.getElementById('profileReferencia').textContent = cliente.donde_vive || 'No especificada';
            // Mostrar país con emoji
            const paisCode = cliente.pais || 've';
            const paisSelect = document.getElementById('editPais');
            if (paisSelect) {
                const option = paisSelect.querySelector(`option[value="${paisCode}"]`);
                document.getElementById('profilePais').textContent = option ? option.textContent : '🇻🇪 Venezuela';
            } else {
                document.getElementById('profilePais').textContent = getCountryFlag(paisCode) + ' ' + (paisCode === 've' ? 'Venezuela' : 'País');
            }
            document.getElementById('profileUsuario').textContent = cliente.cedula;
            document.getElementById('profileRolInfo').textContent = cliente.rol.charAt(0).toUpperCase() + cliente.rol.slice(1);
            document.getElementById('profileEstado').textContent = cliente.registro_completo ? '✅ Completo' : '⚠️ Incompleto';
            document.getElementById('profileFechaRegistro').textContent = formatDate(cliente.created_at);
            
            // Actualizar estado de documentación
            console.log('Estado de documentación:', {
                foto_persona: cliente.foto_persona,
                foto_cedula_frente: cliente.foto_cedula_frente,
                foto_cedula_reverso: cliente.foto_cedula_reverso
            });
            
            document.getElementById('docFotoStatus').textContent = cliente.foto_persona ? '✅ Subida' : '❌ No subida';
            document.getElementById('docCedulaFrenteStatus').textContent = cliente.foto_cedula_frente ? '✅ Subida' : '❌ No subida';
            document.getElementById('docCedulaReversoStatus').textContent = cliente.foto_cedula_reverso ? '✅ Subida' : '❌ No subida';
        }
    } catch (error) {
        console.error('Error cargando perfil:', error);
        alert('Error al cargar datos del perfil');
    }
}

function editarPerfil() {
    // Cambiar a vista de edición
    document.getElementById('vistaPerfilNormal').style.display = 'none';
    document.getElementById('vistaPerfilEdicion').style.display = 'block';
    
    // Cargar datos actuales en el formulario
    if (currentUser && currentUser.rol === 'cliente') {
        document.getElementById('editNombre').value = currentUser.nombre || '';
        document.getElementById('editApellido').value = currentUser.apellido || '';
        document.getElementById('editTelefono').value = currentUser.telefono || '';
        document.getElementById('editCorreo').value = currentUser.correo || '';
        document.getElementById('editDireccion').value = currentUser.direccion || '';
        document.getElementById('editReferencia').value = currentUser.donde_vive || '';
        document.getElementById('editPais').value = currentUser.pais || 've';
        
        // Cargar imágenes actuales
        cargarImagenesEdicion();
    }
}

// Función para cargar las imágenes actuales en la vista de edición
async function cargarImagenesEdicion() {
    try {
        const response = await fetch(`/api/clientes/${currentUser.id}`);
        const data = await response.json();
        
        if (data.success) {
            const cliente = data.data;
            
            // Cargar foto personal
            if (cliente.foto_persona) {
                const imgPersonal = document.getElementById('editFotoPersonalPreview');
                const textPersonal = document.getElementById('editFotoPersonalText');
                imgPersonal.src = `/uploads/${cliente.foto_persona}`;
                imgPersonal.style.display = 'block';
                textPersonal.style.display = 'none';
            }
            
            // Cargar cédula frente
            if (cliente.foto_cedula_frente) {
                const imgFrente = document.getElementById('editCedulaFrentePreview');
                const textFrente = document.getElementById('editCedulaFrenteText');
                imgFrente.src = `/uploads/${cliente.foto_cedula_frente}`;
                imgFrente.style.display = 'block';
                textFrente.style.display = 'none';
            }
            
            // Cargar cédula reverso
            if (cliente.foto_cedula_reverso) {
                const imgReverso = document.getElementById('editCedulaReversoPreview');
                const textReverso = document.getElementById('editCedulaReversoText');
                imgReverso.src = `/uploads/${cliente.foto_cedula_reverso}`;
                imgReverso.style.display = 'block';
                textReverso.style.display = 'none';
            }
        }
    } catch (error) {
        console.error('Error cargando imágenes para edición:', error);
    }
}

// Función para previsualizar imagen al editar
function previewEditImage(tipo) {
    const inputMap = {
        'foto_personal': 'editFotoPersonal',
        'cedula_frente': 'editCedulaFrente',
        'cedula_reverso': 'editCedulaReverso'
    };
    
    const previewMap = {
        'foto_personal': 'editFotoPersonalPreview',
        'cedula_frente': 'editCedulaFrentePreview',
        'cedula_reverso': 'editCedulaReversoPreview'
    };
    
    const textMap = {
        'foto_personal': 'editFotoPersonalText',
        'cedula_frente': 'editCedulaFrenteText',
        'cedula_reverso': 'editCedulaReversoText'
    };
    
    const input = document.getElementById(inputMap[tipo]);
    const preview = document.getElementById(previewMap[tipo]);
    const text = document.getElementById(textMap[tipo]);
    
    if (input.files && input.files[0]) {
        const file = input.files[0];
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = function(e) {
                preview.src = e.target.result;
                preview.style.display = 'block';
                text.style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    }
}

function cancelarEdicion() {
    // Volver a vista normal
    document.getElementById('vistaPerfilNormal').style.display = 'block';
    document.getElementById('vistaPerfilEdicion').style.display = 'none';
}

async function guardarCambiosPerfil() {
    if (!currentUser || currentUser.rol !== 'cliente') return;
    
    // Mostrar loading
    const btn = event.target;
    const originalText = btn.innerHTML;
    btn.innerHTML = '⏳ Guardando cambios...';
    btn.disabled = true;
    
    try {
        // Primero, subir las imágenes nuevas si hay
        const imagenesNuevas = await subirImagenesEdicion();
        
        const data = {
            nombre: document.getElementById('editNombre').value.trim(),
            apellido: document.getElementById('editApellido').value.trim(),
            telefono: document.getElementById('editTelefono').value.trim(),
            correo: document.getElementById('editCorreo').value.trim(),
            direccion: document.getElementById('editDireccion').value.trim(),
            donde_vive: document.getElementById('editReferencia').value.trim(),
            pais: document.getElementById('editPais').value,
            ...imagenesNuevas
        };
        
        // Validar campos obligatorios
        if (!data.nombre || !data.apellido || !data.telefono || !data.correo || !data.direccion || !data.donde_vive) {
            alert('Por favor completa todos los campos obligatorios');
            return;
        }
        
        // Validar formato de correo
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.correo)) {
            alert('Por favor ingresa un correo válido');
            return;
        }
        
        // Validar teléfono (formato venezolano)
        const telefonoRegex = /^[0-9]{11}$/;
        if (!telefonoRegex.test(data.telefono.replace(/\s/g, ''))) {
            alert('Por favor ingresa un teléfono válido (11 dígitos)');
            return;
        }
        
        console.log('Guardando cambios del perfil:', data);
        
        const response = await fetch(`/api/clientes/${currentUser.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('✅ Perfil actualizado exitosamente');
            
            // Actualizar datos locales
            currentUser.nombre = data.nombre;
            currentUser.apellido = data.apellido;
            currentUser.telefono = data.telefono;
            currentUser.correo = data.correo;
            currentUser.direccion = data.direccion;
            currentUser.donde_vive = data.donde_vive;
            currentUser.pais = data.pais;
            
            // Actualizar imágenes si se subieron nuevas
            if (imagenesNuevas.foto_persona) currentUser.foto_persona = imagenesNuevas.foto_persona;
            if (imagenesNuevas.foto_cedula_frente) currentUser.foto_cedula_frente = imagenesNuevas.foto_cedula_frente;
            if (imagenesNuevas.foto_cedula_reverso) currentUser.foto_cedula_reverso = imagenesNuevas.foto_cedula_reverso;
            
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Volver a vista normal y recargar datos desde el servidor
            cancelarEdicion();
            
            // Recargar datos del perfil desde el servidor para obtener los actualizados
            setTimeout(() => {
                loadPerfil();
            }, 500);
        } else {
            alert('❌ ' + (result.error || 'Error al actualizar perfil'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Error: ' + error.message);
    } finally {
        // Restaurar botón
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// Función para subir imágenes nuevas en la edición
async function subirImagenesEdicion() {
    const imagenes = {};
    
    // Verificar foto personal
    const fotoPersonalInput = document.getElementById('editFotoPersonal');
    console.log('DEBUG foto personal - input encontrado:', !!fotoPersonalInput);
    console.log('DEBUG foto personal - files:', fotoPersonalInput.files);
    console.log('DEBUG foto personal - files[0]:', fotoPersonalInput.files ? fotoPersonalInput.files[0] : 'no files');
    
    if (fotoPersonalInput.files && fotoPersonalInput.files[0]) {
        console.log('Subiendo nueva foto personal:', fotoPersonalInput.files[0].name);
        const formData = new FormData();
        formData.append('file', fotoPersonalInput.files[0]);
        
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        
        console.log('DEBUG foto personal - response status:', response.status);
        
        if (response.ok) {
            const result = await response.json();
            imagenes.foto_persona = result.filename;
            console.log('Foto personal subida exitosamente:', result.filename);
        } else {
            console.error('ERROR subiendo foto personal:', response.statusText);
        }
    } else {
        console.log('DEBUG: No hay foto personal nueva para subir');
    }
    
    // Verificar cédula frente
    const cedulaFrenteInput = document.getElementById('editCedulaFrente');
    if (cedulaFrenteInput.files && cedulaFrenteInput.files[0]) {
        console.log('Subiendo nueva cédula frente...');
        const formData = new FormData();
        formData.append('file', cedulaFrenteInput.files[0]);
        
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        
        if (response.ok) {
            const result = await response.json();
            imagenes.foto_cedula_frente = result.filename;
            console.log('Cédula frente subida:', result.filename);
        }
    }
    
    // Verificar cédula reverso
    const cedulaReversoInput = document.getElementById('editCedulaReverso');
    if (cedulaReversoInput.files && cedulaReversoInput.files[0]) {
        console.log('Subiendo nueva cédula reverso...');
        const formData = new FormData();
        formData.append('file', cedulaReversoInput.files[0]);
        
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        
        if (response.ok) {
            const result = await response.json();
            imagenes.foto_cedula_reverso = result.filename;
            console.log('Cédula reverso subida:', result.filename);
        }
    }
    
    return imagenes;
}

// ============================================
// MIS DATOS
// ============================================

async function loadMisDatos() {
    if (!currentUser) return;

    try {
        // Obtener datos actualizados del servidor
        const response = await fetch(`/api/clientes/${currentUser.id}`);
        const data = await response.json();

        if (data.success) {
            const cliente = data.data;

            // Actualizar vista normal
            document.getElementById('misDatosNombre').textContent = `${cliente.nombre} ${cliente.apellido}`;
            document.getElementById('misDatosPais').textContent = getCountryName(cliente.pais);
            document.getElementById('misDatosStatus').textContent = cliente.registro_completo ? '✅ Registro Completo' : '⚠️ Registro Incompleto';
            document.getElementById('misDatosStatus').className = cliente.registro_completo ? 'cliente-detalle-status status-completo' : 'cliente-detalle-status status-incompleto';

            document.getElementById('misDatosCedula').textContent = cliente.cedula;
            document.getElementById('misDatosNombreCompleto').textContent = `${cliente.nombre} ${cliente.apellido}`;
            document.getElementById('misDatosTelefono').textContent = cliente.telefono;
            document.getElementById('misDatosCorreo').textContent = cliente.correo;
            document.getElementById('misDatosPaisInfo').textContent = getCountryName(cliente.pais);

            document.getElementById('misDatosDireccion').textContent = cliente.direccion || 'No especificada';
            document.getElementById('misDatosReferencia').textContent = cliente.donde_vive || 'No especificada';

            // Actualizar documentación
            const tieneFoto = cliente.foto_persona && cliente.foto_persona.trim() !== '';
            const tieneCedulaFrente = cliente.foto_cedula_frente && cliente.foto_cedula_frente.trim() !== '';
            const tieneCedulaReverso = cliente.foto_cedula_reverso && cliente.foto_cedula_reverso.trim() !== '';

            document.getElementById('misDatosFotoStatus').textContent = tieneFoto ? '✅ Subida' : '❌ No subida';
            document.getElementById('misDatosFotoBtn').style.display = tieneFoto ? 'block' : 'none';

            document.getElementById('misDatosCedulaFrenteStatus').textContent = tieneCedulaFrente ? '✅ Subida' : '❌ No subida';
            document.getElementById('misDatosCedulaFrenteBtn').style.display = tieneCedulaFrente ? 'block' : 'none';

            document.getElementById('misDatosCedulaReversoStatus').textContent = tieneCedulaReverso ? '✅ Subida' : '❌ No subida';
            document.getElementById('misDatosCedulaReversoBtn').style.display = tieneCedulaReverso ? 'block' : 'none';

            // Actualizar información de cuenta
            document.getElementById('misDatosId').textContent = cliente.id;
            document.getElementById('misDatosFecha').textContent = formatDate(cliente.created_at);
            document.getElementById('misDatosEstadoRegistro').textContent = cliente.registro_completo ? '✅ Completo' : '⚠️ Incompleto';

            // Guardar datos para edición
            window.misDatosCliente = cliente;
        }
    } catch (error) {
        console.error('Error cargando mis datos:', error);
        alert('Error al cargar datos');
    }
}

function getCountryName(paisCode) {
    const paises = {
        've': '🇻🇪 Venezuela',
        'co': '🇨🇴 Colombia',
        'pe': '🇵🇪 Perú',
        'ec': '🇪🇨 Ecuador',
        'ar': '🇦🇷 Argentina',
        'cl': '🇨🇱 Chile',
        'mx': '🇲🇽 México',
        'us': '🇺🇸 Estados Unidos',
        'es': '🇪🇸 España',
        'do': '🇩🇴 República Dominicana',
        'pa': '🇵🇦 Panamá',
        'cr': '🇨🇷 Costa Rica',
        'gt': '🇬🇹 Guatemala',
        'hn': '🇭🇳 Honduras',
        'sv': '🇸🇻 El Salvador',
        'ni': '🇳🇮 Nicaragua',
        'bo': '🇧🇴 Bolivia',
        'py': '🇵🇾 Paraguay',
        'uy': '🇺🇾 Uruguay',
        'br': '🇧🇷 Brasil',
        'otro': '🌎 Otro país'
    };
    return paises[paisCode] || '🇻🇪 Venezuela';
}

function editarMisDatos() {
    if (!window.misDatosCliente) return;

    const cliente = window.misDatosCliente;

    // Cargar datos en el formulario
    document.getElementById('editMisDatosNombre').value = cliente.nombre || '';
    document.getElementById('editMisDatosApellido').value = cliente.apellido || '';
    document.getElementById('editMisDatosTelefono').value = cliente.telefono || '';
    document.getElementById('editMisDatosCorreo').value = cliente.correo || '';
    document.getElementById('editMisDatosDireccion').value = cliente.direccion || '';
    document.getElementById('editMisDatosReferencia').value = cliente.donde_vive || '';
    document.getElementById('editMisDatosPais').value = cliente.pais || 've';

    // Mostrar vista de edición
    document.getElementById('vistaMisDatosNormal').style.display = 'none';
    document.getElementById('vistaMisDatosEdicion').style.display = 'block';
}

function cancelarEdicionMisDatos() {
    // Volver a vista normal
    document.getElementById('vistaMisDatosNormal').style.display = 'block';
    document.getElementById('vistaMisDatosEdicion').style.display = 'none';
}

async function guardarMisDatos() {
    if (!currentUser || !window.misDatosCliente) return;

    const btn = event.target;
    const originalText = btn.innerHTML;
    btn.innerHTML = '⏳ Guardando...';
    btn.disabled = true;

    try {
        const data = {
            nombre: document.getElementById('editMisDatosNombre').value.trim(),
            apellido: document.getElementById('editMisDatosApellido').value.trim(),
            telefono: document.getElementById('editMisDatosTelefono').value.trim(),
            correo: document.getElementById('editMisDatosCorreo').value.trim(),
            direccion: document.getElementById('editMisDatosDireccion').value.trim(),
            donde_vive: document.getElementById('editMisDatosReferencia').value.trim(),
            pais: document.getElementById('editMisDatosPais').value
        };

        // Validar campos obligatorios
        if (!data.nombre || !data.apellido || !data.telefono || !data.correo) {
            alert('Por favor completa todos los campos obligatorios');
            return;
        }

        // Validar formato de correo
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.correo)) {
            alert('Por favor ingresa un correo válido');
            return;
        }

        const response = await fetch(`/api/clientes/${currentUser.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            alert('✅ Datos actualizados exitosamente');

            // Actualizar datos locales
            currentUser.nombre = data.nombre;
            currentUser.apellido = data.apellido;
            currentUser.telefono = data.telefono;
            currentUser.correo = data.correo;
            currentUser.direccion = data.direccion;
            currentUser.donde_vive = data.donde_vive;
            currentUser.pais = data.pais;

            localStorage.setItem('currentUser', JSON.stringify(currentUser));

            // Volver a vista normal y recargar
            cancelarEdicionMisDatos();
            loadMisDatos();
        } else {
            alert('❌ ' + (result.error || 'Error al actualizar datos'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Error: ' + error.message);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

function verFotoMisDatos(tipo) {
    if (!window.misDatosCliente) return;

    const cliente = window.misDatosCliente;
    let filename = '';

    switch(tipo) {
        case 'persona':
            filename = cliente.foto_persona;
            break;
        case 'cedula_frente':
            filename = cliente.foto_cedula_frente;
            break;
        case 'cedula_reverso':
            filename = cliente.foto_cedula_reverso;
            break;
    }

    if (filename) {
        window.open(`/uploads/${filename}`, '_blank');
    }
}

async function handleLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    
    if (!username || !password) {
        alert('Por favor ingresa usuario y contraseña');
        return;
    }
    
    const btnText = document.getElementById('loginBtnText');
    btnText.textContent = 'Cargando...';
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            
            // Redirigir a la app (showApp manejará si necesita completar registro)
            window.location.href = '/app';
        } else {
            alert(data.error || 'Credenciales incorrectas');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión al servidor');
    } finally {
        btnText.textContent = 'Iniciar Sesión';
    }
}

async function handleRegister() {
    const nombre = document.getElementById('regNombre').value.trim();
    const apellido = document.getElementById('regApellido').value.trim();
    const cedula = document.getElementById('regCedula').value.trim();
    const telefono = document.getElementById('regTelefono').value.trim();
    const correo = document.getElementById('regCorreo').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    
    // Validar campos
    if (!nombre || !apellido || !cedula || !telefono || !correo || !password) {
        alert('Por favor completa todos los campos obligatorios');
        return;
    }
    
    if (password !== confirmPassword) {
        alert('Las contraseñas no coinciden');
        return;
    }
    
    try {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                nombre,
                apellido,
                cedula,
                telefono,
                correo,
                password,
                registro_completo: false
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('✅ Cuenta creada exitosamente. Ahora puedes iniciar sesión.');
            showLogin();
        } else {
            alert(data.error || 'Error al registrar');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión al servidor');
    }
}

function handleLogout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    window.location.href = '/';
}

// ============================================
// DASHBOARD
// ============================================

async function loadDashboard() {
    try {
        // Si es cliente, cargar estadísticas personales
        if (currentUser && currentUser.rol === 'cliente') {
            await loadDashboardCliente();
            return;
        }
        
        // Admin: Cargar estadísticas globales
        const statsResponse = await fetch('/api/dashboard/stats');
        const stats = await statsResponse.json();
        
        if (stats.success) {
            document.getElementById('statClientes').textContent = stats.data.total_clientes;
            document.getElementById('statPrestamos').textContent = stats.data.prestamos_activos;
            document.getElementById('statCompletados').textContent = stats.data.prestamos_completados;
            document.getElementById('statMonto').textContent = formatMoney(stats.data.total_monto_prestado);
            if (window.renderDashboardCharts) window.renderDashboardCharts(stats.data);
        }
        
        // Cargar préstamos recientes
        const prestamosResponse = await fetch('/api/prestamos');
        const prestamosData = await prestamosResponse.json();
        
        if (prestamosData.success) {
            const recent = prestamosData.data.slice(0, 5);
            renderRecentPrestamos(recent);
        }
    } catch (error) {
        console.error('Error cargando dashboard:', error);
    }
    
    // Cargar alertas
    await renderAlertasDashboard();
}

async function loadDashboardCliente() {
    try {
        // Obtener préstamos del cliente
        const response = await fetch(`/api/prestamos/cliente/${currentUser.id}`);
        const data = await response.json();
        
        if (data.success) {
            const prestamosCliente = data.data;
            
            // Calcular estadísticas personales
            const prestamosActivos = prestamosCliente.filter(p => p.estado === 'activo').length;
            const prestamosCompletados = prestamosCliente.filter(p => p.estado === 'completado').length;
            const totalPrestado = prestamosCliente.reduce((sum, p) => sum + p.monto_total, 0);
            
            // Actualizar dashboard con estadísticas personales
            document.getElementById('statClientes').textContent = prestamosCliente.length;
            document.getElementById('statClientes').parentElement.querySelector('.stat-label').textContent = 'Mis Préstamos';
            document.getElementById('statPrestamos').textContent = prestamosActivos;
            document.getElementById('statPrestamos').parentElement.querySelector('.stat-label').textContent = 'Activos';
            document.getElementById('statCompletados').textContent = prestamosCompletados;
            document.getElementById('statCompletados').parentElement.querySelector('.stat-label').textContent = 'Completados';
            document.getElementById('statMonto').textContent = formatMoney(totalPrestado);
            document.getElementById('statMonto').parentElement.querySelector('.stat-label').textContent = 'Mi Total Prestado';
            if (window.renderDashboardCharts) window.renderDashboardCharts({ prestamos_completados: prestamosCompletados, prestamos_activos: prestamosActivos, total_monto_prestado: totalPrestado });
            
            // Cargar alertas
            await renderAlertasDashboard();
            
            // Mostrar préstamos del cliente
            renderRecentPrestamos(prestamosCliente.slice(0, 5));
        }
    } catch (error) {
        console.error('Error cargando dashboard del cliente:', error);
    }
}

function renderRecentPrestamos(prestamos) {
    const container = document.getElementById('recentPrestamos');
    
    if (prestamos.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">No hay préstamos recientes</p>';
        return;
    }
    
    container.innerHTML = prestamos.map(p => `
        <div class="card" onclick="showPrestamoDetail('${p.id}')">
            <div class="card-header">
                <div>
                    <div class="card-title">${p.cliente_nombre || 'Cliente'}</div>
                    <div class="card-subtitle">${formatDate(p.fecha_inicio)}</div>
                </div>
                <span class="card-status ${p.estado}">${p.estado}</span>
            </div>
            <div class="card-body">
                <div class="card-info">
                    <span class="card-info-label">Monto:</span>
                    <span class="card-info-value">${formatMoney(p.monto_total)}</span>
                </div>
                <div class="card-info">
                    <span class="card-info-label">Saldo:</span>
                    <span class="card-info-value">${formatMoney(p.saldo_pendiente)}</span>
                </div>
            </div>
        </div>
    `).join('');
}

// ============================================
// CLIENTES
// ============================================

async function loadClientes() {
    try {
        const response = await fetch('/api/clientes');
        const data = await response.json();
        
        if (data.success) {
            clientes = data.data;
            renderClientes(clientes);
        }
    } catch (error) {
        console.error('Error cargando clientes:', error);
    }
}

function renderClientes(lista) {
    const container = document.getElementById('clientesList');
    
    if (lista.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">No hay clientes registrados</p>';
        return;
    }
    
    const isAdmin = currentUser && currentUser.rol === 'admin';
    
    container.innerHTML = lista.map(c => {
        const paisFlag = getCountryFlag(c.pais || 've');
        const tieneFoto = c.foto_persona ? '✅' : '❌';
        const tieneCedula = c.foto_cedula_frente && c.foto_cedula_reverso ? '✅' : '❌';
        const registroCompleto = c.registro_completo ? '✅ Completo' : '⚠️ Incompleto';
        
        return `
        <div class="cliente-card" data-pais="${c.pais || 've'}">
            <div class="cliente-flag-bg">${paisFlag}</div>
            <div class="cliente-card-content" onclick="verDetalleCliente('${c.id}')">
                <div class="cliente-card-header">
                    <div class="cliente-avatar">
                        <span class="avatar-icon">👤</span>
                    </div>
                    <div class="cliente-info-principal">
                        <h3 class="cliente-nombre">${c.nombre} ${c.apellido}</h3>
                        <p class="cliente-cedula">🆔 ${c.cedula}</p>
                        <span class="cliente-status">${registroCompleto}</span>
                    </div>
                    <div class="cliente-pais-flag">${paisFlag}</div>
                </div>
                <div class="cliente-card-body">
                    <div class="cliente-datos-grid">
                        <div class="cliente-dato">
                            <span class="dato-icon">📱</span>
                            <span class="dato-valor">${c.telefono}</span>
                        </div>
                        <div class="cliente-dato">
                            <span class="dato-icon">✉️</span>
                            <span class="dato-valor">${c.correo}</span>
                        </div>
                    </div>
                    <div class="cliente-docs-preview">
                        <span class="doc-item" title="Foto personal">📷 ${tieneFoto}</span>
                        <span class="doc-item" title="Cédula">🪪 ${tieneCedula}</span>
                    </div>
                </div>
            </div>
            ${isAdmin ? `
            <div class="cliente-card-actions">
                <button class="btn btn-small btn-danger" onclick="event.stopPropagation(); eliminarCliente('${c.id}', '${c.nombre} ${c.apellido}')" title="Eliminar cliente">
                    🗑️ Eliminar
                </button>
            </div>
            ` : ''}
        </div>
    `}).join('');
}

function searchClientes() {
    const search = document.getElementById('searchClientes').value.toLowerCase();
    const filtered = clientes.filter(c => 
        c.nombre.toLowerCase().includes(search) ||
        c.apellido.toLowerCase().includes(search) ||
        c.cedula.includes(search)
    );
    renderClientes(filtered);
}

// Función para eliminar un cliente (solo administradores)
async function eliminarCliente(clienteId, clienteNombre) {
    // Verificar que sea administrador
    if (!currentUser || currentUser.rol !== 'admin') {
        alert('No tienes permisos para eliminar clientes');
        return;
    }
    
    // Confirmación con detalles del cliente
    const confirmacion = confirm(
        `¿Estás seguro que deseas eliminar al cliente?\n\n` +
        `Nombre: ${clienteNombre}\n` +
        `ID: ${clienteId}\n\n` +
        `⚠️ Esta acción eliminará también todos los préstamos y pagos asociados a este cliente. ` +
        `Esta acción no se puede deshacer.`
    );
    
    if (!confirmacion) {
        return;
    }
    
    try {
        const response = await fetch(`/api/clientes/${clienteId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`Cliente ${clienteNombre} eliminado correctamente`);
            // Recargar la lista de clientes
            await loadClientes();
        } else {
            alert(`Error al eliminar cliente: ${data.error || 'Error desconocido'}`);
        }
    } catch (error) {
        console.error('Error eliminando cliente:', error);
        alert('Error de conexión al eliminar cliente. Por favor intenta nuevamente.');
    }
}

// Función para ver detalle de un cliente - Navega a pantalla nueva
async function verDetalleCliente(clienteId) {
    try {
        const response = await fetch(`/api/clientes/${clienteId}`);
        const data = await response.json();
        
        if (data.success) {
            const cliente = data.data;
            clienteDetalleActual = cliente; // Guardar para uso posterior
            
            // Renderizar contenido en la pantalla de detalle
            renderClienteDetallePantalla(cliente);
            
            // Mostrar la pantalla de detalle
            showScreen('clienteDetalle');
        }
    } catch (error) {
        console.error('Error cargando detalle del cliente:', error);
        alert('Error al cargar los datos del cliente');
    }
}

// Función para renderizar el detalle del cliente en su pantalla
function renderClienteDetallePantalla(cliente) {
    const paisFlag = getCountryFlag(cliente.pais || 've');
    
    document.getElementById('clienteDetalleNombre').textContent = `${cliente.nombre} ${cliente.apellido}`;
    document.getElementById('clienteDetalleCedula').textContent = cliente.cedula;
    document.getElementById('clienteDetalleTelefono').textContent = cliente.telefono;
    document.getElementById('clienteDetalleCorreo').textContent = cliente.correo;
    document.getElementById('clienteDetallePaisInfo').textContent = `${paisFlag} ${getCountryName(cliente.pais || 've')}`;
    
    // Ubicación
    document.getElementById('clienteDetalleDireccion').textContent = cliente.direccion || 'No especificada';
    
    // Manejar donde_vive JSON si existe (mapas/gps)
    let referenciaTexto = cliente.donde_vive || '-';
    let lat = null, lng = null;
    try {
        if (cliente.donde_vive && cliente.donde_vive.startsWith('{')) {
            const data = JSON.parse(cliente.donde_vive);
            referenciaTexto = data.texto || '-';
            lat = data.lat;
            lng = data.lng;
        }
    } catch(e) {}
    
    document.getElementById('clienteDetalleReferencia').textContent = referenciaTexto;
    
    const btnContainer = document.getElementById('btnGpsContainer');
    if (lat && lng && btnContainer) {
        btnContainer.style.display = 'block';
        document.getElementById('btnAbrirGps').onclick = () => {
            window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
        };
    } else if (btnContainer) {
        btnContainer.style.display = 'none';
    }
    
    // Documentación - Foto personal
    const fotoCard = document.getElementById('clienteDetalleFoto');
    fotoCard.className = `doc-card ${cliente.foto_persona ? 'tiene' : 'no-tiene'}`;
    document.getElementById('clienteDetalleFotoStatus').textContent = cliente.foto_persona ? '✅ Subida' : '❌ No subida';
    const fotoBtn = document.getElementById('clienteDetalleFotoBtn');
    if (cliente.foto_persona) {
        fotoBtn.style.display = 'block';
        fotoBtn.onclick = () => verFotoCliente(cliente.foto_persona, 'Foto Personal');
    } else {
        fotoBtn.style.display = 'none';
    }
    
    // Documentación - Cédula frente
    const cedulaFrenteCard = document.getElementById('clienteDetalleCedulaFrente');
    cedulaFrenteCard.className = `doc-card ${cliente.foto_cedula_frente ? 'tiene' : 'no-tiene'}`;
    document.getElementById('clienteDetalleCedulaFrenteStatus').textContent = cliente.foto_cedula_frente ? '✅ Subida' : '❌ No subida';
    const cedulaFrenteBtn = document.getElementById('clienteDetalleCedulaFrenteBtn');
    if (cliente.foto_cedula_frente) {
        cedulaFrenteBtn.style.display = 'block';
        cedulaFrenteBtn.onclick = () => verFotoCliente(cliente.foto_cedula_frente, 'Cédula Frente');
    } else {
        cedulaFrenteBtn.style.display = 'none';
    }
    
    // Documentación - Cédula reverso
    const cedulaReversoCard = document.getElementById('clienteDetalleCedulaReverso');
    cedulaReversoCard.className = `doc-card ${cliente.foto_cedula_reverso ? 'tiene' : 'no-tiene'}`;
    document.getElementById('clienteDetalleCedulaReversoStatus').textContent = cliente.foto_cedula_reverso ? '✅ Subida' : '❌ No subida';
    const cedulaReversoBtn = document.getElementById('clienteDetalleCedulaReversoBtn');
    if (cliente.foto_cedula_reverso) {
        cedulaReversoBtn.style.display = 'block';
        cedulaReversoBtn.onclick = () => verFotoCliente(cliente.foto_cedula_reverso, 'Cédula Reverso');
    } else {
        cedulaReversoBtn.style.display = 'none';
    }
    
    // Información de cuenta
    document.getElementById('clienteDetalleId').textContent = cliente.id;
    document.getElementById('clienteDetalleFecha').textContent = formatDate(cliente.created_at);
}

// Variable global para guardar el cliente actual en detalle
let clienteDetalleActual = null;

// Función auxiliar para obtener nombre del país
function getCountryName(paisCode) {
    const countryNames = {
        've': 'Venezuela', 'co': 'Colombia', 'pe': 'Perú', 'ec': 'Ecuador', 'ar': 'Argentina',
        'cl': 'Chile', 'mx': 'México', 'us': 'Estados Unidos', 'es': 'España', 'do': 'República Dominicana',
        'pa': 'Panamá', 'cr': 'Costa Rica', 'gt': 'Guatemala', 'hn': 'Honduras', 'sv': 'El Salvador',
        'ni': 'Nicaragua', 'bo': 'Bolivia', 'py': 'Paraguay', 'uy': 'Uruguay', 'br': 'Brasil',
        'otro': 'Otro país'
    };
    return countryNames[paisCode] || 'País no especificado';
}

// Función para ver foto de cliente desde el admin
function verFotoCliente(filename, titulo) {
    const modal = document.getElementById('fotoModal');
    const image = document.getElementById('fotoModalImage');
    const message = document.getElementById('fotoModalMessage');
    const title = document.getElementById('fotoModalTitle');
    
    title.textContent = titulo;
    
    if (filename) {
        const imageUrl = `/uploads/${filename}`;
        
        image.onload = function() {
            image.style.display = 'block';
            message.style.display = 'none';
        };
        
        image.onerror = function() {
            message.textContent = 'No se pudo cargar la imagen';
            message.style.display = 'block';
            image.style.display = 'none';
        };
        
        image.src = imageUrl;
    } else {
        message.textContent = 'No hay imagen disponible';
        message.style.display = 'block';
        image.style.display = 'none';
    }
    
    modal.classList.add('active');
}



// ============================================
// PRÉSTAMOS
// ============================================

async function loadPrestamos() {
    try {
        let endpoint = '/api/prestamos';
        
        // Si es cliente, obtener solo sus préstamos
        if (currentUser && currentUser.rol === 'cliente') {
            endpoint = `/api/prestamos/cliente/${currentUser.id}`;
        }
        
        const response = await fetch(endpoint);
        const data = await response.json();
        
        if (data.success) {
            prestamos = data.data;
            
            // Si es cliente, mostrar solo préstamos activos
            if (currentUser && currentUser.rol === 'cliente') {
                const activos = prestamos.filter(p => p.estado === 'activo');
                renderPrestamos(activos);
            } else {
                renderPrestamos(prestamos);
            }
            
            // Ocultar botones de admin si es cliente
            if (currentUser && currentUser.rol === 'cliente') {
                ocultarBotonesAdminEnTarjetas();
            }
        }
    } catch (error) {
        console.error('Error cargando préstamos:', error);
    }
}

// Variable para guardar el filtro actual
let filtroPrestamosActual = 'todos';

function filterPrestamos(filtro) {
    filtroPrestamosActual = filtro;
    
    // Actualizar tabs visuales
    document.querySelectorAll('.filter-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Filtrar préstamos
    let filtrados = prestamos;
    
    if (filtro === 'activos') {
        filtrados = prestamos.filter(p => p.estado === 'activo');
    } else if (filtro === 'completados') {
        filtrados = prestamos.filter(p => p.estado === 'completado');
    }
    
    renderPrestamos(filtrados);
}

// Mapeo de códigos de país a emojis de bandera
const countryFlags = {
    've': '🇻🇪', 'co': '🇨🇴', 'pe': '🇵🇪', 'ec': '🇪🇨', 'ar': '🇦🇷',
    'cl': '🇨🇱', 'mx': '🇲🇽', 'us': '🇺🇸', 'es': '🇪🇸', 'do': '🇩🇴',
    'pa': '🇵🇦', 'cr': '🇨🇷', 'gt': '🇬🇹', 'hn': '🇭🇳', 'sv': '🇸🇻',
    'ni': '🇳🇮', 'bo': '🇧🇴', 'py': '🇵🇾', 'uy': '🇺🇾', 'br': '🇧🇷',
    'otro': '🌎'
};

// Función para obtener la bandera del país
function getCountryFlag(paisCode) {
    return countryFlags[paisCode] || '🌎';
}

function renderPrestamos(lista) {
    const container = document.getElementById('prestamosList');
    
    if (lista.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">No hay préstamos registrados</p>';
        return;
    }
    
    container.innerHTML = lista.map(p => {
        const progreso = calcularProgreso(p);
        const estadoClass = p.estado === 'activo' ? 'active' : p.estado === 'completado' ? 'completed' : 'overdue';
        const estadoIcon = p.estado === 'activo' ? '🟢' : p.estado === 'completado' ? '✅' : '⚠️';
        const paisFlag = getCountryFlag(p.cliente_pais);
        
        return `
        <div class="prestamo-card ${estadoClass}" data-pais="${p.cliente_pais || 'otro'}">
            <div class="card-flag-bg">${paisFlag}</div>
            <!-- Header con información principal -->
            <div class="prestamo-header">
                <div class="prestamo-cliente">
                    <div class="cliente-avatar">
                        <span class="avatar-icon">👤</span>
                    </div>
                    <div class="cliente-info">
                        <h3 class="cliente-nombre">${p.cliente_nombre || 'Cliente'}</h3>
                        <p class="prestamo-fecha">📅 ${formatDate(p.fecha_inicio)}</p>
                    </div>
                </div>
                <div class="prestamo-status">
                    <span class="status-badge ${estadoClass}">
                        ${estadoIcon} ${p.estado.toUpperCase()}
                    </span>
                </div>
            </div>
            
            <!-- Montos y estadísticas -->
            <div class="prestamo-montos">
                <div class="monto-grid">
                    <div class="monto-item">
                        <span class="monto-label">Monto Total</span>
                        <span class="monto-valor principal">${formatMoney(p.monto_total)}</span>
                    </div>
                    <div class="monto-item">
                        <span class="monto-label">Saldo Pendiente</span>
                        <span class="monto-valor ${p.saldo_pendiente > 0 ? 'pendiente' : 'pagado'}">${formatMoney(p.saldo_pendiente)}</span>
                    </div>
                    <div class="monto-item">
                        <span class="monto-label">Total Pagado</span>
                        <span class="monto-valor pagado">${formatMoney(p.total_pagado)}</span>
                    </div>
                </div>
            </div>
            
            <!-- Barra de progreso mejorada -->
            <div class="prestamo-progreso">
                <div class="progreso-header">
                    <span class="progreso-label">Progreso del Préstamo</span>
                    <span class="progreso-porcentaje">${progreso.toFixed(1)}%</span>
                </div>
                <div class="progress-container">
                    <div class="progress-bar">
                        <div class="progress-fill ${estadoClass}" style="width: ${progreso}%"></div>
                        <div class="progress-glow" style="width: ${progreso}%"></div>
                    </div>
                </div>
                <div class="progreso-info">
                    <span class="progreso-texto">${progreso >= 100 ? '✅ Completado' : '⏳ En progreso'}</span>
                </div>
            </div>
            
            <!-- Información adicional -->
            <div class="prestamo-detalles">
                <div class="detalle-item">
                    <span class="detalle-icon">💰</span>
                    <span class="detalle-texto">Cuota: ${formatMoney(p.monto_cuota || 0)}</span>
                </div>
                <div class="detalle-item">
                    <span class="detalle-icon">📊</span>
                    <span class="detalle-texto">Tasa: ${p.tasa}%</span>
                </div>
                <div class="detalle-item">
                    <span class="detalle-icon">📅</span>
                    <span class="detalle-texto">Día pago: ${p.dia_pago || 1}</span>
                </div>
            </div>
            
            <!-- Botones de acción -->
            <div class="prestamo-actions">
                <button class="action-btn primary" onclick="showPrestamoDetail('${p.id}')" data-tooltip="Ver detalles completos">
                    <span class="btn-icon">📋</span>
                    <span class="btn-text">Ver</span>
                </button>
                ${currentUser && currentUser.rol === 'admin' ? `
                <button class="action-btn secondary btn-editar" onclick="editPrestamo('${p.id}')" data-tooltip="Editar préstamo">
                    <span class="btn-icon">✏️</span>
                    <span class="btn-text">Editar</span>
                </button>
                <button class="action-btn success" onclick="showPagoForPrestamo('${p.id}')" data-tooltip="Registrar pago">
                    <span class="btn-icon">💳</span>
                    <span class="btn-text">Pagar</span>
                </button>
                <button class="action-btn danger btn-eliminar" onclick="deletePrestamo('${p.id}')" data-tooltip="Eliminar préstamo">
                    <span class="btn-icon">🗑️</span>
                    <span class="btn-text">Eliminar</span>
                </button>
                ` : ''}
            </div>
        </div>
    `}).join('');
}

function filterPrestamos(filtro) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    let filtered = prestamos;
    if (filtro === 'activos') {
        filtered = prestamos.filter(p => p.estado === 'activo');
    } else if (filtro === 'completados') {
        filtered = prestamos.filter(p => p.estado === 'completado');
    }
    
    renderPrestamos(filtered);
}

async function loadNuevoPrestamo() {
    // Cargar clientes para el select
    const response = await fetch('/api/clientes');
    const data = await response.json();
    
    const select = document.getElementById('nuevoPrestamoCliente');
    select.innerHTML = '<option value="">Seleccionar cliente...</option>';
    
    if (data.success) {
        data.data.forEach(c => {
            select.innerHTML += `<option value="${c.id}">${c.nombre} ${c.apellido} (${c.cedula})</option>`;
        });
    }
    
    // Establecer fecha de inicio por defecto (hoy)
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('nuevoPrestamoFechaInicio').value = today;
    
    // Limpiar formulario completo
    limpiarFormularioPrestamo();
    
    // Actualizar resumen
    actualizarResumen();
}

function toggleMetodoEntregaNuevo() {
    const metodo = document.getElementById('nuevoPrestamoMetodoEntrega').value;
    const label = document.getElementById('labelComprobanteNuevo');
    const text = document.getElementById('contentComprobanteNuevo').querySelector('.upload-text');
    const icon = document.getElementById('contentComprobanteNuevo').querySelector('.upload-icon');
    
    const preview = document.getElementById('previewComprobanteNuevo');
    const hasImage = preview && preview.style.display === 'block';

    if (metodo === 'efectivo') {
        if (label) label.textContent = 'Foto del recibo firmado o dinero entregado *';
        if (!hasImage && text) text.textContent = 'Haz clic para subir foto del comprobante';
        if (!hasImage && icon) icon.textContent = '📷';
    } else {
        if (label) label.textContent = 'Captura (screenshot) de la transferencia bancaria *';
        if (!hasImage && text) text.textContent = 'Haz clic para subir capture de la transferencia';
        if (!hasImage && icon) icon.textContent = '📲';
    }
}

function limpiarFormularioPrestamo() {
    document.getElementById('nuevoPrestamoMonto').value = '';
    document.getElementById('nuevoPrestamoTasa').value = '10';
    document.getElementById('nuevoPrestamoInteres').value = '';
    if (document.getElementById('nuevoPrestamoInteres').dataset) {
        document.getElementById('nuevoPrestamoInteres').dataset.value = '0';
    }
    document.getElementById('nuevoPrestamoTotal').value = '';
    if (document.getElementById('nuevoPrestamoTotal').dataset) {
        document.getElementById('nuevoPrestamoTotal').dataset.value = '0';
    }
    document.getElementById('nuevoPrestamoTipoPago').value = 'cuota';
    document.getElementById('nuevoPrestamoCuotas').value = '12';
    document.getElementById('nuevoPrestamoMontoCuota').value = '';
    if (document.getElementById('nuevoPrestamoMontoCuota').dataset) {
        document.getElementById('nuevoPrestamoMontoCuota').dataset.value = '0';
    }
    document.getElementById('nuevoPrestamoDiaPago').value = '1';
    document.getElementById('nuevoPrestamoProposito').value = '';
    document.getElementById('nuevoPrestamoDescripcion').value = '';
    document.getElementById('nuevoPrestamoGarantia').value = '';
    
    document.getElementById('nuevoPrestamoMetodoEntrega').value = 'efectivo';
    const preview = document.getElementById('previewComprobanteNuevo');
    if (preview) {
        preview.src = '';
        preview.style.display = 'none';
    }
    const uploadArea = document.getElementById('areaComprobanteNuevo');
    if (uploadArea) {
        uploadArea.classList.remove('upload-success');
        const icon = uploadArea.querySelector('.upload-icon');
        const text = uploadArea.querySelector('.upload-text');
        const content = uploadArea.querySelector('.upload-content');
        if (icon) icon.textContent = '📷';
        if (text) text.textContent = 'Haz clic para subir foto del comprobante';
        if (content) content.style.color = '';
    }
    document.getElementById('inputComprobanteNuevo').value = '';
    
    // Ocultar info de cliente
    document.getElementById('clienteInfoBox').classList.add('hidden');
}

async function cargarInfoCliente() {
    const clienteId = document.getElementById('nuevoPrestamoCliente').value;
    const infoBox = document.getElementById('clienteInfoBox');
    const infoContent = document.getElementById('clienteInfoContent');
    
    if (!clienteId) {
        infoBox.classList.add('hidden');
        return;
    }
    
    try {
        const response = await fetch('/api/clientes');
        const data = await response.json();
        
        if (data.success) {
            const cliente = data.data.find(c => c.id === clienteId);
            if (cliente) {
                infoContent.innerHTML = `
                    <div class="client-info-grid">
                        <div class="client-info-item">
                            <span class="client-label">Nombre:</span>
                            <span class="client-value">${cliente.nombre} ${cliente.apellido}</span>
                        </div>
                        <div class="client-info-item">
                            <span class="client-label">Cédula:</span>
                            <span class="client-value">${cliente.cedula}</span>
                        </div>
                        <div class="client-info-item">
                            <span class="client-label">Teléfono:</span>
                            <span class="client-value">${cliente.telefono}</span>
                        </div>
                        <div class="client-info-item">
                            <span class="client-label">Correo:</span>
                            <span class="client-value">${cliente.correo}</span>
                        </div>
                        ${cliente.direccion ? `
                        <div class="client-info-item">
                            <span class="client-label">Dirección:</span>
                            <span class="client-value">${cliente.direccion}</span>
                        </div>
                        ` : ''}
                    </div>
                `;
                infoBox.classList.remove('hidden');
            }
        }
    } catch (error) {
        console.error('Error cargando info cliente:', error);
    }
}

function roundDecimals(val, dec = 2) {
    return parseFloat(parseFloat(val).toFixed(dec));
}

function calcularTotalNuevo() {
    const monto = parseFloat(document.getElementById('nuevoPrestamoMonto').value) || 0;
    const tasa = parseFloat(document.getElementById('nuevoPrestamoTasa').value) || 0;
    const interes = roundDecimals(monto * (tasa / 100), 2);
    const total = roundDecimals(monto + interes, 2);
    
    document.getElementById('nuevoPrestamoInteres').value = formatMoney(interes);
    document.getElementById('nuevoPrestamoInteres').dataset.value = interes;
    
    document.getElementById('nuevoPrestamoTotal').value = formatMoney(total);
    document.getElementById('nuevoPrestamoTotal').dataset.value = total;
    
    calcularCuotaNuevo();
}

function calcularCuotaNuevo() {
    const total = parseFloat(document.getElementById('nuevoPrestamoTotal').dataset.value) || 0;
    const cuotas = parseInt(document.getElementById('nuevoPrestamoCuotas').value) || 1;
    const cuota = roundDecimals(total / cuotas, 2);
    
    document.getElementById('nuevoPrestamoMontoCuota').value = formatMoney(cuota);
    document.getElementById('nuevoPrestamoMontoCuota').dataset.value = cuota;
    
    actualizarResumen();
}

function toggleCuotasNuevo() {
    const tipo = document.getElementById('nuevoPrestamoTipoPago').value;
    const cuotasRow = document.getElementById('cuotasRowNuevo');
    
    if (tipo === 'unico') {
        cuotasRow.style.display = 'none';
        document.getElementById('nuevoPrestamoCuotas').value = '1';
    } else {
        cuotasRow.style.display = 'flex';
        if (tipo === 'semanal') {
            document.getElementById('nuevoPrestamoCuotas').value = '52';
        } else if (tipo === 'quincenal') {
            document.getElementById('nuevoPrestamoCuotas').value = '24';
        } else {
            document.getElementById('nuevoPrestamoCuotas').value = '12';
        }
    }
    
    calcularCuotaNuevo();
}

function actualizarResumen() {
    const monto = parseFloat(document.getElementById('nuevoPrestamoMonto').value) || 0;
    const tasa = parseFloat(document.getElementById('nuevoPrestamoTasa').value) || 0;
    const total = parseFloat(document.getElementById('nuevoPrestamoTotal').dataset.value) || 0;
    const cuotas = parseInt(document.getElementById('nuevoPrestamoCuotas').value) || 1;
    const cuotaValor = parseFloat(document.getElementById('nuevoPrestamoMontoCuota').dataset.value) || 0;
    const intereses = roundDecimals(total - monto, 2);
    
    document.getElementById('summaryMonto').textContent = formatMoney(monto);
    document.getElementById('summaryTasa').textContent = tasa + '%';
    document.getElementById('summaryIntereses').textContent = formatMoney(intereses);
    document.getElementById('summaryTotal').textContent = formatMoney(total);
    document.getElementById('summaryCuotas').textContent = cuotas;
    document.getElementById('summaryCuotaValor').textContent = formatMoney(cuotaValor);
}

async function crearNuevoPrestamo() {
    // Validación completa
    const cliente_id = document.getElementById('nuevoPrestamoCliente').value;
    const monto = parseFloat(document.getElementById('nuevoPrestamoMonto').value);
    const tasa = parseFloat(document.getElementById('nuevoPrestamoTasa').value);
    const tipo_pago = document.getElementById('nuevoPrestamoTipoPago').value;
    const cuotas = parseInt(document.getElementById('nuevoPrestamoCuotas').value) || null;
    const dia_pago = parseInt(document.getElementById('nuevoPrestamoDiaPago').value) || 1;
    const fecha_inicio = document.getElementById('nuevoPrestamoFechaInicio').value;
    const proposito = document.getElementById('nuevoPrestamoProposito').value;
    const descripcion = document.getElementById('nuevoPrestamoDescripcion').value;
    const garantia = document.getElementById('nuevoPrestamoGarantia').value;
    const metodo_entrega = document.getElementById('nuevoPrestamoMetodoEntrega').value;
    
    // Validaciones
    if (!cliente_id) {
        alert('❌ Por favor selecciona un cliente');
        return;
    }
    
    if (!monto || monto <= 0) {
        alert('❌ Por favor ingresa un monto válido mayor a 0');
        return;
    }
    
    if (tasa === undefined || tasa < 0 || tasa > 100) {
        alert('❌ Por favor ingresa una tasa de interés válida (0-100%)');
        return;
    }
    
    if (!fecha_inicio) {
        alert('❌ Por favor selecciona una fecha de inicio');
        return;
    }
    
    if (tipo_pago !== 'unico' && (!cuotas || cuotas <= 0)) {
        alert('❌ Por favor ingresa un número válido de cuotas');
        return;
    }
    
    // Validar que el día de pago no sea igual al día de la fecha de inicio
    const fechaInicioDate = new Date(fecha_inicio + 'T12:00:00');
    const diaInicio = fechaInicioDate.getDate();
    
    if (dia_pago === diaInicio && tipo_pago !== 'unico') {
        alert('❌ El día de pago no puede ser el mismo día del mes en que inicia el préstamo.');
        return;
    }
    
    // Validar comprobante obligatorio
    const comprobanteInput = document.getElementById('inputComprobanteNuevo');
    const fileComprobante = comprobanteInput.files ? comprobanteInput.files[0] : null;
    
    if (!fileComprobante) {
        const metText = metodo_entrega === 'efectivo' ? 'la foto física de entrega' : 'el capture de la transferencia';
        alert(`❌ Por favor sube el comprobante obligatorio (${metText})`);
        return;
    }
    
    // Mostrar loading
    const btn = event.target;
    const originalText = btn.innerHTML;
    btn.innerHTML = '⏳ Subiendo comprobante y creando préstamo...';
    btn.disabled = true;
    
    try {
        // 1. Subir comprobante al servidor primero
        const formData = new FormData();
        formData.append('file', fileComprobante);
        
        const uploadResponse = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        
        if (!uploadResponse.ok) {
            throw new Error('No se pudo subir el comprobante de entrega');
        }
        
        const uploadResult = await uploadResponse.json();
        const comprobante_url = uploadResult.filename; // o result.url si es ruta completa
        
        // Construir descripción completa
        let descripcionCompleta = descripcion;
        if (proposito) {
            const propositoTexto = document.querySelector(`#nuevoPrestamoProposito option[value="${proposito}"]`).textContent;
            descripcionCompleta = `Propósito: ${propositoTexto}. ${descripcion}`;
        }
        if (garantia) {
            descripcionCompleta += ` Garantía: ${garantia}`;
        }
        
        descripcionCompleta += ` [Entregado en: ${metodo_entrega.toUpperCase()}]`;
        
        const data = {
            cliente_id,
            monto,
            tasa,
            tipo_pago,
            cuotas,
            monto_cuota: parseFloat(document.getElementById('nuevoPrestamoMontoCuota').dataset.value) || null,
            dia_pago,
            fecha_inicio,
            descripcion: descripcionCompleta.trim(),
            comprobante_url: comprobante_url
        };
        
        const response = await fetch('/api/prestamos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('✅ Préstamo creado exitosamente');
            showScreen('prestamos');
            loadPrestamos();
        } else {
            alert('❌ ' + (result.error || 'Error al crear préstamo'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Error: ' + error.message);
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}


// Variable global para préstamo en detalle
let prestamoDetalleActual = null;

function showPrestamoDetail(id) {
    const prestamo = prestamos.find(p => p.id === id);
    if (!prestamo) return;
    
    prestamoDetalleActual = prestamo;
    renderPrestamoDetallePantalla(prestamo);
    showScreen('prestamoDetalle');
}

function renderPrestamoDetallePantalla(prestamo) {
    const progreso = calcularProgreso(prestamo);
    const estadoClass = prestamo.estado === 'activo' ? 'active' : prestamo.estado === 'completado' ? 'completed' : 'overdue';
    const estadoIcon = prestamo.estado === 'activo' ? '🟢' : prestamo.estado === 'completado' ? '✅' : '⚠️';
    const paisFlag = getCountryFlag(prestamo.cliente_pais);
    
    document.getElementById('prestamoDetalleCliente').textContent = prestamo.cliente_nombre || 'Cliente';
    document.getElementById('prestamoDetallePais').textContent = `${paisFlag} ${getCountryName(prestamo.cliente_pais || 've')}`;
    document.getElementById('prestamoDetalleStatus').textContent = `${estadoIcon} ${prestamo.estado.toUpperCase()}`;
    document.getElementById('prestamoDetalleStatus').className = `prestamo-detalle-status ${estadoClass}`;
    
    // Montos
    document.getElementById('prestamoDetalleMonto').textContent = formatMoney(prestamo.monto);
    document.getElementById('prestamoDetalleTasa').textContent = `${prestamo.tasa}%`;
    document.getElementById('prestamoDetalleTotal').textContent = formatMoney(prestamo.monto_total);
    document.getElementById('prestamoDetalleSaldo').textContent = formatMoney(prestamo.saldo_pendiente);
    document.getElementById('prestamoDetallePagado').textContent = formatMoney(prestamo.total_pagado);
    
    // Detalles
    document.getElementById('prestamoDetalleCuota').textContent = formatMoney(prestamo.monto_cuota || 0);
    document.getElementById('prestamoDetalleTipo').textContent = prestamo.tipo_pago || '-';
    document.getElementById('prestamoDetalleCuotas').textContent = prestamo.cuotas || '-';
    document.getElementById('prestamoDetalleDiaPago').textContent = prestamo.dia_pago || '-';
    document.getElementById('prestamoDetalleFecha').textContent = formatDate(prestamo.fecha_inicio);
    document.getElementById('prestamoDetalleId').textContent = prestamo.id;
    
    // Renderizar Comprobante de Entrega de Dinero
    const sectionComprobante = document.getElementById('sectionComprobanteEntrega');
    const imgComprobante = document.getElementById('comprobanteEntregaImg');
    const textVacioComprobante = document.getElementById('comprobanteEntregaVacioText');
    const btnVerComprobante = document.getElementById('btnVerComprobanteEntrega');
    
    if (sectionComprobante && imgComprobante && textVacioComprobante && btnVerComprobante) {
        if (prestamo.comprobante_url && prestamo.comprobante_url.trim() !== '') {
            const url = `/uploads/${prestamo.comprobante_url}`;
            imgComprobante.src = url;
            imgComprobante.style.display = 'block';
            textVacioComprobante.style.display = 'none';
            btnVerComprobante.style.display = 'inline-block';
            btnVerComprobante.onclick = () => {
                window.open(url, '_blank');
            };
        } else {
            imgComprobante.src = '';
            imgComprobante.style.display = 'none';
            textVacioComprobante.style.display = 'block';
            textVacioComprobante.textContent = 'No se ha subido comprobante de entrega';
            btnVerComprobante.style.display = 'none';
        }
    }
    
    // Progreso
    document.getElementById('prestamoDetalleProgresoText').textContent = `${progreso.toFixed(1)}%`;
    document.getElementById('prestamoDetalleProgresoBar').style.width = `${progreso}%`;
    document.getElementById('prestamoDetalleProgresoBar').className = `progress-fill ${estadoClass}`;
    document.getElementById('prestamoDetalleProgresoLabel').textContent = progreso >= 100 ? '✅ Completado' : '⏳ En progreso';
    
    // Botones de acción - solo para admin
    const esAdmin = currentUser && currentUser.rol === 'admin';
    const btnEditar = document.getElementById('prestamoDetalleEditarBtn');
    const btnPagar = document.getElementById('prestamoDetallePagarBtn');
    
    if (esAdmin) {
        btnEditar.style.display = 'inline-flex';
        btnPagar.style.display = 'inline-flex';
        btnEditar.onclick = () => editPrestamo(prestamo.id);
        btnPagar.onclick = () => showPagoForPrestamo(prestamo.id);
    } else {
        btnEditar.style.display = 'none';
        btnPagar.style.display = 'none';
    }
    
    // Historial de pagos
    const pagosContainer = document.getElementById('prestamoDetallePagos');
    if (prestamo.pagos && prestamo.pagos.length > 0) {
        // Ordenar pagos por cuota_numero ascendente
        const pagosOrdenados = [...prestamo.pagos].sort((a, b) => {
            const cuotaA = a.cuota_numero || 0;
            const cuotaB = b.cuota_numero || 0;
            return cuotaA - cuotaB;
        });
        
        pagosContainer.innerHTML = pagosOrdenados.map((pago, index) => {
            const esAdmin = currentUser && currentUser.rol === 'admin';
            // Escapar comillas simples y dobles para el onclick
            const pagoIdEscapado = pago.id.replace(/'/g, "\\'").replace(/"/g, '&quot;');
            const prestamoIdEscapado = prestamo.id.replace(/'/g, "\\'").replace(/"/g, '&quot;');
            return `
            <div class="pago-item" data-pago-id="${pago.id}" data-cuota="${pago.cuota_numero || '-'}">
                <div class="pago-info">
                    <span class="pago-numero">#${index + 1}</span>
                    <span class="pago-monto">${formatMoney(pago.monto)}</span>
                    <span class="pago-fecha">${formatDate(pago.fecha)}</span>
                    ${pago.cuota_numero ? `<span class="pago-cuota">Cuota #${pago.cuota_numero}</span>` : ''}
                </div>
                <div class="pago-actions">
                    ${pago.notas ? `<span class="pago-notas">${pago.notas}</span>` : ''}
                    ${esAdmin ? `
                        <button class="btn-edit-pago" onclick="editarPago('${pagoIdEscapado}', '${prestamoIdEscapado}')" title="Editar pago #${pago.cuota_numero || index + 1}">✏️</button>
                        <button class="btn-delete-pago" onclick="eliminarPago('${pagoIdEscapado}', '${prestamoIdEscapado}', ${pago.cuota_numero || 0})" title="Eliminar pago cuota #${pago.cuota_numero || index + 1}">🗑️</button>
                    ` : ''}
                </div>
            </div>
        `}).join('');
    } else {
        pagosContainer.innerHTML = '<p class="text-muted text-center">No hay pagos registrados</p>';
    }
}

async function editPrestamo(id) {
    const prestamo = prestamos.find(p => p.id === id);
    if (!prestamo) {
        alert('❌ Préstamo no encontrado');
        return;
    }
    
    // Mostrar pantalla de edición
    showScreen('editarPrestamo');
    
    // Llenar el formulario con los datos actuales
    document.getElementById('editarPrestamoId').value = prestamo.id;
    document.getElementById('editarPrestamoCliente').textContent = prestamo.cliente_nombre || 'Cliente';
    document.getElementById('editarPrestamoMonto').value = prestamo.monto;
    document.getElementById('editarPrestamoTasa').value = prestamo.tasa;
    document.getElementById('editarPrestamoTipoPago').value = prestamo.tipo_pago;
    document.getElementById('editarPrestamoCuotas').value = prestamo.cuotas;
    document.getElementById('editarPrestamoDiaPago').value = prestamo.dia_pago;
    document.getElementById('editarPrestamoFecha').value = prestamo.fecha_inicio ? prestamo.fecha_inicio.split('T')[0] : '';
    document.getElementById('editarPrestamoDescripcion').value = prestamo.descripcion || '';
    
    // Calcular y mostrar valores
    calcularTotalEditar();
}

function calcularTotalEditar() {
    const monto = parseFloat(document.getElementById('editarPrestamoMonto').value) || 0;
    const tasa = parseFloat(document.getElementById('editarPrestamoTasa').value) || 0;
    const interes = roundDecimals(monto * (tasa / 100), 2);
    const total = roundDecimals(monto + interes, 2);
    
    document.getElementById('editarPrestamoInteres').value = formatMoney(interes);
    document.getElementById('editarPrestamoInteres').dataset.value = interes;
    
    document.getElementById('editarPrestamoTotal').value = formatMoney(total);
    document.getElementById('editarPrestamoTotal').dataset.value = total;
    
    // Calcular cuota
    const cuotas = parseInt(document.getElementById('editarPrestamoCuotas').value) || 1;
    const cuota = roundDecimals(total / cuotas, 2);
    document.getElementById('editarPrestamoMontoCuota').value = formatMoney(cuota);
    document.getElementById('editarPrestamoMontoCuota').dataset.value = cuota;
}

async function guardarEdicionPrestamo() {
    const id = document.getElementById('editarPrestamoId').value;
    const monto = parseFloat(document.getElementById('editarPrestamoMonto').value);
    const tasa = parseFloat(document.getElementById('editarPrestamoTasa').value);
    const tipo_pago = document.getElementById('editarPrestamoTipoPago').value;
    const cuotas = parseInt(document.getElementById('editarPrestamoCuotas').value);
    const dia_pago = parseInt(document.getElementById('editarPrestamoDiaPago').value);
    const fecha_inicio = document.getElementById('editarPrestamoFecha').value;
    const descripcion = document.getElementById('editarPrestamoDescripcion').value;
    
    // Validaciones
    if (!monto || monto <= 0) {
        alert('❌ Por favor ingresa un monto válido mayor a 0');
        return;
    }
    
    if (!tasa || tasa < 0 || tasa > 100) {
        alert('❌ Por favor ingresa una tasa de interés válida (0-100%)');
        return;
    }
    
    if (!fecha_inicio) {
        alert('❌ Por favor selecciona una fecha de inicio');
        return;
    }
    
    if (tipo_pago !== 'unico' && (!cuotas || cuotas <= 0)) {
        alert('❌ Por favor ingresa un número válido de cuotas');
        return;
    }
    
    // Validar que el día de pago no sea igual al día de la fecha de inicio
    const fechaInicioDate = new Date(fecha_inicio + 'T12:00:00');
    const diaInicio = fechaInicioDate.getDate();
    
    if (dia_pago === diaInicio && tipo_pago !== 'unico') {
        alert('❌ El día de pago no puede ser el mismo día del mes en que inicia el préstamo.');
        return;
    }
    
    const interes = roundDecimals(monto * (tasa / 100), 2);
    const monto_total = roundDecimals(monto + interes, 2);
    const monto_cuota = tipo_pago === 'unico' ? monto_total : roundDecimals(monto_total / cuotas, 2);
    
    const data = {
        monto,
        tasa,
        tipo_pago,
        cuotas: tipo_pago === 'unico' ? 1 : cuotas,
        monto_cuota,
        dia_pago,
        fecha_inicio,
        descripcion: descripcion.trim()
    };
    
    const btn = document.getElementById('btnGuardarEdicion');
    const originalText = btn.innerHTML;
    btn.innerHTML = '⏳ Guardando...';
    btn.disabled = true;
    
    try {
        const response = await fetch(`/api/prestamos/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('✅ Préstamo actualizado exitosamente');
            showScreen('prestamos');
            loadPrestamos();
        } else {
            alert('❌ ' + (result.error || 'Error al actualizar préstamo'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Error de conexión al servidor');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

async function deletePrestamo(id) {
    if (!confirm('¿Estás seguro de eliminar este préstamo?')) return;
    
    try {
        const response = await fetch(`/api/prestamos/${id}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('✅ Préstamo eliminado');
            loadPrestamos();
        } else {
            alert(result.error || 'Error al eliminar préstamo');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}

async function eliminarPago(pagoId, prestamoId, cuotaNumero) {
    console.log('DEBUG eliminarPago - pagoId:', pagoId, 'prestamoId:', prestamoId, 'cuota:', cuotaNumero);
    
    const mensajeConfirmacion = cuotaNumero > 0 
        ? `¿Estás seguro de eliminar el pago de la CUOTA #${cuotaNumero}?\n\n⚠️ Esto revertirá el pago y actualizará el saldo del préstamo.`
        : `¿Estás seguro de eliminar este pago?\n\n⚠️ Esto revertirá el pago y actualizará el saldo del préstamo.`;
    
    if (!confirm(mensajeConfirmacion)) return;
    
    // Codificar el ID para la URL (manejar caracteres especiales)
    const pagoIdEncoded = encodeURIComponent(pagoId);
    
    try {
        console.log('DEBUG - Enviando DELETE a:', `/api/pagos/${pagoIdEncoded}`);
        const response = await fetch(`/api/pagos/${pagoIdEncoded}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' }
        });
        console.log('DEBUG - Response status:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('DEBUG - Error response:', errorText);
            throw new Error(`Error del servidor: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            const mensajeExito = cuotaNumero > 0
                ? `✅ Pago de cuota #${cuotaNumero} eliminado correctamente`
                : '✅ Pago eliminado correctamente';
            alert(mensajeExito);
            
            // Recargar el detalle del préstamo
            const responsePrestamo = await fetch(`/api/prestamos/${prestamoId}`);
            const dataPrestamo = await responsePrestamo.json();
            if (dataPrestamo.success) {
                const index = prestamos.findIndex(p => p.id === prestamoId);
                if (index >= 0) {
                    prestamos[index] = dataPrestamo.data;
                }
                renderPrestamoDetallePantalla(dataPrestamo.data);
            }
        } else {
            alert('❌ ' + (result.error || 'Error al eliminar pago'));
        }
    } catch (error) {
        console.error('Error completo:', error);
        alert('❌ Error de conexión: ' + error.message);
    } finally {
        // Rehabilitar botones
        botones.forEach(btn => {
            btn.disabled = false;
            btn.style.opacity = '1';
        });
    }
}

async function editarPago(pagoId, prestamoId) {
    // Obtener el pago actual
    const prestamo = prestamos.find(p => p.id === prestamoId);
    if (!prestamo) return;
    
    const pago = prestamo.pagos.find(p => p.id === pagoId);
    if (!pago) {
        alert('❌ Pago no encontrado');
        return;
    }
    
    // Solicitar nuevos datos
    const nuevoMonto = prompt('💰 Nuevo monto del pago:', pago.monto);
    if (nuevoMonto === null) return; // Cancelado
    
    const montoNumerico = parseFloat(nuevoMonto);
    if (isNaN(montoNumerico) || montoNumerico <= 0) {
        alert('❌ Por favor ingresa un monto válido mayor a 0');
        return;
    }
    
    const nuevasNotas = prompt('📝 Notas (opcional):', pago.notas || '');
    const nuevoMetodo = prompt('💳 Método de pago (efectivo/transferencia):', pago.metodo_pago || 'efectivo');
    
    if (!confirm(`¿Confirmar edición del pago?

Monto anterior: ${formatMoney(pago.monto)}
Nuevo monto: ${formatMoney(montoNumerico)}
Diferencia: ${formatMoney(montoNumerico - pago.monto)}`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/pagos/${pagoId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                monto: montoNumerico,
                notas: nuevasNotas,
                metodo_pago: nuevoMetodo
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            const mensajeEstado = result.data.prestamo.estado === 'completado' 
                ? '✅ Préstamo marcado como COMPLETADO'
                : '🟢 Préstamo marcado como ACTIVO';
            
            alert(`✅ Pago actualizado correctamente\n\n${mensajeEstado}\nNuevo saldo: ${formatMoney(result.data.prestamo.saldo_pendiente)}`);
            
            // Recargar el detalle del préstamo
            const responsePrestamo = await fetch(`/api/prestamos/${prestamoId}`);
            const dataPrestamo = await responsePrestamo.json();
            if (dataPrestamo.success) {
                const index = prestamos.findIndex(p => p.id === prestamoId);
                if (index >= 0) {
                    prestamos[index] = dataPrestamo.data;
                }
                renderPrestamoDetallePantalla(dataPrestamo.data);
            }
        } else {
            alert('❌ ' + (result.error || 'Error al actualizar pago'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Error de conexión al servidor');
    }
}

// ============================================
// PAGOS
// ============================================

async function loadPagosData() {
    // Si es cliente, cargar su historial de pagos
    if (currentUser && currentUser.rol === 'cliente') {
        await cargarHistorialPagosCliente();
        return;
    }
    
    // Si es admin, cargar préstamos activos para el select
    let endpoint = '/api/prestamos';
    
    const response = await fetch(endpoint);
    const data = await response.json();
    
    const select = document.getElementById('pagoPrestamo');
    select.innerHTML = '<option value="">Selecciona un préstamo...</option>';
    
    if (data.success) {
        const activos = data.data.filter(p => p.estado === 'activo');
        
        activos.forEach(p => {
            select.innerHTML += `<option value="${p.id}">${p.cliente_nombre} - ${formatMoney(p.saldo_pendiente)}</option>`;
        });
    }
}

async function cargarHistorialPagosCliente() {
    try {
        // Obtener préstamos del cliente
        const response = await fetch(`/api/prestamos/cliente/${currentUser.id}`);
        const data = await response.json();
        
        if (data.success) {
            const prestamosCliente = data.data;
            
            // Calcular estadísticas
            let totalPagado = 0;
            let prestamosActivos = 0;
            let ultimoPago = null;
            let todosLosPagos = [];
            
            // Recopilar todos los pagos
            prestamosCliente.forEach(prestamo => {
                if (prestamo.estado === 'activo') {
                    prestamosActivos++;
                }
                
                if (prestamo.pagos && prestamo.pagos.length > 0) {
                    prestamo.pagos.forEach(pago => {
                        todosLosPagos.push({
                            ...pago,
                            prestamo_monto: prestamo.monto_total,
                            prestamo_id: prestamo.id
                        });
                        totalPagado += pago.monto;
                        
                        if (!ultimoPago || new Date(pago.fecha) > new Date(ultimoPago.fecha)) {
                            ultimoPago = pago;
                        }
                    });
                }
            });
            
            // Actualizar resumen
            document.getElementById('totalPagadoCliente').textContent = formatMoney(totalPagado);
            document.getElementById('prestamosActivosCliente').textContent = prestamosActivos;
            document.getElementById('ultimoPagoCliente').textContent = ultimoPago ? 
                `${formatMoney(ultimoPago.monto)} (${formatDate(ultimoPago.fecha)})` : 'N/A';
            
            // Ordenar pagos por fecha (más reciente primero)
            todosLosPagos.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
            
            // Renderizar lista de pagos
            renderHistorialPagos(todosLosPagos);
        }
    } catch (error) {
        console.error('Error cargando historial de pagos:', error);
        document.getElementById('listaPagosCliente').innerHTML = 
            '<p class="text-center text-muted">Error al cargar historial de pagos</p>';
    }
}

function renderHistorialPagos(pagos) {
    const container = document.getElementById('listaPagosCliente');
    
    if (pagos.length === 0) {
        container.innerHTML = '<p class="text-center text-muted">No has realizado ningún pago aún</p>';
        return;
    }
    
    container.innerHTML = pagos.map(pago => `
        <div class="card pago-card">
            <div class="card-header">
                <div>
                    <div class="card-title">${formatMoney(pago.monto)}</div>
                    <div class="card-subtitle">💳 Pago - ${formatDate(pago.fecha)}</div>
                </div>
                <span class="card-status completed">✅ PAGADO</span>
            </div>
            <div class="card-body">
                <div class="card-info">
                    <span class="card-info-label">Tipo:</span>
                    <span class="card-info-value">${pago.tipo || 'Cuota'}</span>
                </div>
                <div class="card-info">
                    <span class="card-info-label">Préstamo:</span>
                    <span class="card-info-value">${formatMoney(pago.prestamo_monto)}</span>
                </div>
                ${pago.notas ? `
                <div class="card-info">
                    <span class="card-info-label">Notas:</span>
                    <span class="card-info-value">${pago.notas}</span>
                </div>
                ` : ''}
            </div>
        </div>
    `).join('');
}

function loadPrestamoInfo() {
    const prestamoId = document.getElementById('pagoPrestamo').value;
    if (!prestamoId) {
        document.getElementById('prestamoInfo').classList.add('hidden');
        return;
    }
    
    const prestamo = prestamos.find(p => p.id === prestamoId);
    if (prestamo) {
        const infoBox = document.getElementById('prestamoInfo');
        infoBox.innerHTML = `
            <div class="card-info">
                <span class="card-info-label">Cliente:</span>
                <span class="card-info-value">${prestamo.cliente_nombre}</span>
            </div>
            <div class="card-info">
                <span class="card-info-label">Saldo Pendiente:</span>
                <span class="card-info-value text-warning">${formatMoney(prestamo.saldo_pendiente)}</span>
            </div>
            <div class="card-info">
                <span class="card-info-label">Cuota:</span>
                <span class="card-info-value">${formatMoney(prestamo.monto_cuota)}</span>
            </div>
        `;
        infoBox.classList.remove('hidden');
        
        // Pre-llenar el monto con la cuota
        document.getElementById('pagoMonto').value = prestamo.monto_cuota || '';
    }
}

async function registrarPago() {
    const prestamoId = document.getElementById('pagoPrestamo').value;
    const monto = parseFloat(document.getElementById('pagoMonto').value);
    const tipo = document.getElementById('pagoTipo').value;
    const notas = document.getElementById('pagoNotas').value;
    
    if (!prestamoId || !monto || monto <= 0) {
        alert('Por favor selecciona un préstamo y un monto válido');
        return;
    }
    
    try {
        const response = await fetch(`/api/prestamos/${prestamoId}/pagar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                monto,
                tipo,
                notas
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('✅ Pago registrado exitosamente');
            
            // Limpiar formulario
            document.getElementById('pagoPrestamo').value = '';
            document.getElementById('pagoMonto').value = '';
            document.getElementById('pagoTipo').value = 'cuota';
            document.getElementById('pagoNotas').value = '';
            document.getElementById('prestamoInfo').classList.add('hidden');
            
            // Recargar datos
            loadPagosData();
            loadPrestamos();
        } else {
            alert(result.error || 'Error al registrar pago');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión');
    }
}

// Variable global para préstamo en pago
let prestamoPagoActual = null;
let cantidadCuotasSeleccionadas = 1;
let cuotasPendientesTotales = 0;
let cuotasPagadasCount = 0;

function showPagoForPrestamo(prestamoId) {
    const prestamo = prestamos.find(p => p.id === prestamoId);
    if (!prestamo) return;
    
    prestamoPagoActual = prestamo;
    
    // Calcular cuotas - usar los números de cuota únicos de los pagos
    const numCuotas = prestamo.cuotas || 1;
    
    // Obtener cuotas pagadas únicas (por cuota_numero)
    const cuotasPagadasSet = new Set();
    if (prestamo.pagos && prestamo.pagos.length > 0) {
        prestamo.pagos.forEach(pago => {
            if (pago.cuota_numero) {
                cuotasPagadasSet.add(pago.cuota_numero);
            }
        });
    }
    
    cuotasPagadasCount = cuotasPagadasSet.size;
    cuotasPendientesTotales = Math.max(0, numCuotas - cuotasPagadasCount);
    
    // Debug
    console.log('Cuotas totales:', numCuotas);
    console.log('Cuotas pagadas (únicas):', cuotasPagadasCount);
    console.log('Cuotas pendientes:', cuotasPendientesTotales);
    console.log('Pagos registrados:', prestamo.pagos ? prestamo.pagos.length : 0);
    
    // Llenar información del préstamo
    document.getElementById('pagoPrestamoId').value = prestamo.id;
    document.getElementById('pagoPrestamoCliente').textContent = prestamo.cliente_nombre || 'Cliente';
    document.getElementById('pagoPrestamoMontoTotal').textContent = formatMoney(prestamo.monto_total);
    document.getElementById('pagoPrestamoSaldo').textContent = formatMoney(prestamo.saldo_pendiente);
    document.getElementById('pagoPrestamoCuota').textContent = formatMoney(prestamo.monto_cuota || 0);
    document.getElementById('cuotaMensualDisplay').textContent = formatMoney(prestamo.monto_cuota || 0);
    
    // Validar si hay cuotas pendientes
    if (cuotasPendientesTotales <= 0) {
        alert('✅ Este préstamo ya tiene todas las cuotas pagadas.\n\nEstado: ' + (prestamo.estado === 'completado' ? 'Completado' : 'Activo (por actualizar)'));
        return;
    }
    
    // Resetear estado
    cantidadCuotasSeleccionadas = Math.min(1, cuotasPendientesTotales);
    document.getElementById('cantidadCuotas').textContent = cantidadCuotasSeleccionadas;
    document.getElementById('pluralCuotas').textContent = cantidadCuotasSeleccionadas === 1 ? '' : 's';
    document.getElementById('pagarTodasCuotas').checked = false;
    document.getElementById('pagoMontoPersonalizado').value = prestamo.monto_cuota || '';
    document.getElementById('pagoNotasEspecifico').value = '';
    
    // Resetear forma de pago
    document.querySelector('input[name="formaPago"][value="efectivo"]').checked = true;
    document.getElementById('transferenciaFields').style.display = 'none';
    document.getElementById('pagoReferencia').value = '';
    removeComprobante();
    
    // Generar visual de cuotas
    generarVisualCuotas();
    
    // Calcular resumen
    calcularResumenCuotas();
    
    // Mostrar pantalla
    showScreen('pagoPrestamo');
}

function cambiarCantidadCuotas(delta) {
    if (document.getElementById('pagarTodasCuotas').checked) return;
    
    cantidadCuotasSeleccionadas += delta;
    
    // Limitar entre 1 y cuotas pendientes
    if (cantidadCuotasSeleccionadas < 1) cantidadCuotasSeleccionadas = 1;
    if (cantidadCuotasSeleccionadas > cuotasPendientesTotales) cantidadCuotasSeleccionadas = cuotasPendientesTotales;
    
    document.getElementById('cantidadCuotas').textContent = cantidadCuotasSeleccionadas;
    document.getElementById('pluralCuotas').textContent = cantidadCuotasSeleccionadas === 1 ? '' : 's';
    
    // Actualizar monto
    const montoCuota = prestamoPagoActual?.monto_cuota || 0;
    document.getElementById('pagoMontoPersonalizado').value = (montoCuota * cantidadCuotasSeleccionadas).toFixed(2);
    
    generarVisualCuotas();
    calcularResumenCuotas();
}

function toggleTodasCuotasPago() {
    const pagarTodas = document.getElementById('pagarTodasCuotas').checked;
    
    if (pagarTodas) {
        cantidadCuotasSeleccionadas = cuotasPendientesTotales;
    } else {
        cantidadCuotasSeleccionadas = 1;
    }
    
    document.getElementById('cantidadCuotas').textContent = cantidadCuotasSeleccionadas;
    document.getElementById('pluralCuotas').textContent = cantidadCuotasSeleccionadas === 1 ? '' : 's';
    
    // Actualizar monto
    if (pagarTodas && prestamoPagoActual) {
        // Al pagar todas, usar el saldo pendiente real para evitar errores de redondeo
        document.getElementById('pagoMontoPersonalizado').value = prestamoPagoActual.saldo_pendiente.toFixed(2);
    } else {
        const montoCuota = prestamoPagoActual?.monto_cuota || 0;
        document.getElementById('pagoMontoPersonalizado').value = (montoCuota * cantidadCuotasSeleccionadas).toFixed(2);
    }
    
    generarVisualCuotas();
    calcularResumenCuotas();
}

function generarVisualCuotas() {
    const container = document.getElementById('cuotasVisualList');
    if (!container) return;
    
    const montoCuota = prestamoPagoActual?.monto_cuota || 0;
    const totalCuotas = prestamoPagoActual?.cuotas || 1;
    const formaPago = document.querySelector('input[name="formaPago"]:checked')?.value || 'efectivo';
    const esEfectivo = formaPago === 'efectivo';
    
    // Calcular si hay vuelto
    const montoPersonalizado = parseFloat(document.getElementById('pagoMontoPersonalizado')?.value) || 0;
    const cuotasCompletas = Math.floor(montoPersonalizado / montoCuota);
    const vuelto = montoPersonalizado % montoCuota;
    const hayVuelto = esEfectivo && vuelto > 0 && cuotasCompletas >= 1;
    const cuotaConDescuento = hayVuelto ? cuotasPagadasCount + cuotasCompletas + 1 : null;
    const montoDescuento = hayVuelto ? Math.max(0, montoCuota - vuelto) : null;
    
    let html = '<div class="cuotas-timeline">';
    
    for (let i = 1; i <= totalCuotas; i++) {
        let estado = '';
        let clase = '';
        let montoMostrar = montoCuota;
        let descuentoBadge = '';
        
        if (i <= cuotasPagadasCount) {
            estado = '✅';
            clase = 'pagada';
        } else if (i <= cuotasPagadasCount + cantidadCuotasSeleccionadas) {
            estado = '💰';
            clase = 'a-pagar';
        } else if (cuotaConDescuento && i === cuotaConDescuento) {
            estado = '✨';
            clase = 'con-descuento';
            montoMostrar = montoDescuento;
            descuentoBadge = '<span class="descuento-badge">−' + formatMoney(vuelto) + '</span>';
        } else {
            estado = '⏳';
            clase = 'pendiente';
        }
        
        html += `
            <div class="cuota-timeline-item ${clase}">
                <div class="cuota-dot">${estado}</div>
                <div class="cuota-num">${i}</div>
                <div class="cuota-monto-timeline">${formatMoney(montoMostrar)}</div>
                ${descuentoBadge}
            </div>
        `;
    }
    
    html += '</div>';
    container.innerHTML = html;
}

function onMontoPersonalizadoChange() {
    calcularResumenCuotas();
}

function calcularResumenCuotas() {
    const montoPersonalizado = parseFloat(document.getElementById('pagoMontoPersonalizado').value) || 0;
    const montoCuota = prestamoPagoActual?.monto_cuota || 0;
    const formaPago = document.querySelector('input[name="formaPago"]:checked')?.value || 'efectivo';
    
    if (montoCuota === 0) return;
    
    // Calcular cuotas completas y vuelto/excedente
    const cuotasCompletas = Math.floor(montoPersonalizado / montoCuota);
    const vuelto = montoPersonalizado % montoCuota;
    
    // En efectivo: el vuelto se RESTA de la siguiente cuota
    // En transferencia: el excedente se SUMA como abono
    const esEfectivo = formaPago === 'efectivo';
    
    // Actualizar cantidad visual
    cantidadCuotasSeleccionadas = Math.min(cuotasCompletas, cuotasPendientesTotales);
    document.getElementById('cantidadCuotas').textContent = cantidadCuotasSeleccionadas;
    document.getElementById('pluralCuotas').textContent = cantidadCuotasSeleccionadas === 1 ? '' : 's';
    
    // Generar resumen
    const resumenContainer = document.getElementById('resumenCuotasAfectadas');
    let html = '<div class="resumen-cuotas-grid">';
    
    // Cuota actual a pagar
    const cuotaActual = cuotasPagadasCount + 1;
    html += `
        <div class="resumen-cuota-item actual">
            <div class="resumen-cuota-num">Cuota #${cuotaActual}</div>
            <div class="resumen-cuota-monto">${formatMoney(Math.min(montoPersonalizado, montoCuota))}</div>
        </div>
    `;
    
    // Cuotas completas adicionales
    for (let i = 1; i < cuotasCompletas && i < cuotasPendientesTotales; i++) {
        html += `
            <div class="resumen-cuota-item">
                <div class="resumen-cuota-num">Cuota #${cuotaActual + i}</div>
                <div class="resumen-cuota-monto">${formatMoney(montoCuota)}</div>
            </div>
        `;
    }
    
    // Vuelto/Excedente para siguiente cuota
    if (vuelto > 0 && cuotasCompletas < cuotasPendientesTotales) {
        if (esEfectivo) {
            // En efectivo: el vuelto se RESTA de la siguiente cuota
            const nuevaCuota = Math.max(0, montoCuota - vuelto);
            html += `
                <div class="resumen-cuota-item excedente">
                    <div class="resumen-cuota-num">Cuota #${cuotaActual + cuotasCompletas} (con vuelto)</div>
                    <div class="resumen-cuota-monto-nuevo">
                        <span class="monto-original">${formatMoney(montoCuota)}</span>
                        <span class="monto-nuevo">→ ${formatMoney(nuevaCuota)}</span>
                    </div>
                    <small>Vuelto aplicado: −${formatMoney(vuelto)}</small>
                </div>
            `;
        } else {
            // En transferencia: el excedente se SUMA como abono
            html += `
                <div class="resumen-cuota-item excedente">
                    <div class="resumen-cuota-num">Abono adicional</div>
                    <div class="resumen-cuota-monto-nuevo">
                        <span class="monto-nuevo">+${formatMoney(vuelto)}</span>
                    </div>
                    <small>Se reduce el saldo pendiente</small>
                </div>
            `;
        }
    }
    
    html += '</div>';
    
    // Total
    html += `
        <div class="resumen-total-line">
            <span>Total a pagar:</span>
            <span class="total-amount">${formatMoney(montoPersonalizado)}</span>
        </div>
    `;
    
    resumenContainer.innerHTML = html;
    document.getElementById('pagoTotalFinal').textContent = formatMoney(montoPersonalizado);
    
    // Actualizar visual
    generarVisualCuotas();
}

function onFormaPagoChange() {
    const formaPago = document.querySelector('input[name="formaPago"]:checked').value;
    const transferenciaFields = document.getElementById('transferenciaFields');
    const helpText = document.getElementById('inputHelpText');
    const montoLabel = document.getElementById('montoLabel');
    const montoInput = document.getElementById('pagoMontoPersonalizado');
    
    if (formaPago === 'transferencia') {
        transferenciaFields.style.display = 'block';
        if (helpText) helpText.textContent = '🏦 En transferencia: ingresa el monto exacto a pagar';
        if (montoLabel) montoLabel.textContent = 'Monto a Pagar';
        if (montoInput) montoInput.placeholder = '0.00';
    } else {
        transferenciaFields.style.display = 'none';
        if (helpText) helpText.textContent = '💵 En efectivo: ingresa el monto del billete (ej: 100000)';
        if (montoLabel) montoLabel.textContent = 'Monto del Billete';
        if (montoInput) montoInput.placeholder = 'Ej: 100000';
    }
    
    // Recalcular para actualizar visualización
    calcularResumenCuotas();
}

function onComprobanteSelect() {
    const input = document.getElementById('pagoComprobante');
    const preview = document.getElementById('comprobantePreview');
    const placeholder = document.getElementById('comprobantePlaceholder');
    const img = document.getElementById('comprobanteImg');
    
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            img.src = e.target.result;
            preview.classList.remove('hidden');
            placeholder.classList.add('hidden');
        };
        reader.readAsDataURL(input.files[0]);
    }
}

function removeComprobante() {
    const input = document.getElementById('pagoComprobante');
    const preview = document.getElementById('comprobantePreview');
    const placeholder = document.getElementById('comprobantePlaceholder');
    
    input.value = '';
    preview.classList.add('hidden');
    placeholder.classList.remove('hidden');
}

async function registrarPagoEspecifico() {
    const prestamoId = document.getElementById('pagoPrestamoId').value;
    const monto = parseFloat(document.getElementById('pagoMontoPersonalizado').value) || 0;
    const notas = document.getElementById('pagoNotasEspecifico').value;
    const formaPago = document.querySelector('input[name="formaPago"]:checked').value;
    
    if (monto <= 0) {
        alert('❌ El monto a pagar debe ser mayor a 0');
        return;
    }
    
    // Preparar datos de forma de pago
    let referencia = '';
    let comprobante = '';
    
    if (formaPago === 'transferencia') {
        referencia = document.getElementById('pagoReferencia').value;
        if (!referencia) {
            alert('❌ Por favor ingresa el número de referencia de la transferencia');
            return;
        }
        
        const img = document.getElementById('comprobanteImg');
        if (img.src && !img.src.includes('empty') && !img.src.includes('undefined')) {
            comprobante = img.src;
        }
    }
    
    // Calcular cuotas afectadas y vuelto
    const montoCuota = prestamoPagoActual?.monto_cuota || 0;
    const cuotasCompletas = Math.floor(monto / montoCuota);
    const vuelto = monto % montoCuota;
    
    const cuotaInicial = cuotasPagadasCount + 1;
    const cuotasAfectadas = [];
    
    for (let i = 0; i < cuotasCompletas && i < cuotasPendientesTotales; i++) {
        cuotasAfectadas.push(cuotaInicial + i);
    }
    
    // Calcular siguiente cuota con descuento (solo en efectivo)
    const siguienteCuota = cuotaInicial + cuotasCompletas;
    const hayVuelto = formaPago === 'efectivo' && vuelto > 0 && siguienteCuota <= cuotasPendientesTotales + cuotasPagadasCount;
    const nuevaCuotaMonto = hayVuelto ? Math.max(0, montoCuota - vuelto) : null;
    
    // Confirmar pago
    let mensajeConfirm = `¿Confirmar pago de ${formatMoney(monto)}?\n\n`;
    mensajeConfirm += `Forma de pago: ${formaPago === 'efectivo' ? '💵 Efectivo' : '🏦 Transferencia'}\n`;
    if (cuotasAfectadas.length > 0) {
        mensajeConfirm += `Cuotas pagadas: ${cuotasAfectadas.join(', ')}\n`;
    }
    
    if (hayVuelto) {
        mensajeConfirm += `\n✨ Vuelto aplicado:\n`;
        mensajeConfirm += `Cuota #${siguienteCuota}: ${formatMoney(montoCuota)} → ${formatMoney(nuevaCuotaMonto)}\n`;
        mensajeConfirm += `Descuento: −${formatMoney(vuelto)}`;
    }
    
    if (!confirm(mensajeConfirm)) return;
    
    try {
        const bodyData = {
            monto: monto,
            tipo: formaPago,
            cuotas_pagadas: cuotasAfectadas,
            notas: notas || `Pago ${formaPago}${referencia ? ' - Ref: ' + referencia : ''}`
        };
        
        if (formaPago === 'transferencia') {
            bodyData.referencia = referencia;
            if (comprobante) bodyData.comprobante = comprobante;
        }
        
        const response = await fetch(`/api/prestamos/${prestamoId}/pagar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            const numPagos = result.data?.pagos?.length || 1;
            let mensajeExito = `✅ ${numPagos} pago${numPagos > 1 ? 's' : ''} registrado${numPagos > 1 ? 's' : ''} exitosamente`;
            
            // Mostrar cuotas pagadas
            const cuotasPagadas = result.data?.cuotas_pagadas || [];
            if (cuotasPagadas.length > 0) {
                mensajeExito += `\n\nCuotas pagadas: ${cuotasPagadas.join(', ')}`;
            }
            
            // Mostrar vuelto si aplica
            if (result.data?.vuelto_aplicado) {
                const v = result.data.vuelto_aplicado;
                mensajeExito += `\n\n✨ Cuota #${v.cuota_con_descuento} quedó en ${formatMoney(v.nueva_cuota_monto)} (descuento de ${formatMoney(v.vuelto)})`;
            }
            
            alert(mensajeExito);
            showScreen('prestamos');
            loadPrestamos();
        } else {
            alert('❌ ' + (result.error || 'Error al registrar pago'));
        }
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Error de conexión al servidor');
    }
}

// ============================================
// MODALES
// ============================================

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Función para ver fotos
function verFoto(tipo) {
    console.log('verFoto llamada con tipo:', tipo);
    console.log('currentUser:', currentUser);
    
    if (!currentUser || currentUser.rol !== 'cliente') {
        console.log('No hay usuario o no es cliente');
        return;
    }
    
    const modal = document.getElementById('fotoModal');
    const image = document.getElementById('fotoModalImage');
    const message = document.getElementById('fotoModalMessage');
    const title = document.getElementById('fotoModalTitle');
    
    // Ocultar imagen y mostrar mensaje por defecto
    image.style.display = 'none';
    message.style.display = 'block';
    message.textContent = 'Cargando...';
    
    // Configurar título según el tipo de foto
    const titulos = {
        'persona': 'Foto Personal',
        'cedula_frente': 'Cédula (Frente)',
        'cedula_reverso': 'Cédula (Reverso)'
    };
    title.textContent = titulos[tipo] || 'Ver Documentación';
    
    console.log('Haciendo fetch a:', `/api/clientes/${currentUser.id}`);
    
    // Obtener datos del cliente
    fetch(`/api/clientes/${currentUser.id}`)
        .then(response => {
            console.log('Response status:', response.status);
            return response.json();
        })
        .then(data => {
            console.log('Datos recibidos:', data);
            
            if (data.success) {
                const cliente = data.data;
                const nombreArchivo = cliente[`foto_${tipo}`];
                
                console.log(`Intentando cargar foto ${tipo}:`, nombreArchivo);
                console.log('Campo foto_' + tipo + ':', cliente[`foto_${tipo}`]);
                
                if (nombreArchivo && nombreArchivo !== '') {
                    // Construir URL de la imagen
                    const imageUrl = `/uploads/${nombreArchivo}`;
                    console.log('URL de imagen:', imageUrl);
                    
                    // Intentar cargar la imagen
                    image.onload = function() {
                        console.log('Imagen cargada exitosamente');
                        image.style.display = 'block';
                        message.style.display = 'none';
                    };
                    
                    image.onerror = function() {
                        console.error('Error al cargar imagen:', imageUrl);
                        message.textContent = 'No se pudo cargar la imagen';
                        message.style.display = 'block';
                        image.style.display = 'none';
                    };
                    
                    image.src = imageUrl;
                } else {
                    console.log('No hay nombre de archivo para este tipo');
                    message.textContent = 'No hay foto disponible';
                    message.style.display = 'block';
                    image.style.display = 'none';
                }
            } else {
                console.log('Error en respuesta del servidor:', data);
                message.textContent = 'Error al cargar datos del cliente';
                message.style.display = 'block';
                image.style.display = 'none';
            }
        })
        .catch(error => {
            console.error('Error en fetch:', error);
            message.textContent = 'Error de conexión';
            message.style.display = 'block';
            image.style.display = 'none';
        });
    
    // Mostrar modal
    modal.classList.add('active');
}

function cerrarFotoModal() {
    const modal = document.getElementById('fotoModal');
    modal.classList.remove('active');
    
    // Limpiar imagen
    const image = document.getElementById('fotoModalImage');
    image.src = '';
    image.style.display = 'none';
}

// Cerrar modal al hacer click fuera
window.onclick = function(event) {
    if (event.target.classList.contains('modal')) {
        event.target.classList.remove('active');
    }
}

// ============================================
// REPORTES / EXPORTACIÓN PDF
// ============================================

async function exportClientes() {
    try {
        const response = await fetch('/api/reportes/clientes/pdf');
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            // Obtener nombre del header o usar default
            const contentDisposition = response.headers.get('content-disposition');
            let filename = 'clientes.pdf';
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="?(.+)"?/);
                if (match) filename = match[1];
            }
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } else {
            alert('❌ Error al generar el PDF');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Error al descargar el PDF');
    }
}

async function exportPrestamos() {
    try {
        const response = await fetch('/api/reportes/prestamos/pdf');
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const contentDisposition = response.headers.get('content-disposition');
            let filename = 'prestamos.pdf';
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="?(.+)"?/);
                if (match) filename = match[1];
            }
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } else {
            alert('❌ Error al generar el PDF');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Error al descargar el PDF');
    }
}

async function exportPagos() {
    try {
        const response = await fetch('/api/reportes/pagos/pdf');
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            const contentDisposition = response.headers.get('content-disposition');
            let filename = 'pagos.pdf';
            if (contentDisposition) {
                const match = contentDisposition.match(/filename="?(.+)"?/);
                if (match) filename = match[1];
            }
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        } else {
            alert('❌ Error al generar el PDF');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('❌ Error al descargar el PDF');
    }
}

async function loadReportePorClienteAdmin() {
    try {
        const response = await fetch('/api/clientes');
        const data = await response.json();
        
        const select = document.getElementById('reporteClienteSelectAdmin');
        select.innerHTML = '<option value="">Selecciona un cliente...</option>';
        
        if (data.success) {
            data.data.forEach(c => {
                select.innerHTML += `<option value="${c.id}">${c.nombre} ${c.apellido} (${c.cedula})</option>`;
            });
        }
    } catch (error) {
        console.error('Error loading clients:', error);
    }
}

function descargarReportePorClienteAdmin() {
    const clienteId = document.getElementById('reporteClienteSelectAdmin').value;
    if (!clienteId) {
        alert('Por favor selecciona un cliente primero');
        return;
    }
    window.open('/api/reportes/mi-historial/' + clienteId + '/pdf?tipo=completo', '_blank');
}

// ============================================
// UTILIDADES
// ============================================

function formatMoney(amount) {
    if (amount === null || amount === undefined) return '$0.00';
    return '$' + parseFloat(amount).toLocaleString('es-ES', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

function calcularProgreso(prestamo) {
    if (!prestamo || prestamo.monto_total === 0) return 0;
    return (prestamo.total_pagado / prestamo.monto_total) * 100;
}

// ============================================
// TECLAS DE ACCESO RÁPIDO
// ============================================

document.addEventListener('keydown', (e) => {
    // Escape para cerrar modales
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
    }
});

function toggleUserDropdown() {
    const dropdown = document.getElementById('userDropdownMenu');
    if (dropdown.style.display === 'none' || dropdown.style.display === '') {
        dropdown.style.display = 'block';
    } else {
        dropdown.style.display = 'none';
    }
}

document.addEventListener('click', function(event) {
    const dropdown = document.getElementById('userDropdownMenu');
    const btn = document.getElementById('btnUserDropdown');
    if (dropdown && btn && !dropdown.contains(event.target) && event.target !== btn) {
        dropdown.style.display = 'none';
    }
});

function descargarMiReporteEspecifico(tipo) {
    if (!currentUser || !currentUser.id) return;
    window.open('/api/reportes/mi-historial/' + currentUser.id + '/pdf?tipo=' + tipo, '_blank');
}

// ==========================================
// LÓGICA DEL CHAT DE SOPORTE
// ==========================================
let chatClienteActivo = null;

// Extender showScreen para inicializar soporte
const originalShowScreen = showScreen;
window.showScreen = function(screenId) {
    originalShowScreen(screenId);
    if (screenId === 'soporte') {
        initSoporte();
    }
};

async function initSoporte() {
    if (!currentUser) return;
    const isAdmin = currentUser.rol === 'admin';
    
    const sidebar = document.getElementById('chatSidebar');
    const headerTitle = document.getElementById('chatHeaderTitle');
    const clienteSelect = document.getElementById('chatClienteSelect');
    const chatInputArea = document.getElementById('chatInputArea');
    
    if (isAdmin) {
        sidebar.style.display = 'flex';
        clienteSelect.style.display = 'block';
        headerTitle.style.display = 'none';
        headerTitle.textContent = 'Seleccione un chat';
        chatInputArea.style.display = 'none';
        chatClienteActivo = null;
        clienteSelect.value = '';
        document.getElementById('chatMessages').innerHTML = '<div style="text-align: center; color: #888; margin-top: auto; margin-bottom: auto;">Selecciona un cliente para comenzar la conversación</div>';
        await loadConversaciones();
    } else {
        sidebar.style.display = 'none';
        clienteSelect.style.display = 'none';
        headerTitle.style.display = 'inline';
        headerTitle.textContent = 'Chat con Soporte Técnico';
        chatInputArea.style.display = 'flex';
        chatClienteActivo = currentUser.id;
        await loadMensajes(currentUser.id);
    }
}

function selectChatCliente(clienteId) {
    const chatInputArea = document.getElementById('chatInputArea');
    const headerTitle = document.getElementById('chatHeaderTitle');
    const clienteSelect = document.getElementById('chatClienteSelect');

    if (!clienteId) {
        chatClienteActivo = null;
        chatInputArea.style.display = 'none';
        document.getElementById('chatMessages').innerHTML = '<div style="text-align: center; color: #888; margin-top: auto; margin-bottom: auto;">Selecciona un cliente para comenzar la conversación</div>';
        if (currentUser.rol === 'admin') loadConversaciones();
        return;
    }

    chatClienteActivo = clienteId;
    const option = clienteSelect.querySelector(`option[value="${clienteId}"]`);
    if (option) headerTitle.textContent = option.textContent;
    chatInputArea.style.display = 'flex';
    loadMensajes(clienteId);
    if (currentUser.rol === 'admin') loadConversaciones();
}

async function loadConversaciones() {
    try {
        const response = await fetch('/api/soporte/conversaciones');
        const data = await response.json();
        if (!response.ok || !Array.isArray(data)) {
            throw new Error(data.error || 'Error al cargar conversaciones');
        }
        
        const list = document.getElementById('chatContactsList');
        const clienteSelect = document.getElementById('chatClienteSelect');
        list.innerHTML = '';
        clienteSelect.innerHTML = '<option value="">Seleccionar cliente...</option>';
        
        if (data.length === 0) {
            list.innerHTML = '<div style="padding: 15px; color: var(--text-secondary);">No hay clientes registrados</div>';
            return;
        }
        
        data.forEach(item => {
            const cliente = item.cliente;
            const msj = item.ultimo_mensaje;
            const sinLeer = item.sin_leer;
            
            const option = document.createElement('option');
            option.value = cliente.id;
            option.textContent = `${cliente.nombre} ${cliente.apellido}${sinLeer > 0 ? ` (${sinLeer} nuevo${sinLeer > 1 ? 's' : ''})` : ''}`;
            if (chatClienteActivo === cliente.id) option.selected = true;
            clienteSelect.appendChild(option);
            
            const div = document.createElement('div');
            div.className = 'chat-contact' + (chatClienteActivo === cliente.id ? ' active' : '');
            div.onclick = () => {
                clienteSelect.value = cliente.id;
                selectChatCliente(cliente.id);
            };
            
            let html = `<div class="chat-contact-name">${cliente.nombre} ${cliente.apellido}`;
            if (sinLeer > 0) html += `<span class="chat-badge">${sinLeer}</span>`;
            html += `</div>`;
            
            if (msj) {
                const preview = formatMensajePreview(msj.mensaje);
                html += `<div class="chat-contact-msg">${msj.remitente === 'admin' ? 'Tú' : msj.remitente}: ${preview}</div>`;
            } else {
                html += `<div class="chat-contact-msg" style="font-style: italic;">Sin mensajes</div>`;
            }
            
            div.innerHTML = html;
            list.appendChild(div);
        });
    } catch (error) {
        console.error('Error cargando conversaciones:', error);
        const list = document.getElementById('chatContactsList');
        if (list) list.innerHTML = '<div style="padding: 15px; color: var(--accent-danger);">Error al cargar clientes</div>';
    }
}

function formatMensajePreview(mensaje) {
    if (mensaje && mensaje.startsWith('IMG::')) return '📷 Imagen';
    return mensaje;
}

function formatMensajeContenido(mensaje) {
    if (mensaje && mensaje.startsWith('IMG::')) {
        let url = mensaje.substring(5);
        if (url.startsWith('/static/uploads/')) url = url.replace('/static/uploads/', '/uploads/');
        return `<a href="${url}" target="_blank"><img src="${url}" style="max-width: 100%; border-radius: 8px; margin-bottom: 5px;" alt="Imagen adjunta"></a>`;
    }
    return mensaje;
}

async function loadMensajes(clienteId) {
    try {
        const isAdmin = currentUser.rol === 'admin';
        const response = await fetch(`/api/soporte/mensajes/${clienteId}?rol=${isAdmin ? 'admin' : 'cliente'}`);
        const mensajes = await response.json();
        renderMensajes(mensajes);
        
        // Refrescar conversaciones si es admin para limpiar badges
        if (isAdmin) loadConversaciones();
    } catch (error) {
        console.error('Error cargando mensajes:', error);
    }
}

function renderMensajes(mensajes) {
    const container = document.getElementById('chatMessages');
    container.innerHTML = '';
    
    mensajes.forEach(m => {
        const div = document.createElement('div');
        div.className = `chat-bubble ${m.remitente}`;
        div.innerHTML = `
            <div>${formatMensajeContenido(m.mensaje)}</div>
            <div class="chat-time">${new Date(m.fecha).toLocaleString()}</div>
        `;
        container.appendChild(div);
    });
    
    container.scrollTop = container.scrollHeight;
}

async function enviarMensajeSoporte() {
    if (!chatClienteActivo) return;
    
    const input = document.getElementById('chatInput');
    const texto = input.value.trim();
    if (!texto) return;
    
    const isAdmin = currentUser.rol === 'admin';
    input.value = '';
    
    try {
        const response = await fetch('/api/soporte/mensajes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                cliente_id: chatClienteActivo,
                remitente: isAdmin ? 'admin' : 'cliente',
                mensaje: texto
            })
        });
        
        const data = await response.json();
        if (data.mensaje) {
            // Append mensaje enviado
            appendMensaje(data.mensaje);
            // Append bot reply si existe
            if (data.bot_reply) {
                setTimeout(() => appendMensaje(data.bot_reply), 500);
            }
        }
    } catch (error) {
        console.error('Error enviando mensaje:', error);
        alert('Hubo un error al enviar el mensaje');
    }
}

function appendMensaje(m) {
    const container = document.getElementById('chatMessages');
    const div = document.createElement('div');
    div.className = `chat-bubble ${m.remitente}`;
    
    div.innerHTML = `
        <div>${formatMensajeContenido(m.mensaje)}</div>
        <div class="chat-time">${new Date(m.fecha).toLocaleString()}</div>
    `;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
}

// ==========================================
// NOTIFICACIONES SOPORTE
// ==========================================
async function checkUnreadMessages() {
    if (!currentUser || !currentUser.id) return;
    try {
        const rol = currentUser.rol === 'admin' ? 'admin' : 'cliente';
        const cliente_id = currentUser.id;
        const response = await fetch(`/api/soporte/no-leidos?rol=${rol}&cliente_id=${cliente_id}`);
        const data = await response.json();
        
        const badge = document.getElementById('notificationBadge');
        if (badge) {
            if (data.count > 0) {
                badge.textContent = data.count;
                badge.style.display = 'block';
            } else {
                badge.style.display = 'none';
            }
        }
    } catch (e) {
        console.error('Error verificando mensajes', e);
    }
}

// Iniciar polling de notificaciones cada 10 segundos
setInterval(checkUnreadMessages, 10000);
setTimeout(checkUnreadMessages, 1500);

async function uploadChatImage() {
    const input = document.getElementById('chatImageInput');
    const file = input.files[0];
    if (!file) return;
    
    if (!chatClienteActivo) {
        alert('Por favor selecciona un cliente primero');
        return;
    }

    if (!file.type.startsWith('image/')) {
        alert('Por favor selecciona una imagen válida (JPG, PNG, GIF)');
        input.value = '';
        return;
    }
    
    const formData = new FormData();
    formData.append('file', file);
    
    const originalBtn = document.querySelector('.chat-attach-btn').innerHTML;
    document.querySelector('.chat-attach-btn').innerHTML = '⏳';
    
    try {
        const response = await fetch('/api/soporte/upload', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        if (response.ok && data.url) {
            const isAdmin = currentUser.rol === 'admin';
            const imgMessage = `IMG::${data.url}`;
            
            const tempMsg = {
                remitente: isAdmin ? 'admin' : 'cliente',
                mensaje: imgMessage,
                fecha: new Date().toISOString()
            };
            appendMensaje(tempMsg);
            
            await fetch('/api/soporte/mensajes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    cliente_id: chatClienteActivo,
                    remitente: isAdmin ? 'admin' : 'cliente',
                    mensaje: imgMessage
                })
            });
        } else {
            alert(data.error || 'Error subiendo la imagen');
        }
    } catch (e) {
        console.error('Error subiendo imagen', e);
        alert('Error subiendo imagen');
    } finally {
        input.value = '';
        document.querySelector('.chat-attach-btn').innerHTML = originalBtn;
    }
}

async function renderAlertasDashboard() {
    if (!currentUser) return;
    try {
        const rol = currentUser.rol === 'admin' ? 'admin' : 'cliente';
        const cliente_id = currentUser.id;
        const response = await fetch(`/api/alertas?rol=${rol}&cliente_id=${cliente_id}`);
        if (!response.ok) return;
        const alertas = await response.json();
        
        const container = document.getElementById('alertasContainer');
        if (!container) return;
        
        if (alertas.length === 0) {
            container.style.display = 'none';
            return;
        }
        
        container.style.display = 'flex';
        container.innerHTML = '';
        
        alertas.forEach(alerta => {
            const div = document.createElement('div');
            const bg = alerta.tipo === 'atrasado' ? '#ffebee' : '#fff3e0';
            const color = alerta.tipo === 'atrasado' ? '#c62828' : '#e65100';
            const icon = alerta.tipo === 'atrasado' ? '⚠️' : '⏳';
            
            div.style.backgroundColor = bg;
            div.style.color = color;
            div.style.padding = '12px 16px';
            div.style.borderRadius = '8px';
            div.style.border = `1px solid ${color}`;
            div.style.display = 'flex';
            div.style.alignItems = 'center';
            div.style.gap = '10px';
            div.style.fontWeight = 'bold';
            
            let clientHTML = '';
            if (currentUser && currentUser.rol === 'admin') {
                clientHTML = `<div style="font-size: 0.9em; opacity: 0.9;">Cliente: ${alerta.cliente}</div>`;
            }
            
            div.innerHTML = `
                <span style="font-size: 1.2em;">${icon}</span>
                <div style="flex: 1;">
                    ${clientHTML}
                    <div>${alerta.mensaje} - Cuota: $${alerta.monto.toFixed(2)}</div>
                </div>
            `;
            container.appendChild(div);
        });
    } catch (e) {
        console.error('Error cargando alertas:', e);
    }
}


/* --- UX IMPROVEMENTS --- */
const Toast = Swal.mixin({
  toast: true,
  position: "top-end",
  showConfirmButton: false,
  timer: 3000,
  timerProgressBar: true
});

window.alert = function(msg) {
    if (!msg) return;
    let msgStr = msg.toString();
    let icon = 'info';
    let msgLower = msgStr.toLowerCase();
    if (msgLower.includes('error') || msgLower.includes('fail') || msgLower.includes('falló') || msgLower.includes('incorrecto') || msgLower.includes('requerid')) {
        icon = 'error';
    } else if (msgLower.includes('éxito') || msgLower.includes('exito') || msgLower.includes('correctamente') || msgLower.includes('guardado') || msgLower.includes('creado')) {
        icon = 'success';
    }
    Toast.fire({
        icon: icon,
        title: msgStr
    });
};

/* --- THEME TOGGLE --- */
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        document.body.classList.add('light-theme');
    }
    
    // Add button to header
    const headerTitle = document.getElementById('headerTitle');
    if (headerTitle) {
        const themeBtn = document.createElement('button');
        themeBtn.className = 'theme-toggle-btn';
        themeBtn.innerHTML = savedTheme === 'light' ? '🌙' : '☀️';
        themeBtn.onclick = function() {
            document.body.classList.toggle('light-theme');
            const isLight = document.body.classList.contains('light-theme');
            localStorage.setItem('theme', isLight ? 'light' : 'dark');
            themeBtn.innerHTML = isLight ? '🌙' : '☀️';
            
            // Update charts if exist
            if (window.prestamosChartInst && window.montosChartInst) {
                Chart.defaults.color = isLight ? '#4a4a4a' : '#ccc';
                window.prestamosChartInst.update();
                window.montosChartInst.update();
            }
        };
        headerTitle.parentNode.insertBefore(themeBtn, headerTitle.nextSibling);
    }
}
document.addEventListener('DOMContentLoaded', initTheme);

/* --- CHARTS --- */
window.prestamosChartInst = null;
window.montosChartInst = null;

window.renderDashboardCharts = function(stats) {
    if (typeof Chart === 'undefined') return;
    
    const ctxPrestamos = document.getElementById('prestamosChart');
    const ctxMontos = document.getElementById('montosChart');
    
    if (!ctxPrestamos || !ctxMontos) return;

    if (window.prestamosChartInst) window.prestamosChartInst.destroy();
    if (window.montosChartInst) window.montosChartInst.destroy();
    
    // Config global de ChartJS para adaptarse al tema
    Chart.defaults.color = document.body.classList.contains('light-theme') ? '#4a4a4a' : '#ccc';

    window.prestamosChartInst = new Chart(ctxPrestamos, {
        type: 'doughnut',
        data: {
            labels: ['Completados', 'Activos'],
            datasets: [{
                data: [stats.prestamos_completados || 0, stats.prestamos_activos || 0],
                backgroundColor: ['#00C853', '#007AFF'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' },
                title: { display: true, text: 'Estado de Préstamos', font: { size: 16 } }
            }
        }
    });

    window.montosChartInst = new Chart(ctxMontos, {
        type: 'bar',
        data: {
            labels: ['Total Prestado'],
            datasets: [{
                label: 'Monto ($)',
                data: [stats.total_monto_prestado || 0],
                backgroundColor: ['#007AFF'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: { display: true, text: 'Capital Movilizado', font: { size: 16 } }
            }
        }
    });
};

/* --- PDF EXPORT --- */
window.exportClientes = async function() {
    try {
        const response = await fetch('/api/clientes');
        const data = await response.json();
        
        if (!data.success) {
            alert('Error al obtener clientes para exportar');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        doc.setFontSize(18);
        doc.text("Reporte de Clientes", 14, 22);
        doc.setFontSize(11);
        doc.text("Generado: " + new Date().toLocaleDateString(), 14, 30);
        
        const tableColumn = ["ID", "Nombre", "Cédula", "Teléfono", "País"];
        const tableRows = [];

        data.data.forEach(c => {
            tableRows.push([
                c.id,
                `${c.nombre} ${c.apellido}`,
                c.cedula,
                c.telefono || 'N/A',
                c.pais || 'N/A'
            ]);
        });

        doc.autoTable({
            head: [tableColumn],
            body: tableRows,
            startY: 40,
            theme: 'striped',
            styles: { font: 'helvetica', fontSize: 10 },
            headStyles: { fillColor: [0, 122, 255] }
        });
        
        doc.save('Reporte_Clientes.pdf');
        alert("Reporte PDF generado exitosamente.");
    } catch (e) {
        console.error(e);
        alert("Error generando el PDF");
    }
};

/* --- ADMIN REGISTRO CLIENTE --- */
window.adminRegistrarCliente = async function() {
    const nombre = document.getElementById('adminRegNombre').value.trim();
    const apellido = document.getElementById('adminRegApellido').value.trim();
    const cedula = document.getElementById('adminRegCedula').value.trim();
    const telefono = document.getElementById('adminRegTelefono').value.trim();
    const correo = document.getElementById('adminRegCorreo').value.trim();
    const password = document.getElementById('adminRegPassword').value;

    if (!nombre || !apellido || !cedula || !telefono || !correo || !password) {
        alert('Por favor completa todos los campos obligatorios');
        return;
    }

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, apellido, cedula, telefono, correo, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Cliente registrado con éxito');
            showScreen('clientes');
            // Clean fields
            ['Nombre','Apellido','Cedula','Telefono','Correo','Password'].forEach(f => {
                document.getElementById('adminReg' + f).value = '';
            });
            // Refresh clients list
            if (typeof cargarClientes === 'function') {
                cargarClientes();
            }
        } else {
            alert(data.message || 'Error al registrar cliente');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error de conexión al servidor');
    }
};

