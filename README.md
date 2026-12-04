# Sistema de Inscripción de Bachillerato

Aplicación web para gestionar la inscripción de estudiantes de bachillerato, con asignación aleatoria de secciones y control de cupos.

## Tecnologías

- Vue 3 con Composition API y `<script setup>`
- Vite
- Vue Router
- Pinia
- Vuetify 3
- Supabase: PostgreSQL, Auth, Storage y Edge Functions
- jsPDF y jspdf-autotable
- Vitest, Vue Test Utils y ESLint

## Requisitos

- Node.js 20 o superior
- npm 10 o superior
- Un proyecto de Supabase configurado
- Edge Functions `login-cedula`, `recuperar-representante` y `admin-usuarios` desplegadas

## Configuración local

1. Instala dependencias:

```bash
npm install
```

2. Copia el archivo de ejemplo y completa las credenciales:

```bash
copy .env.example .env.local
```

En Linux/macOS:

```bash
cp .env.example .env.local
```

3. Edita `.env.local`:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu_anon_key
```

Usa únicamente la clave `anon public`. La clave `service_role` nunca debe ir al frontend.

4. Ejecuta el servidor:

```bash
npm run dev
```

## Scripts

```bash
npm run dev       # Servidor de desarrollo
npm run build     # Build de producción
npm run preview   # Previsualizar el build
npm run test      # Pruebas en modo watch
npm run test:run  # Pruebas una sola vez
npm run lint      # Linter
```

## Edge Functions

Las funciones están en `supabase/functions`:

- `login-cedula`
- `recuperar-representante`
- `admin-usuarios`
- `subir-documento`
- `url-documento`

Instrucciones de despliegue en [`supabase/functions/README.md`](supabase/functions/README.md).

## Primer administrador

`public.usuarios.id` no tiene valor por defecto a propósito: debe ser el mismo UUID que `auth.users.id`. El usuario se crea primero en Auth y el trigger `handle_new_user` copia el id y los metadatos hacia `public.usuarios`. No insertes directamente en `public.usuarios` ni en `auth.users`.

### Opción recomendada: Admin API

1. Obtén la clave `service_role` en **Project Settings → API**. No la pongas en `.env.local` ni en el frontend.
2. Crea el usuario con la Admin API. En PowerShell:

```powershell
$SUPABASE_URL = "https://tu-proyecto.supabase.co"
$SERVICE_ROLE = "TU_SERVICE_ROLE"

$body = @{
  email = "admin@ejemplo.com"
  password = "UnaPasswordSegura123!"
  email_confirm = $true
  user_metadata = @{
    cedula = "12345678"
    nombres = "Nombre"
    apellidos = "Apellido"
    telefono = "04141234567"
  }
} | ConvertTo-Json -Depth 5

Invoke-RestMethod -Method Post `
  -Uri "$SUPABASE_URL/auth/v1/admin/users" `
  -Headers @{ apikey = $SERVICE_ROLE; Authorization = "Bearer $SERVICE_ROLE" } `
  -ContentType "application/json" -Body $body
```

La Admin API genera el UUID automáticamente. El trigger crea el perfil con `rol = 'representante'`.

3. Verifica el perfil y promuévelo a administrador:

```sql
do $$
begin
  perform set_config('app.admin', 'on', true);

  update public.usuarios
  set rol = 'administrador',
      activo = true
  where correo = 'admin@ejemplo.com';
end
$$;
```

El `set_config` es necesario porque `trg_proteger_usuario` bloquea cambios de `rol`, `cedula`, `activo` y `correo` sin esa marca.

### Si el dashboard muestra User Metadata

También puedes usar **Authentication → Users → Add user** y llenar el JSON de **User Metadata** con `cedula`, `nombres`, `apellidos` y `telefono`. Si el formulario no muestra ese campo, usa la Admin API.

> El registro público (`disable_signup`) está habilitado por defecto. Desactívalo en **Authentication → Providers → Email** cuando ya no necesites crear cuentas desde el cliente; los administradores pueden seguir creando usuarios con la Admin API.

## Auto-registro de representantes

Los representantes pueden crear su propia cuenta sin intervención del administrador:

1. Accede a `/registro` (enlace "Crear cuenta" en la pantalla de login).
2. Completa: cédula, nombres, apellidos, teléfono (opcional), correo y contraseña.
3. El sistema crea el usuario en Supabase Auth con los metadatos (`cedula`, `nombres`, `apellidos`, `telefono`).
4. El trigger `handle_new_user` crea automáticamente el perfil en `public.usuarios` con `rol = 'representante'`.
5. Supabase envía un correo de confirmación. Tras confirmar, el representante inicia sesión con su cédula y contraseña en `/login`.

> **Importante**: Habilita **Enable email confirmations** en *Authentication → Providers → Email* para que el flujo de confirmación funcione. Si usas `mailer_autoconfirm = true` en desarrollo, el usuario queda confirmado al instante.

## Estructura

