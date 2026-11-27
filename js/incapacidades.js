document.addEventListener('DOMContentLoaded', () => {
    const tablaBody = document.getElementById('tabla-incapacidades-body');
    if (!tablaBody) return;

    const btnNueva = document.getElementById('btn-nueva-incapacidad');
    const contenedorForm = document.getElementById('contenedor-form-incapacidad');
    const tituloForm = document.getElementById('titulo-form-incapacidad');
    const formIncapacidad = document.getElementById('form-incapacidad');
    const btnCancelar = document.getElementById('btn-cancelar-incapacidad');
    const btnGuardar = document.getElementById('btn-guardar-incapacidad');

    const inputId = document.getElementById('inc-id');
    const selectEmpleado = document.getElementById('inc-empleado');
    const selectTipo = document.getElementById('inc-tipo');
    const inputFechaInicio = document.getElementById('inc-fecha-inicio');
    const inputFechaFin = document.getElementById('inc-fecha-fin');
    const inputEntidad = document.getElementById('inc-entidad');
    const inputDiagnostico = document.getElementById('inc-diagnostico');
    const inputObservaciones = document.getElementById('inc-observaciones');

    const filtroBuscar = document.getElementById('filtro-buscar-incapacidad');
    const filtroEmpleado = document.getElementById('filtro-empleado-incapacidad');
    const filtroTipo = document.getElementById('filtro-tipo-incapacidad');
    const filtroEstado = document.getElementById('filtro-estado-incapacidad');
    const btnFiltrar = document.getElementById('btn-filtrar-incapacidades');

    let mapaEmpleados = {};
    let listaIncapacidades = [];

    const ETIQUETAS_TIPO = {
        enfermedad_general: 'Enfermedad General',
        accidente_laboral: 'Accidente Laboral',
        licencia_medica: 'Licencia Médica',
        incapacidad_temporal: 'Incapacidad Temporal'
    };

    const ESTADOS_FLUJO = [
        { valor: 'registrada', texto: 'Registrada' },
        { valor: 'en_revision', texto: 'En Revisión' },
        { valor: 'aprobada', texto: 'Aprobada' },
        { valor: 'rechazada', texto: 'Rechazada' },
        { valor: 'finalizada', texto: 'Finalizada' }
    ];

    async function cargarCatalogoEmpleados() {
        try {
            const resp = await apiFetch(API_URLS.EMPLEADOS, '/empleados', { method: 'GET' });
            const empleados = resp.empleados || [];
            mapaEmpleados = {};

            const opcionesForm = ['<option value="">Seleccione un empleado...</option>'];
            const opcionesFiltro = ['<option value="">Todos los empleados</option>'];

            empleados.forEach(emp => {
                const nombreCompleto = `${emp.nombres} ${emp.apellidos} (${emp.documento})`;
                mapaEmpleados[emp.id] = nombreCompleto;

                if (emp.estado === 'activo') {
                    opcionesForm.push(`<option value="${emp.id}">${nombreCompleto}</option>`);
                }
                opcionesFiltro.push(`<option value="${emp.id}">${nombreCompleto}</option>`);
            });

            selectEmpleado.innerHTML = opcionesForm.join('');
            filtroEmpleado.innerHTML = opcionesFiltro.join('');
        } catch (error) {
            console.error('Error cargando catálogo de empleados:', error);
        }
    }

    function abrirFormularioCrear() {
        formIncapacidad.reset();
        inputId.value = '';
        tituloForm.textContent = 'Registrar Nueva Incapacidad';
        btnGuardar.textContent = 'Guardar Incapacidad';
        contenedorForm.classList.remove('oculto');
        selectEmpleado.focus();
    }

    function abrirFormularioEditar(inc) {
        inputId.value = inc.id;
        selectEmpleado.value = inc.empleado_id;
        selectTipo.value = inc.tipo;
        inputFechaInicio.value = inc.fecha_inicio;
        inputFechaFin.value = inc.fecha_fin;
        inputEntidad.value = inc.entidad_medica;
        inputDiagnostico.value = inc.diagnostico_general;
        inputObservaciones.value = inc.observaciones || '';

        tituloForm.textContent = `Editar Incapacidad #${inc.id}`;
        btnGuardar.textContent = 'Actualizar Incapacidad';
        contenedorForm.classList.remove('oculto');
        contenedorForm.scrollIntoView({ behavior: 'smooth' });
    }

    function cerrarFormulario() {
        formIncapacidad.reset();
        inputId.value = '';
        contenedorForm.classList.add('oculto');
    }

    async function cargarIncapacidades() {
        try {
            const params = new URLSearchParams();
            if (filtroBuscar.value.trim() !== '') params.append('buscar', filtroBuscar.value.trim());
            if (filtroEmpleado.value !== '') params.append('empleado_id', filtroEmpleado.value);
            if (filtroTipo.value !== '') params.append('tipo', filtroTipo.value);
            if (filtroEstado.value !== '') params.append('estado', filtroEstado.value);

            const query = params.toString() ? `?${params.toString()}` : '';
            const respuesta = await apiFetch(API_URLS.INCAPACIDADES, `/incapacidades${query}`, {
                method: 'GET'
            });

            listaIncapacidades = respuesta.incapacidades || [];
            renderizarTabla(listaIncapacidades);
        } catch (error) {
            tablaBody.innerHTML = `<tr><td colspan="8" style="text-align:center; color:#b91c1c;">Error al cargar incapacidades: ${error.message}</td></tr>`;
        }
    }

    function renderizarTabla(incapacidades) {
        if (!incapacidades.length) {
            tablaBody.innerHTML = '<tr><td colspan="8" style="text-align:center;">No se encontraron incapacidades registradas.</td></tr>';
            return;
        }

        tablaBody.innerHTML = incapacidades.map(inc => {
            const nombreEmpleado = mapaEmpleados[inc.empleado_id] || `Empleado #${inc.empleado_id}`;
            const tipoTexto = ETIQUETAS_TIPO[inc.tipo] || inc.tipo;
            const badgeClase = (inc.estado === 'aprobada' || inc.estado === 'finalizada')
                ? 'badge-activo'
                : (inc.estado === 'rechazada' ? 'badge-inactivo' : '');

            const opcionesEstado = ESTADOS_FLUJO.map(est =>
                `<option value="${est.valor}" ${inc.estado === est.valor ? 'selected' : ''}>${est.texto}</option>`
            ).join('');

            return `
                <tr>
                    <td>${inc.id}</td>
                    <td><strong>${nombreEmpleado}</strong></td>
                    <td>${tipoTexto}</td>
                    <td>${inc.fecha_inicio}<br><small style="color:#64748b;">al ${inc.fecha_fin}</small></td>
                    <td><strong>${inc.dias_incapacidad} d</strong></td>
                    <td>${inc.diagnostico_general}<br><small style="color:#64748b;">${inc.entidad_medica}</small></td>
                    <td>
                        <select class="select-estado-inc" data-id="${inc.id}" style="padding:0.3rem; border-radius:5px; border:1px solid #cbd5e1;">
                            ${opcionesEstado}
                        </select>
                        <div style="margin-top:4px;"><span class="badge ${badgeClase}">${inc.estado.replace('_', ' ')}</span></div>
                    </td>
                    <td style="white-space:nowrap;">
                        <button type="button" class="btn-sm btn-edit" data-accion="editar" data-id="${inc.id}">Editar</button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    btnNueva.addEventListener('click', async () => {
        await cargarCatalogoEmpleados();
        abrirFormularioCrear();
    });

    btnCancelar.addEventListener('click', cerrarFormulario);

    formIncapacidad.addEventListener('submit', async (e) => {
        e.preventDefault();
        ocultarAlerta();

        const payload = {
            empleado_id: Number(selectEmpleado.value),
            tipo: selectTipo.value,
            fecha_inicio: inputFechaInicio.value,
            fecha_fin: inputFechaFin.value,
            entidad_medica: inputEntidad.value.trim(),
            diagnostico_general: inputDiagnostico.value.trim(),
            observaciones: inputObservaciones.value.trim()
        };

        const idEditar = inputId.value;
        const esEdicion = idEditar !== '';

        try {
            btnGuardar.disabled = true;
            btnGuardar.textContent = esEdicion ? 'Actualizando...' : 'Guardando...';

            const respuesta = await apiFetch(
                API_URLS.INCAPACIDADES,
                esEdicion ? `/incapacidades/${idEditar}` : '/incapacidades',
                {
                    method: esEdicion ? 'PUT' : 'POST',
                    body: JSON.stringify(payload)
                }
            );

            mostrarAlerta(respuesta.mensaje, 'exito');
            cerrarFormulario();
            await cargarIncapacidades();
        } catch (error) {
            mostrarAlerta(error.message, 'error');
        } finally {
            btnGuardar.disabled = false;
            btnGuardar.textContent = esEdicion ? 'Actualizar Incapacidad' : 'Guardar Incapacidad';
        }
    });

    tablaBody.addEventListener('click', async (e) => {
        const boton = e.target.closest('button[data-accion="editar"]');
        if (!boton) return;

        const id = Number(boton.dataset.id);
        const incapacidad = listaIncapacidades.find(item => Number(item.id) === id);
        if (!incapacidad) return;

        await cargarCatalogoEmpleados();
        abrirFormularioEditar(incapacidad);
    });

    tablaBody.addEventListener('change', async (e) => {
        const select = e.target.closest('select.select-estado-inc');
        if (!select) return;

        const id = Number(select.dataset.id);
        const nuevoEstado = select.value;

        try {
            select.disabled = true;
            const respuesta = await apiFetch(API_URLS.INCAPACIDADES, `/incapacidades/${id}/estado`, {
                method: 'PATCH',
                body: JSON.stringify({ estado: nuevoEstado })
            });
            mostrarAlerta(respuesta.mensaje, 'exito');
            await cargarIncapacidades();
        } catch (error) {
            mostrarAlerta(error.message, 'error');
            await cargarIncapacidades();
        }
    });

    btnFiltrar.addEventListener('click', cargarIncapacidades);
    filtroEmpleado.addEventListener('change', cargarIncapacidades);
    filtroTipo.addEventListener('change', cargarIncapacidades);
    filtroEstado.addEventListener('change', cargarIncapacidades);
    filtroBuscar.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') cargarIncapacidades();
    });

    (async () => {
        await cargarCatalogoEmpleados();
        await cargarIncapacidades();
    })();
});