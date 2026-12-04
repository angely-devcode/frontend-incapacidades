//Manejo de alertas flotantes y cambio de vistas en el panel

let temporizadorAlerta = null;

function formatearTextoAlerta(texto) {
    if (!texto || typeof texto !== 'string') return texto;

    const mapaEstados = {
        registrada: 'Registrada',
        en_revision: 'En Revisión',
        aprobada: 'Aprobada',
        rechazada: 'Rechazada',
        finalizada: 'Finalizada',
        activo: 'Activo',
        inactivo: 'Inactivo'
    };

    return texto.replace(/\b(registrada|en_revision|aprobada|rechazada|finalizada|activo|inactivo)\b/gi, (coincidencia) => {
        return mapaEstados[coincidencia.toLowerCase()] || coincidencia;
    });
}

//Mostrar notificaciones flotantes de éxito o error
function mostrarAlerta(mensaje, tipo = 'error') {
    const contenedor = document.getElementById('alerta-global');
    if (!contenedor) return;

    if (temporizadorAlerta) {
        clearTimeout(temporizadorAlerta);
        temporizadorAlerta = null;
    }

    const mensajeLimpio = formatearTextoAlerta(mensaje);
    const esExito = tipo === 'exito';
    const titulo = esExito ? 'Operación exitosa' : 'Atención';
    const iconoSvg = esExito
        ? `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
               <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
               <polyline points="22 4 12 14.01 9 11.01"></polyline>
           </svg>`
        : `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
               <circle cx="12" cy="12" r="10"></circle>
               <line x1="12" y1="8" x2="12" y2="12"></line>
               <line x1="12" y1="16" x2="12.01" y2="16"></line>
           </svg>`;

    contenedor.innerHTML = `
        <div class="toast-icono">${iconoSvg}</div>
        <div class="toast-contenido">
            <strong class="toast-titulo">${titulo}</strong>
            <span class="toast-mensaje">${mensaje}</span>
        </div>
        <button type="button" class="toast-cerrar" aria-label="Cerrar notificación" onclick="ocultarAlerta()">×</button>
    `;

    contenedor.className = 'alerta oculto';
    void contenedor.offsetWidth;
    contenedor.className = `alerta alerta-${tipo}`;

    const duracion = esExito ? 4000 : 6000;
    temporizadorAlerta = setTimeout(() => {
        ocultarAlerta();
    }, duracion);
}

function ocultarAlerta() {
    const contenedor = document.getElementById('alerta-global');
    if (contenedor) {
        contenedor.classList.add('oculto');
    }
    if (temporizadorAlerta) {
        clearTimeout(temporizadorAlerta);
        temporizadorAlerta = null;
    }
}

// Navegación entre módulos en dashboard.html
document.addEventListener('DOMContentLoaded', () => {
    const botonesNav = document.querySelectorAll('.nav-btn');
    const vistasModulo = document.querySelectorAll('.modulo-vista');

    botonesNav.forEach((boton) => {
        boton.addEventListener('click', () => {
            const moduloDestino = boton.dataset.modulo;

            botonesNav.forEach((b) => b.classList.remove('activo'));
            boton.classList.add('activo');

            vistasModulo.forEach((vista) => {
                if (vista.id === `modulo-${moduloDestino}`) {
                    vista.classList.remove('oculto');
                } else {
                    vista.classList.add('oculto');
                }
            });

            ocultarAlerta();
        });
    });
});