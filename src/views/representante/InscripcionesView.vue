<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAcademicoStore } from '@/stores/academico'
import { useEstudiantesStore } from '@/stores/estudiantes'
import { useInscripcionesStore } from '@/stores/inscripciones'
import { formatearFechaHora } from '@/utils/fechas'
import {
  TIPOS_INGRESO,
  colorEstadoAcademico,
  colorEstadoInscripcion,
  etiquetaAnio,
  etiquetaEstadoAcademico,
  etiquetaEstadoInscripcion,
  etiquetaTipoIngreso,
} from '@/utils/inscripciones'

const route = useRoute()
const router = useRouter()
const academico = useAcademicoStore()
const estudiantesStore = useEstudiantesStore()
const inscripcionesStore = useInscripcionesStore()

const error = ref('')
const exito = ref('')
const dialogo = ref(false)

const form = reactive({
  estudianteId: null,
  anioEscolar: 1,
  tipoIngreso: TIPOS_INGRESO.NUEVO_INGRESO,
  colegioAnterior: '',
})

const periodoActivo = computed(() => academico.periodoVigente?.periodo ?? null)
const ultimoAnio = computed(() => Number(periodoActivo.value?.ultimo_anio ?? 5))

const opcionesEstudiante = computed(() =>
  estudiantesStore.estudiantes.map((estudiante) => ({
    title: `${estudiante.nombres} ${estudiante.apellidos} (C.I. ${estudiante.cedula})`,
    value: estudiante.id,
  })),
)

const opcionesAnio = computed(() =>
  Array.from({ length: ultimoAnio.value }, (_, indice) => indice + 1).map(
    (anio) => ({ title: etiquetaAnio(anio), value: anio }),
  ),
)

const opcionesIngreso = [
  { title: 'Nuevo ingreso', value: TIPOS_INGRESO.NUEVO_INGRESO },
  { title: 'Regular', value: TIPOS_INGRESO.REGULAR },
]

const requiereColegio = computed(
  () =>
    form.tipoIngreso === TIPOS_INGRESO.NUEVO_INGRESO &&
    Number(form.anioEscolar) > 1,
)

const formValido = computed(
  () =>
    Boolean(form.estudianteId) &&
    Number(form.anioEscolar) >= 1 &&
    Number(form.anioEscolar) <= ultimoAnio.value &&
    Object.values(TIPOS_INGRESO).includes(form.tipoIngreso) &&
    (!requiereColegio.value || form.colegioAnterior.trim().length >= 3),
)

const puedeCrear = computed(
  () =>
    Boolean(periodoActivo.value) && estudiantesStore.total > 0,
)

function limpiarMensajes() {
  error.value = ''
  exito.value = ''
}

function nombreEstudiante(inscripcion) {
  const estudiante = inscripcion.estudiante
  return estudiante
    ? `${estudiante.nombres} ${estudiante.apellidos}`
    : 'Estudiante'
}

function abrirCreacion(estudianteId = null) {
  limpiarMensajes()
  form.estudianteId = estudianteId
  form.anioEscolar = 1
  form.tipoIngreso = TIPOS_INGRESO.NUEVO_INGRESO
  form.colegioAnterior = ''
  dialogo.value = true
}

async function crear() {
  limpiarMensajes()

  try {
    const inscripcion = await inscripcionesStore.crear({
      estudianteId: form.estudianteId,
      periodoId: periodoActivo.value.id,
      anioEscolar: form.anioEscolar,
      tipoIngreso: form.tipoIngreso,
      colegioAnterior: requiereColegio.value ? form.colegioAnterior : null,
    })

    dialogo.value = false
    exito.value = 'Inscripción creada como borrador.'

    if (inscripcion?.id) {
      router.push({
        name: 'representante-inscripcion',
        params: { inscripcionId: inscripcion.id },
      })
    }
  } catch (e) {
    error.value = e.message
  }
}

function verDetalle(inscripcion) {
  router.push({
    name: 'representante-inscripcion',
    params: { inscripcionId: inscripcion.id },
  })
}

onMounted(async () => {
  try {
    await Promise.all([
      estudiantesStore.cargar(),
      inscripcionesStore.cargar(),
      academico.cargarPeriodoVigente(),
    ])

    const estudianteId = route.query.estudiante

    if (estudianteId && puedeCrear.value) {
      abrirCreacion(String(estudianteId))
    }
  } catch (e) {
    error.value = e.message
  }
})
</script>

