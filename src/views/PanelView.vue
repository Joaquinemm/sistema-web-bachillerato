<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { etiquetaRol } from '@/utils/roles'

const auth = useAuthStore()

const MODULOS = {
  representante: [
    {
      icon: 'mdi-account-plus',
      title: 'Nueva inscripción',
      description:
        'Crea la inscripción de uno de tus estudiantes registrados.',
      to: '/app/representante/inscripciones',
    },
    {
      icon: 'mdi-account-group',
      title: 'Mis estudiantes',
      description:
        'Consulta y administra los estudiantes asociados a tu representación.',
      to: '/app/representante/estudiantes',
    },
    {
      icon: 'mdi-file-document-multiple',
      title: 'Documentos',
      description:
        'Carga y reemplaza los documentos requeridos para cada inscripción.',
      to: '/app/representante/inscripciones',
    },
  ],
  validador: [
    {
      icon: 'mdi-clipboard-check',
      title: 'Inscripciones pendientes',
      description:
        'Revisa inscripciones con aprobación académica y valida documentos.',
      to: '/app/validador/inscripciones',
    },
    {
      icon: 'mdi-shuffle-variant',
      title: 'Sorteo de sección',
      description:
        'Asigna una sección aleatoria respetando la capacidad disponible.',
      to: '/app/validador/inscripciones',
    },
  ],
  coordinador: [
    {
      icon: 'mdi-school-outline',
      title: 'Revisión académica',
      description:
        'Aprueba o rechaza la elegibilidad académica de las inscripciones.',
      to: '/app/coordinador/revision',
    },
    {
      icon: 'mdi-seat',
      title: 'Secciones y cupos',
      description:
        'Consulta la ocupación de las secciones y cambia estudiantes de sección.',
      to: '/app/coordinador/secciones',
    },
  ],
  administrador: [
    {
      icon: 'mdi-calendar-cog',
      title: 'Períodos y ventanas',
      description:
        'Configura el período activo, la ventana ordinaria y la ventana de emergencia.',
      to: '/app/administrador/periodos',
    },
    {
      icon: 'mdi-account-cog',
      title: 'Usuarios y roles',
      description:
        'Administra usuarios, roles y estados de acceso.',
      to: '/app/administrador/usuarios',
    },
    {
      icon: 'mdi-seat',
      title: 'Secciones y cupos',
      description:
        'Genera las secciones A–E y supervisa la ocupación.',
      to: '/app/administrador/secciones',
    },
  ],
}

const modulos = computed(() => MODULOS[auth.rol] ?? [])

const saludo = computed(() => {
  const hora = new Date().getHours()

  if (hora < 12) return 'Buenos días'
  if (hora < 18) return 'Buenas tardes'
  return 'Buenas noches'
})
</script>

<template>
  <v-container class="py-6">
    <v-row class="mb-2">
      <v-col cols="12">
        <div
          class="d-flex flex-wrap align-center justify-space-between ga-3"
        >
          <div>
            <h1 class="text-h5 font-weight-bold">
              {{ saludo }}, {{ auth.nombreCompleto || 'usuario' }}
            </h1>
            <p class="text-body-2 text-medium-emphasis mt-1">
              Panel de {{ etiquetaRol(auth.rol).toLowerCase() }}
            </p>
          </div>

          <v-chip
            color="primary"
            prepend-icon="mdi-shield-account"
            size="large"
            variant="tonal"
          >
            {{ etiquetaRol(auth.rol) }}
          </v-chip>
        </div>
      </v-col>
    </v-row>

    <v-alert
      class="mb-6"
      type="info"
      variant="tonal"
    >
      <template v-if="auth.rol === 'administrador'">
        Sprint 2 completado: ya puedes configurar períodos, ventanas de
        inscripción, secciones y usuarios.
      </template>
      <template v-else-if="auth.rol === 'representante'">
        Sprint 4 completado: registra estudiantes, crea inscripciones y
        sube documentos (PDF/JPG/PNG ≤5 MB) desde el detalle de cada inscripción.
      </template>
      <template v-else-if="auth.rol === 'validador'">
        Sprint 5 completado: revisa inscripciones pendientes, valida documentos
        y asigna secciones por sorteo o manual.
      </template>
      <template v-else-if="auth.rol === 'coordinador'">
        Sprint 5 completado: aprueba/rechaza revisión académica y gestiona
        cambios de sección con control de cupo.
      </template>
      <template v-else>
        Sprint 1 completado: autenticación por cédula, sesión, recuperación y
        navegación por roles. Los módulos de abajo se habilitarán en los
        siguientes sprints.
      </template>
    </v-alert>

    <v-row v-if="modulos.length">
      <v-col
        v-for="modulo in modulos"
        :key="modulo.title"
        cols="12"
        md="6"
        lg="4"
      >
        <v-card
          class="h-100 d-flex flex-column"
          rounded="lg"
          variant="outlined"
        >
          <v-card-item>
            <template #prepend>
              <v-avatar
                color="primary"
                variant="tonal"
              >
                <v-icon>{{ modulo.icon }}</v-icon>
              </v-avatar>
            </template>

            <v-card-title class="text-body-1 font-weight-bold">
              {{ modulo.title }}
            </v-card-title>
          </v-card-item>

          <v-card-text class="flex-grow-1 text-body-2 text-medium-emphasis">
            {{ modulo.description }}
          </v-card-text>

          <v-card-actions class="px-4 pb-4">
            <v-btn
              v-if="modulo.to"
              append-icon="mdi-arrow-right"
              color="primary"
              size="small"
              :to="modulo.to"
              variant="tonal"
            >
              Abrir
            </v-btn>

            <v-chip
              v-else
              color="grey"
              size="small"
              variant="tonal"
            >
              {{ modulo.sprint }}
            </v-chip>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <v-alert
      v-else
      type="warning"
      variant="tonal"
    >
      No hay módulos configurados para este rol.
    </v-alert>
  </v-container>
</template>
