// Lógica CRUD, filtros y renderizado de tabla para seguimiento

document.addEventListener('DOMContentLoaded', () => {
    const tablaBody = document.getElementById('tabla-seguimientos-body');
    if (!tablaBody) return;

    const btnNuevo = document.getElementById('btn-nuevo-seguimiento');
    const contenedorForm = document.getElementById('contenedor-form-seguimiento');
    const formSeguimiento = document.getElementById('form-seguimiento');
    const btnCancelar = document.getElementById('btn-cancelar-seguimiento');
    const btnGuardar = document.getElementById('btn-guardar-seguimiento');

    const selectIncapacidad = document.getElementById('seg-incapacidad');
    const selectEstado = document.getElementById('seg-estado');
    const inputFecha = document.getElementById('seg-fecha');
    const inputResponsable = document.getElementById('seg-responsable');
    const inputComentario = document.getElementById('seg-comentario');

    const filtroBuscar = document.getElementById('filtro-buscar-seguimiento');
    const filtroIncapacidad = document.getElementById('filtro-incapacidad-seguimiento');
    const filtroEstado = document.getElementById('filtro-estado-seguimiento');
    const btnFiltrar = document.getElementById('btn-filtrar-seguimientos');

    let mapaIncapacidades = {};

    function obtenerUsuarioActual() {
        try {
            const raw = localStorage.getItem('auth_user');
            if (raw) {
                const user = JSON.parse(raw);
                return user.usuario || user.nombre || 'admin';
            }
        } catch (e) { }
        return 'admin';
    }

    //Cargar empleados e incapacidades para cruzar nombres en la tabla
    async function cargarCatalogos() {
        try {
            const [respEmp, respInc] = await Promise.all([
                apiFetch(API_URLS.EMPLEADOS, '/empleados', { method: 'GET' }),
                apiFetch(API_URLS.INCAPACIDADES, '/incapacidades', { method: 'GET' })
            ]);

            const empleados = respEmp.empleados || [];
            const incapacidades = respInc.incapacidades || [];

            const mapaEmp = {};
            empleados.forEach(e => {
                mapaEmp[e.id] = `${e.nombres} ${e.apellidos}`;
            });

            mapaIncapacidades = {};
            const opcionesForm = ['<option value="">Seleccione una incapacidad...</option>'];
            const opcionesFiltro = ['<option value="">Todas las incapacidades</option>'];

            incapacidades.forEach(inc => {
                const nombreEmp = mapaEmp[inc.empleado_id] || `Empleado #${inc.empleado_id}`;
                const etiqueta = `#${inc.id} - ${nombreEmp} (${inc.fecha_inicio} al ${inc.fecha_fin})`;

                mapaIncapacidades[inc.id] = {
                    nombre: nombreEmp,
                    fechas: `${inc.fecha_inicio} al ${inc.fecha_fin}`
                };

                opcionesForm.push(`<option value="${inc.id}">${etiqueta}</option>`);
                opcionesFiltro.push(`<option value="${inc.id}">${etiqueta}</option>`);
            });

            selectIncapacidad.innerHTML = opcionesForm.join('');
            filtroIncapacidad.innerHTML = opcionesFiltro.join('');
        } catch (error) {
            console.error('Error cargando catálogos de seguimiento:', error);
        }
    }

    function abrirFormulario() {
        formSeguimiento.reset();
        inputFecha.value = new Date().toISOString().split('T')[0];
        inputResponsable.value = obtenerUsuarioActual();
        contenedorForm.classList.remove('oculto');
        selectIncapacidad.focus();
    }

    function cerrarFormulario() {
        formSeguimiento.reset();
        contenedorForm.classList.add('oculto');
    }

    //Consultar historial de seguimientos
    async function cargarSeguimientos() {
        try {
            const params = new URLSearchParams();
            if (filtroBuscar.value.trim() !== '') params.append('buscar', filtroBuscar.value.trim());
            if (filtroIncapacidad.value !== '') params.append('incapacidad_id', filtroIncapacidad.value);
            if (filtroEstado.value !== '') params.append('estado', filtroEstado.value);

            const query = params.toString() ? `?${params.toString()}` : '';
            const respuesta = await apiFetch(API_URLS.SEGUIMIENTO, `/seguimientos${query}`, {
                method: 'GET'
            });

            renderizarTabla(respuesta.seguimientos || []);
        } catch (error) {
            tablaBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:#b91c1c;">Error al cargar seguimientos: ${error.message}</td></tr>`;
        }
    }

    function renderizarTabla(seguimientos) {
        if (!seguimientos.length) {
            tablaBody.innerHTML = '<tr><td colspan="6" class="table-empty-state">No hay registros de seguimiento.</td></tr>';
            return;
        }

        tablaBody.innerHTML = seguimientos.map(seg => {
            const infoIncapacidad = mapaIncapacidades[seg.incapacidad_id] || {
                nombre: 'Empleado no disponible',
                fechas: ''
            };
            const badgeClase = `badge-${seg.estado}`;

            return `
                <tr>
                    <td class="col-id">${seg.id}</td>
                    <td>
                        <div class="cell-cargo-area">
                            <span class="cell-empleado-nombre">${infoIncapacidad.nombre}</span>
                            ${infoIncapacidad.fechas ? `<span class="cell-area">${infoIncapacidad.fechas}</span>` : ''}
                        </div>
                    </td>
                    <td>${seg.fecha}</td>
                    <td><span class="badge ${badgeClase}">${seg.estado.replace('_', ' ')}</span></td>
                    <td>${seg.comentario}</td>
                    <td>${seg.usuario_responsable}</td>
                </tr>
            `;
        }).join('');
    }

    btnNuevo.addEventListener('click', async () => {
        await cargarCatalogos();
        abrirFormulario();
    });

    btnCancelar.addEventListener('click', cerrarFormulario);

    formSeguimiento.addEventListener('submit', async (e) => {
        e.preventDefault();
        ocultarAlerta();

        const incapacidadId = Number(selectIncapacidad.value);
        const nuevoEstado = selectEstado.value;

        const payload = {
            incapacidad_id: incapacidadId,
            fecha: inputFecha.value,
            comentario: inputComentario.value.trim(),
            estado: nuevoEstado,
            usuario_responsable: inputResponsable.value.trim()
        };

        try {
            btnGuardar.disabled = true;
            btnGuardar.textContent = 'Guardando...';

            // Guardar trazabilidad en ms-seguimiento (8004)
            const respuesta = await apiFetch(API_URLS.SEGUIMIENTO, '/seguimientos', {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            // Sincronizar estado de la incapacidad en ms-incapacidades (8003)
            await apiFetch(API_URLS.INCAPACIDADES, `/incapacidades/${incapacidadId}/estado`, {
                method: 'PATCH',
                body: JSON.stringify({ estado: nuevoEstado })
            });

            mostrarAlerta(respuesta.mensaje, 'exito');
            cerrarFormulario();
            await cargarCatalogos();
            await cargarSeguimientos();
        } catch (error) {
            mostrarAlerta(error.message, 'error');
        } finally {
            btnGuardar.disabled = false;
            btnGuardar.textContent = 'Guardar Seguimiento';
        }
    });

    btnFiltrar.addEventListener('click', cargarSeguimientos);
    filtroIncapacidad.addEventListener('change', cargarSeguimientos);
    filtroEstado.addEventListener('change', cargarSeguimientos);
    filtroBuscar.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') cargarSeguimientos();
    });

    (async () => {
        await cargarCatalogos();
        await cargarSeguimientos();
    })();
});