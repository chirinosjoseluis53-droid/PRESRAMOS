import os
import re

app_js_path = r"C:\Users\jlchz\Desktop\Nueva carpeta (3)\GestorPrestamo-Python\static\js\app.js"

with open(app_js_path, "r", encoding="utf-8") as f:
    content = f.read()

override_alert = """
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
"""

if "/* --- UX IMPROVEMENTS --- */" not in content:
    content += "\n" + override_alert

content = re.sub(
    r"(document\.getElementById\('statMonto'\)\.textContent\s*=\s*formatMoney\(stats\.data\.total_monto_prestado\);)",
    r"\1\n            if (window.renderDashboardCharts) window.renderDashboardCharts(stats.data);",
    content
)

content = re.sub(
    r"(document\.getElementById\('statMonto'\)\.parentElement\.querySelector\('\.stat-label'\)\.textContent\s*=\s*'Mi Total Prestado';)",
    r"\1\n            if (window.renderDashboardCharts) window.renderDashboardCharts({ prestamos_completados: prestamosCompletados, prestamos_activos: prestamosActivos, total_monto_prestado: totalPrestado });",
    content
)

with open(app_js_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Patch applied successfully.")
