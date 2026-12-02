# Frontend - Sistema de Gestión de Incapacidades Médicas

Interfaz web desarrollada con **HTML5, CSS3 y JavaScript Vanilla (ES6+)** sin frameworks externos, diseñada para consumir de forma independiente los cuatro microservicios REST del sistema mediante la API `fetch`.

## Arquitectura y Conexión con Microservicios

El frontend se comunica directamente con cada servicio según el módulo activo en el panel de gestión, enviando el token de sesión en la cabecera `Authorization: Bearer <token>`:

| Módulo en Interfaz | Microservicio Destino | URL Base | Archivo JS |
| :--- | :--- | :--- | :--- |
| Inicio y Cierre de Sesión | `ms-auth` | `http://localhost:8001` | `js/auth.js` |
| Gestión de Empleados | `ms-empleados` | `http://localhost:8002` | `js/empleados.js` |
| Incapacidades Médicas | `ms-incapacidades` | `http://localhost:8003` | `js/incapacidades.js` |
| Seguimiento y Trazabilidad | `ms-seguimiento` | `http://localhost:8004` | `js/seguimiento.js` |

## Estructura del Proyecto

```text
frontend-incapacidades/
├── index.html              # Pantalla de inicio de sesión
├── pages/
│   └── dashboard.html      # Panel principal con navegación por módulos
├── css/
│   └── styles.css          # Estilos responsivos, tarjetas, tablas e insignias
├── js/
│   ├── config.js           # URLs base de los microservicios y helper apiFetch()
│   ├── ui.js               # Manejo de alertas globales y cambio de pestañas
│   ├── auth.js             # Validación de sesión activa, login y logout
│   ├── empleados.js        # CRUD, búsqueda y cambio de estado de empleados
│   ├── incapacidades.js    # Registro, cálculo de días, edición y cambio de estado
│   └── seguimiento.js      # Historial cronológico y sincronización de estados
└── README.md