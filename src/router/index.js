import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/RoleHomeView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/registro',
      name: 'registro',
      component: () => import('@/views/RegisterView.vue'),
      meta: { public: true },
    },
    {
      path: '/recuperar',
      name: 'recuperar',
      component: () => import('@/views/ForgotPasswordView.vue'),
      meta: { public: true },
    },
    {
      path: '/restablecer',
      name: 'restablecer',
      component: () => import('@/views/ResetPasswordView.vue'),
      meta: { public: true },
    },
    {
      path: '/app',
      component: () => import('@/layouts/AppLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          redirect: '/',
        },
        {
          path: 'representante',
          name: 'panel-representante',
          component: () => import('@/views/PanelView.vue'),
          meta: { roles: ['representante'] },
        },
        {
          path: 'representante/estudiantes',
          name: 'representante-estudiantes',
          component: () => import('@/views/representante/EstudiantesView.vue'),
          meta: { roles: ['representante'] },
        },
        {
          path: 'representante/inscripciones',
          name: 'representante-inscripciones',
          component: () =>
            import('@/views/representante/InscripcionesView.vue'),
          meta: { roles: ['representante'] },
        },
        {
          path: 'representante/inscripciones/:inscripcionId',
          name: 'representante-inscripcion',
          component: () =>
            import('@/views/representante/InscripcionDetalleView.vue'),
          meta: { roles: ['representante'] },
        },
        {
          path: 'validador',
          name: 'panel-validador',
          component: () => import('@/views/PanelView.vue'),
          meta: { roles: ['validador'] },
        },
        {
          path: 'coordinador',
          name: 'panel-coordinador',
          component: () => import('@/views/PanelView.vue'),
          meta: { roles: ['coordinador'] },
        },
        {
          path: 'administrador',
          name: 'panel-administrador',
          component: () => import('@/views/PanelView.vue'),
          meta: { roles: ['administrador'] },
        },
        {
          path: 'administrador/periodos',
          name: 'admin-periodos',
          component: () => import('@/views/admin/PeriodosView.vue'),
          meta: { roles: ['administrador'] },
        },
        {
          path: 'administrador/periodos/:periodoId/ventanas',
          name: 'admin-ventanas',
          component: () => import('@/views/admin/VentanasView.vue'),
          meta: { roles: ['administrador'] },
        },
        {
          path: 'administrador/secciones',
          name: 'admin-secciones',
          component: () => import('@/views/admin/SeccionesView.vue'),
          meta: { roles: ['administrador'] },
        },
        {
          path: 'administrador/usuarios',
          name: 'admin-usuarios',
          component: () => import('@/views/admin/UsuariosView.vue'),
          meta: { roles: ['administrador'] },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { public: true },
    },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (!auth.inicializado) {
    await auth.inicializar()
  }

  const requiereAuth = to.matched.some(
    (registro) => registro.meta.requiresAuth,
  )

  if (to.name === 'login' && auth.estaAutenticado) {
    return auth.rutaInicio
  }

  if (requiereAuth && !auth.estaAutenticado) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  if (to.meta.roles && !to.meta.roles.includes(auth.rol)) {
    return auth.estaAutenticado ? auth.rutaInicio : { name: 'login' }
  }

  return true
})

export default router