```text
src/
  layouts/      Layout principal con navegación
  lib/          Cliente de Supabase
  router/       Rutas y guards por rol
  stores/       Estado de autenticación, académico, estudiantes e inscripciones
  utils/        Utilidades compartidas (fechas, errores, roles, cédula, inscripciones)
  views/        Vistas de login, recuperación, paneles, administración y representante
  App.vue       Componente raíz
  main.js       Punto de entrada
  style.css     Estilos globales

supabase/
  functions/    Edge Functions de autenticación y gestión de usuarios
```

## Estado actual

- Sprint 0 completado: scaffold, dependencias, Vuetify, Pinia, Supabase, router, ESLint y Vitest.
- Sprint 1 completado:
  - Login por cédula mediante Edge Function.
  - Store de autenticación.
  - Sesión persistente y cierre de sesión.
  - Guards por rol.
  - Layout principal.
  - Paneles iniciales por rol.
  - Recuperación de contraseña para representantes.
  - Recuperación por correo para validador, coordinador y administrador.
  - Pantalla de nueva contraseña para enlaces de recuperación.
- Sprint 2 completado:
  - CRUD de períodos académicos y activación exclusiva.
  - Ventana de inscripción ordinaria editable.
  - Ventana de emergencia de 24 a 72 horas con motivo obligatorio.
  - Generación de secciones A–E por año y supervisión de cupos.
  - Edición de la capacidad de cada sección.
  - Gestión de usuarios: creación, roles, activación y restablecimiento de contraseña.
- Sprint 3 completado:
  - Registro de estudiantes asociados al representante (CRUD completo).
  - Creación de inscripciones en estado borrador con año, tipo de ingreso y colegio anterior.
  - Actualización de datos académicos de la inscripción (solo en borrador u observada).
  - Envío de inscripción a revisión con validación de documentos obligatorios según año y tipo de ingreso.
  - Detalle de inscripción con estados, historial de cambios y lista de documentos requeridos.
  - Validación de documentos: cédula y partida de nacimiento del estudiante, cédula y foto del representante, foto del estudiante, constancia de primaria (solo 1er año), notas del colegio anterior (nuevo ingreso 2do año en adelante).
- Sprint 4 completado:
  - Subida de documentos (PDF, JPEG, PNG ≤ 5 MB) desde el detalle de inscripción.
  - Validación MIME, tamaño, SHA-256 y versionado incremental automático.
  - Reemplazo de documentos con historial de versiones (v1, v2, ...).
  - Descarga vía URLs firmadas (1 hora) generadas por Edge Function.
  - Validación de aplicabilidad por año y tipo de ingreso (constancia primaria solo 1er año, notas colegio anterior solo nuevo ingreso 2do+).
  - Bloqueo en estados no editables (pendiente, inscrito, anulada).
  - Edge Functions: `subir-documento` (FormData + Storage + RPC) y `url-documento` (signed URL).
- Sprint 5 completado:
  - **Validador**: lista de inscripciones pendientes con filtros, detalle con documentos, validación (asigna sección aleatoria vía sorteo), observación con motivo, asignación manual de sección con control de cupo.
  - **Coordinador**: revisión académica (aprobar/rechazar con motivo ≥10 chars), cambio de sección para inscripciones ya inscritas con control de cupo y motivo, panel de secciones y cupos por año con ocupación visual.
  - Store unificado `validador` con RPCs: `asignar_seccion_aleatoria`, `observar_inscripcion`, `aprobar_academico`, `rechazar_academico`, `cambiar_seccion`, `obtenerSeccionesDisponibles`.
  - Vistas: `InscripcionesPendientesView`, `SorteoSeccionView` (validador); `RevisionAcademicaView`, `CambioSeccionView`, `SeccionesCuposView` (coordinador).
  - Menú lateral y Panel actualizados para ambos roles.
- Sprint 6 completado:
  - **Reenvío de inscripciones observadas**: el representante puede corregir y reenviar a revisión (valida documentos obligatorios).
  - **Anulación de inscripciones**: validador/coordinador/admin pueden anular con motivo ≥10 chars (restaura cupos, solo admin anula inscritos).
  - **Generación de PDFs** (jsPDF + jspdf-autotable):
    - **Comprobante de inscripción**: datos del estudiante, inscripción, período, sección, representante, código.
    - **Carné de estudiante** (formato tarjeta CR80): foto placeholder, datos personales, período, sección, código.
  - **Descarga de PDFs** integrada en el detalle de inscripción (botones visibles según estado/rol).
  - **RPCs**: `reenviar_inscripcion`, `anular_inscripcion`, `obtener_datos_comprobante`, `obtener_datos_carnet`.
  - **Anulación** disponible en listas de validador y coordinador (menú contextual).
  - **Botones PDF** en detalle de inscripción (comprobante si tiene código, carné solo si estado = inscrito).
- Sprint 7 pendiente: notificaciones por correo/push, dashboard analítico y reportes.
