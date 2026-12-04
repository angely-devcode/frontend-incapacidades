//Control de inicio, validación y cierre de sesión localStorage

function cerrarSesionYRedirigir() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');

    const rutaLogin = window.location.pathname.includes('/pages/')
        ? '../index.html'
        : 'index.html';

    window.location.replace(rutaLogin);
}

// Bloquea el botón "Atrás" (<) del navegador tras cerrar sesión
window.addEventListener('pageshow', (event) => {
    const enDashboard = document.getElementById('nombre-usuario-activo');
    if (enDashboard) {
        const token = localStorage.getItem('auth_token');
        if (event.persisted || !token) {
            cerrarSesionYRedirigir();
        }
    }
});

document.addEventListener('DOMContentLoaded', async () => {
    const formLogin = document.getElementById('form-login');
    const btnLogout = document.getElementById('btn-logout');
    const nombreUsuarioActivo = document.getElementById('nombre-usuario-activo');

    // --- LÓGICA EN DASHBOARD (Validar sesión activa y cargar datos) ---
    if (nombreUsuarioActivo) {
        const token = localStorage.getItem('auth_token');

        if (!token) {
            cerrarSesionYRedirigir();
            return;
        }

        try {
            const respuesta = await apiFetch(API_URLS.AUTH, '/validar-sesion', {
                method: 'GET'
            });

            if (respuesta && respuesta.usuario) {
                localStorage.setItem('auth_user', JSON.stringify(respuesta.usuario));
                nombreUsuarioActivo.textContent = `${respuesta.usuario.nombre} (${respuesta.usuario.rol})`;
            }
        } catch (error) {
            cerrarSesionYRedirigir();
            return;
        }
    }

    // --- BOTÓN CERRAR SESIÓN ---
    if (btnLogout) {
        btnLogout.addEventListener('click', async () => {
            try {
                btnLogout.disabled = true;
                btnLogout.textContent = 'Saliendo...';

                await apiFetch(API_URLS.AUTH, '/logout', {
                    method: 'POST'
                });
            } catch (error) {
                console.warn('Aviso al cerrar sesión en servidor:', error.message);
            } finally {
                cerrarSesionYRedirigir();
            }
        });
    }

    // --- LÓGICA EN LOGIN ---
    if (formLogin) {
        formLogin.addEventListener('submit', async (e) => {
            e.preventDefault();
            ocultarAlerta();

            const identificador = document.getElementById('identificador').value.trim();
            const contrasena = document.getElementById('contrasena').value;
            const btnLogin = document.getElementById('btn-login');

            if (!identificador || !contrasena) {
                mostrarAlerta('Por favor completa ambos campos para iniciar sesión.', 'error');
                return;
            }

            try {
                btnLogin.disabled = true;
                btnLogin.textContent = 'Verificando...';

                const respuesta = await apiFetch(API_URLS.AUTH, '/login', {
                    method: 'POST',
                    body: JSON.stringify({ identificador, contrasena })
                });

                localStorage.setItem('auth_token', respuesta.token);
                localStorage.setItem('auth_user', JSON.stringify(respuesta.usuario));

                btnLogin.textContent = 'Redirigiendo...';
                mostrarAlerta('Credenciales verificadas. Redirigiendo al panel...', 'exito');

                setTimeout(() => {
                    window.location.replace('pages/dashboard.html');
                }, 1300);
            } catch (error) {
                mostrarAlerta(error.message, 'error');
                btnLogin.disabled = false;
                btnLogin.textContent = 'Iniciar Sesión';
            }
        });
    }
});