<template>
  <v-container class="py-6">
    <div
      class="d-flex flex-wrap align-center justify-space-between ga-3 mb-6"
    >
      <div>
        <h1 class="text-h5 font-weight-bold">
          Mis inscripciones
        </h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          Crea y da seguimiento a las inscripciones de tus estudiantes.
        </p>
      </div>

      <v-btn
        color="primary"
        :disabled="!puedeCrear"
        prepend-icon="mdi-file-document-plus"
        @click="abrirCreacion()"
      >
        Nueva inscripción
      </v-btn>
    </div>

    <v-alert
      v-if="error"
      class="mb-4"
      closable
      type="error"
      variant="tonal"
      @click:close="error = ''"
    >
      {{ error }}
    </v-alert>

    <v-alert
      v-if="exito"
      class="mb-4"
      closable
      type="success"
      variant="tonal"
      @click:close="exito = ''"
    >
      {{ exito }}
    </v-alert>

    <v-alert
      v-if="!periodoActivo"
      class="mb-4"
      density="comfortable"
      type="warning"
      variant="tonal"
    >
      No hay un período académico activo. La creación de inscripciones estará
      disponible cuando el administrador active un período.
    </v-alert>

    <v-alert
      v-else-if="estudiantesStore.total === 0"
      class="mb-4"
      density="comfortable"
      type="info"
      variant="tonal"
    >
      Primero registra un estudiante en
      <router-link :to="{ name: 'representante-estudiantes' }">
        Mis estudiantes
      </router-link>.
    </v-alert>

    <v-alert
      class="mb-6"
      density="comfortable"
      type="info"
      variant="tonal"
    >
      Período activo:
      <strong>{{ periodoActivo?.nombre ?? 'sin período activo' }}</strong>.
      Las inscripciones se crean como borrador y se envían a revisión cuando
      estén listas.
    </v-alert>

    <div
      v-if="inscripcionesStore.cargando"
      class="d-flex justify-center py-12"
    >
      <v-progress-circular
        color="primary"
        indeterminate
        size="48"
      />
    </div>

    <v-card
      v-else-if="inscripcionesStore.total === 0"
      class="text-center py-12"
      rounded="lg"
      variant="outlined"
    >
      <v-icon
        class="mb-3 text-medium-emphasis"
        size="56"
      >
        mdi-file-document-outline
      </v-icon>
      <div class="text-h6 font-weight-bold">
        Aún no tienes inscripciones
      </div>
      <p class="text-body-2 text-medium-emphasis mt-1 mb-5">
        Crea la primera inscripción de un estudiante registrado.
      </p>
      <v-btn
        color="primary"
        :disabled="!puedeCrear"
        prepend-icon="mdi-file-document-plus"
        @click="abrirCreacion()"
      >
        Nueva inscripción
      </v-btn>
    </v-card>

    <v-card
      v-else
      rounded="lg"
      variant="outlined"
    >
      <div class="overflow-x-auto">
        <v-table class="text-no-wrap">
          <thead>
            <tr>
              <th class="text-left">
                Estudiante
              </th>
              <th class="text-left">
                Año
              </th>
              <th class="text-left">
                Ingreso
              </th>
              <th class="text-left">
                Estado
              </th>
              <th class="text-left">
                Creada
              </th>
              <th class="text-right">
                Acciones
              </th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="inscripcion in inscripcionesStore.inscripciones"
              :key="inscripcion.id"
            >
              <td>
                <div class="font-weight-medium">
                  {{ nombreEstudiante(inscripcion) }}
                </div>
                <div class="text-caption text-medium-emphasis">
                  C.I. {{ inscripcion.estudiante?.cedula ?? '—' }}
                </div>
              </td>

              <td>
                {{ etiquetaAnio(inscripcion.anio_escolar) }}
              </td>

              <td>
                {{ etiquetaTipoIngreso(inscripcion.tipo_ingreso) }}
              </td>

              <td>
                <v-chip
                  :color="colorEstadoInscripcion(inscripcion.estado)"
                  size="small"
                  variant="tonal"
                >
                  {{ etiquetaEstadoInscripcion(inscripcion.estado) }}
                </v-chip>

                <v-chip
                  v-if="inscripcion.estado === 'pendiente'"
                  class="ml-2"
                  :color="colorEstadoAcademico(inscripcion.estado_academico)"
                  size="small"
                  variant="text"
                >
                  {{ etiquetaEstadoAcademico(inscripcion.estado_academico) }}
                </v-chip>
              </td>

              <td>
                <span class="text-caption text-medium-emphasis">
                  {{ formatearFechaHora(inscripcion.created_at) }}
                </span>
              </td>

              <td class="text-right">
                <v-btn
                  append-icon="mdi-arrow-right"
                  color="primary"
                  size="small"
                  variant="tonal"
                  @click="verDetalle(inscripcion)"
                >
                  Ver
                </v-btn>
              </td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </v-card>

    <v-dialog
      v-model="dialogo"
      max-width="620"
      persistent
    >
      <v-card>
        <v-card-title>Nueva inscripción</v-card-title>

        <v-card-text>
          <v-alert
            class="mb-4"
            density="compact"
            type="info"
            variant="tonal"
          >
            La inscripción se crea como borrador. Podrás completarla y enviarla
            a revisión más adelante.
          </v-alert>

          <v-select
            v-model="form.estudianteId"
            :items="opcionesEstudiante"
            label="Estudiante"
            variant="outlined"
          />

          <v-row>
            <v-col
              cols="12"
              md="6"
            >
              <v-select
                v-model.number="form.anioEscolar"
                :items="opcionesAnio"
                label="Año escolar a cursar"
                variant="outlined"
              />
            </v-col>

            <v-col
              cols="12"
              md="6"
            >
              <v-select
                v-model="form.tipoIngreso"
                :items="opcionesIngreso"
                label="Tipo de ingreso"
                variant="outlined"
              />
            </v-col>
          </v-row>

          <v-text-field
            v-if="requiereColegio"
            v-model="form.colegioAnterior"
            hint="Obligatorio para nuevo ingreso de 2do año en adelante."
            label="Colegio anterior"
            persistent-hint
            variant="outlined"
          />
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="dialogo = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="primary"
            :disabled="!formValido"
            :loading="inscripcionesStore.guardando"
            @click="crear"
          >
            Crear borrador
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
