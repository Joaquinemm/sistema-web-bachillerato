<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAcademicoStore } from '@/stores/academico'
import {
  aInputDateTime,
  colorEstadoVentana,
  desdeInputDateTime,
  duracionEntreHoras,
  estadoVentana,
  etiquetaEstadoVentana,
  formatearFechaHora,
  sumarHoras,
} from '@/utils/fechas'

const route = useRoute()
const router = useRouter()
const academico = useAcademicoStore()

const periodoId = computed(() => String(route.params.periodoId ?? ''))
const periodo = ref(null)
const cargando = ref(true)
const error = ref('')
const exito = ref('')
const ahora = ref(new Date())
const editandoOrdinaria = ref(false)

const formOrdinaria = reactive({
  id: null,
  apertura: '',
  cierre: '',
})

const formEmergencia = reactive({
  inicio: '',
  duracion_horas: 48,
  motivo: '',
})

const opcionesDuracion = [24, 36, 48, 60, 72].map((horas) => ({
  title: `${horas} horas`,
  value: horas,
}))

let intervalo = null

const guardando = computed(() => academico.guardando)
const ventanaOrdinaria = computed(() => academico.ventanaOrdinaria)
const ventanaEmergencia = computed(() => academico.ventanaEmergencia)
const estadoOrdinaria = computed(() =>
  estadoVentana(ventanaOrdinaria.value, ahora.value),
)
const estadoEmergencia = computed(() =>
  estadoVentana(ventanaEmergencia.value, ahora.value),
)

const cierreOrdinaria = computed(() => {
  const cierre = ventanaOrdinaria.value?.fecha_cierre
  return cierre ? new Date(cierre) : null
})

const emergenciaValida = computed(() => {
  const inicio = new Date(formEmergencia.inicio)
  const duracion = Number(formEmergencia.duracion_horas)
  const cierre = cierreOrdinaria.value

  if (!periodo.value?.activo) return false
  if (!cierre || Number.isNaN(inicio.getTime())) return false
  if (inicio.getTime() < cierre.getTime()) return false
  if (duracion < 24 || duracion > 72) return false

  return formEmergencia.motivo.trim().length >= 10
})

const cierreEmergenciaPreview = computed(() => {
  if (!formEmergencia.inicio) return ''
  return sumarHoras(formEmergencia.inicio, formEmergencia.duracion_horas)
})

const duracionOrdinaria = computed(() => {
  if (!ventanaOrdinaria.value) return 0
  return duracionEntreHoras(
    ventanaOrdinaria.value.fecha_apertura,
    ventanaOrdinaria.value.fecha_cierre,
  )
})

const ordinariaValida = computed(() => {
  const inicio = new Date(formOrdinaria.apertura)
  const fin = new Date(formOrdinaria.cierre)

  return (
    !Number.isNaN(inicio.getTime()) &&
    !Number.isNaN(fin.getTime()) &&
    fin.getTime() > inicio.getTime()
  )
})

function prepararOrdinaria() {
  const ordinaria = ventanaOrdinaria.value

  if (ordinaria) {
    formOrdinaria.id = ordinaria.id
    formOrdinaria.apertura = aInputDateTime(ordinaria.fecha_apertura)
    formOrdinaria.cierre = aInputDateTime(ordinaria.fecha_cierre)
    editandoOrdinaria.value = false
    return
  }

  const inicio = new Date()
  inicio.setDate(inicio.getDate() + 1)
  inicio.setHours(8, 0, 0, 0)

  formOrdinaria.id = null
  formOrdinaria.apertura = aInputDateTime(inicio)
  formOrdinaria.cierre = sumarHoras(inicio, 24 * 7)
  editandoOrdinaria.value = true
}

function prepararEmergencia() {
  const emergencia = ventanaEmergencia.value
  if (emergencia) return

  const cierre = cierreOrdinaria.value
  const ahora = new Date()
  const sugerido = cierre
    ? new Date(cierre.getTime() + 60 * 60 * 1000)
    : new Date()
  const inicio = sugerido.getTime() < ahora.getTime() ? ahora : sugerido

  formEmergencia.inicio = aInputDateTime(inicio)
  formEmergencia.duracion_horas = 48
  formEmergencia.motivo = ''
}

async function cargar() {
  cargando.value = true
  error.value = ''

  try {
    periodo.value = await academico.obtenerPeriodo(periodoId.value)
    await academico.cargarVentanas(periodoId.value)
    prepararOrdinaria()
    prepararEmergencia()
  } catch (e) {
    error.value = e.message
  } finally {
    cargando.value = false
  }
}

async function guardarOrdinaria() {
  error.value = ''
  exito.value = ''

  if (!ordinariaValida.value) {
    error.value = 'La fecha de cierre debe ser posterior a la apertura.'
    return
  }

  try {
    await academico.guardarVentanaOrdinaria({
      id: formOrdinaria.id,
      periodoId: periodoId.value,
      apertura: desdeInputDateTime(formOrdinaria.apertura),
      cierre: desdeInputDateTime(formOrdinaria.cierre),
    })

    exito.value = 'Ventana ordinaria guardada correctamente.'
    prepararOrdinaria()
    prepararEmergencia()
  } catch (e) {
    error.value = e.message
  }
}

