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

## Estructura

```text
src/
  lib/          Cliente de Supabase
  router/       Rutas de la aplicación
  utils/        Utilidades compartidas
  views/        Vistas
  App.vue       Componente raíz
  main.js       Punto de entrada
  style.css     Estilos globales
```

## Estado actual

- Sprint 0 completado: scaffold limpio, dependencias base, Vuetify, Pinia, Supabase, router mínimo, ESLint y Vitest.
- Sprint 1 pendiente: autenticación por cédula, recuperación de contraseña, stores de sesión y guards por rol.