async function crearEmergencia() {
  error.value = ''
  exito.value = ''

  if (!emergenciaValida.value) {
    error.value = 'Revisa las fechas, la duración y el motivo.'
    return
  }

  try {
    await academico.crearVentanaEmergencia({
      periodoId: periodoId.value,
      inicio: desdeInputDateTime(formEmergencia.inicio),
      duracionHoras: formEmergencia.duracion_horas,
      motivo: formEmergencia.motivo,
    })

    exito.value = 'Ventana de emergencia creada correctamente.'
  } catch (e) {
    error.value = e.message
  }
}

function volver() {
  router.push({ name: 'admin-periodos' })
}

onMounted(() => {
  intervalo = setInterval(() => {
    ahora.value = new Date()
  }, 30_000)

  void cargar()
})

onBeforeUnmount(() => {
  if (intervalo) clearInterval(intervalo)
})
</script>

<template>
  <v-container class="py-6">
    <div class="d-flex align-center ga-2 mb-2">
      <v-btn
        icon="mdi-arrow-left"
        variant="text"
        @click="volver"
      />
      <div>
        <h1 class="text-h5 font-weight-bold">
          Ventanas de inscripción
        </h1>
        <p class="text-body-2 text-medium-emphasis">
          {{ periodo?.nombre ?? 'Cargando período...' }}
        </p>
      </div>
    </div>

    <v-alert
      v-if="error"
      class="mb-4 mt-4"
      closable
      type="error"
      variant="tonal"
      @click:close="error = ''"
    >
      {{ error }}
    </v-alert>

    <v-alert
      v-if="exito"
      class="mb-4 mt-4"
      closable
      type="success"
      variant="tonal"
      @click:close="exito = ''"
    >
      {{ exito }}
    </v-alert>

    <div
      v-if="cargando"
      class="d-flex justify-center py-12"
    >
      <v-progress-circular
        color="primary"
        indeterminate
        size="48"
      />
    </div>

    <template v-else>
      <v-alert
        v-if="periodo && !periodo.activo"
        class="mb-4"
        type="warning"
        variant="tonal"
      >
        Este período no está activo. La ventana de emergencia solo se puede
        crear sobre el período activo.
      </v-alert>

      <v-row>
        <v-col
          cols="12"
          lg="6"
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
                  <v-icon>mdi-calendar-start</v-icon>
                </v-avatar>
              </template>

              <v-card-title class="text-body-1 font-weight-bold">
                Ventana ordinaria
              </v-card-title>

              <v-card-subtitle>
                Inscripción regular del período
              </v-card-subtitle>
            </v-card-item>

            <v-card-text class="flex-grow-1">
              <template v-if="ventanaOrdinaria">
                <div class="d-flex flex-wrap ga-2 mb-4">
                  <v-chip
                    :color="colorEstadoVentana(estadoOrdinaria)"
                    size="small"
                    variant="tonal"
                  >
                    {{ etiquetaEstadoVentana(estadoOrdinaria) }}
                  </v-chip>

                  <v-chip
                    v-if="duracionOrdinaria > 0"
                    size="small"
                    variant="tonal"
                  >
                    {{ Math.round(duracionOrdinaria) }} horas de duración
                  </v-chip>
                </div>

                <v-sheet
                  class="pa-4 rounded-lg"
                  color="grey-lighten-4"
                >
                  <div class="text-caption text-medium-emphasis">
                    Apertura
                  </div>
                  <div class="text-body-2 font-weight-medium mb-3">
                    {{ formatearFechaHora(ventanaOrdinaria.fecha_apertura) }}
                  </div>

                  <div class="text-caption text-medium-emphasis">
                    Cierre
                  </div>
                  <div class="text-body-2 font-weight-medium">
                    {{ formatearFechaHora(ventanaOrdinaria.fecha_cierre) }}
                  </div>
                </v-sheet>

                <v-btn
                  v-if="!editandoOrdinaria"
                  class="mt-4"
                  prepend-icon="mdi-pencil"
                  variant="tonal"
                  @click="editandoOrdinaria = true"
                >
                  Editar fechas
                </v-btn>
              </template>

              <template v-if="!ventanaOrdinaria || editandoOrdinaria">
                <v-alert
                  v-if="!ventanaOrdinaria"
                  class="mb-4"
                  density="compact"
                  type="info"
                  variant="tonal"
                >
                  Define el rango en el que los representantes podrán enviar
                  inscripciones.
                </v-alert>

                <v-text-field
                  v-model="formOrdinaria.apertura"
                  label="Fecha y hora de apertura"
                  type="datetime-local"
                  variant="outlined"
                />

                <v-text-field
                  v-model="formOrdinaria.cierre"
                  label="Fecha y hora de cierre"
                  type="datetime-local"
                  variant="outlined"
                />

                <div class="d-flex ga-2">
                  <v-btn
                    color="primary"
                    :disabled="!ordinariaValida"
                    :loading="guardando"
                    prepend-icon="mdi-content-save"
                    @click="guardarOrdinaria"
                  >
                    Guardar ventana
                  </v-btn>

                  <v-btn
                    v-if="ventanaOrdinaria"
                    variant="text"
                    @click="prepararOrdinaria"
                  >
                    Cancelar
                  </v-btn>
                </div>
              </template>
            </v-card-text>
          </v-card>
        </v-col>

        <v-col
          cols="12"
          lg="6"
        >
          <v-card
            class="h-100 d-flex flex-column"
            rounded="lg"
            variant="outlined"
          >
            <v-card-item>
              <template #prepend>
                <v-avatar
                  color="warning"
                  variant="tonal"
                >
                  <v-icon>mdi-alert-decagram</v-icon>
                </v-avatar>
              </template>

              <v-card-title class="text-body-1 font-weight-bold">
                Ventana de emergencia
              </v-card-title>

              <v-card-subtitle>
                Reapertura excepcional después del cierre ordinario
              </v-card-subtitle>
            </v-card-item>

            <v-card-text class="flex-grow-1">
              <template v-if="ventanaEmergencia">
                <div class="d-flex flex-wrap ga-2 mb-4">
                  <v-chip
                    :color="colorEstadoVentana(estadoEmergencia)"
                    size="small"
                    variant="tonal"
                  >
                    {{ etiquetaEstadoVentana(estadoEmergencia) }}
                  </v-chip>

                  <v-chip
                    size="small"
                    variant="tonal"
                  >
                    {{
                      Math.round(
                        duracionEntreHoras(
                          ventanaEmergencia.fecha_apertura,
                          ventanaEmergencia.fecha_cierre,
                        ),
                      )
                    }}
                    horas
                  </v-chip>
                </div>

                <v-sheet
                  class="pa-4 rounded-lg"
                  color="grey-lighten-4"
                >
                  <div class="text-caption text-medium-emphasis">
                    Apertura
                  </div>
                  <div class="text-body-2 font-weight-medium mb-3">
                    {{ formatearFechaHora(ventanaEmergencia.fecha_apertura) }}
                  </div>

                  <div class="text-caption text-medium-emphasis">
                    Cierre
                  </div>
                  <div class="text-body-2 font-weight-medium mb-3">
                    {{ formatearFechaHora(ventanaEmergencia.fecha_cierre) }}
                  </div>

                  <div class="text-caption text-medium-emphasis">
                    Motivo
                  </div>
                  <div class="text-body-2">
                    {{ ventanaEmergencia.motivo }}
                  </div>
                </v-sheet>

                <v-alert
                  class="mt-4"
                  density="compact"
                  type="info"
                  variant="tonal"
                >
                  Solo se permite una ventana de emergencia por período.
                </v-alert>
              </template>

              <template v-else>
                <v-alert
                  v-if="!ventanaOrdinaria"
                  class="mb-4"
                  density="compact"
                  type="warning"
                  variant="tonal"
                >
                  Primero debes guardar la ventana ordinaria.
                </v-alert>

                <v-alert
                  v-else
                  class="mb-4"
                  density="compact"
                  type="info"
                  variant="tonal"
                >
                  La ventana debe durar entre 24 y 72 horas e iniciar después
                  del cierre ordinario. Requiere un motivo de al menos 10
                  caracteres.
                </v-alert>

                <v-text-field
                  v-model="formEmergencia.inicio"
                  :min="aInputDateTime(cierreOrdinaria)"
                  :disabled="!ventanaOrdinaria"
                  label="Inicio de la emergencia"
                  type="datetime-local"
                  variant="outlined"
                />

                <v-select
                  v-model.number="formEmergencia.duracion_horas"
                  :disabled="!ventanaOrdinaria"
                  :items="opcionesDuracion"
                  label="Duración"
                  variant="outlined"
                />

                <v-textarea
                  v-model="formEmergencia.motivo"
                  :disabled="!ventanaOrdinaria"
                  :rules="[
                    (valor) =>
                      valor.trim().length >= 10 ||
                      'Escribe al menos 10 caracteres.',
                  ]"
                  counter="500"
                  label="Motivo de la emergencia"
                  maxlength="500"
                  rows="3"
                  variant="outlined"
                />

                <div
                  v-if="formEmergencia.inicio"
                  class="text-caption text-medium-emphasis mb-4"
                >
                  Cierre estimado:
                  <strong>{{ formatearFechaHora(cierreEmergenciaPreview) }}</strong>
                </div>

                <v-btn
                  color="warning"
                  :disabled="!emergenciaValida"
                  :loading="guardando"
                  prepend-icon="mdi-alert-plus"
                  @click="crearEmergencia"
                >
                  Crear ventana de emergencia
                </v-btn>
              </template>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </template>
  </v-container>
</template>
