<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useEstudiantesStore } from '@/stores/estudiantes'
import { normalizarCedula } from '@/utils/cedula'
import { formatearFecha } from '@/utils/fechas'

const router = useRouter()
const estudiantesStore = useEstudiantesStore()

const error = ref('')
const exito = ref('')
const dialogo = ref(false)
const editando = ref(null)
const confirmarEliminar = ref(null)

const form = reactive({
  cedula: '',
  nombres: '',
  apellidos: '',
  fecha_nacimiento: '',
  sexo: null,
  lugar_nacimiento: '',
  direccion: '',
  telefono: '',
})

const opcionesSexo = [
  { title: 'Femenino', value: 'F' },
  { title: 'Masculino', value: 'M' },
]

const tituloDialogo = computed(() =>
  editando.value ? 'Editar estudiante' : 'Nuevo estudiante',
)

const formValido = computed({
  get() {
    const cedula = normalizarCedula(form.cedula)
    const anio = form.fecha_nacimiento
      ? new Date(form.fecha_nacimiento).getFullYear()
      : 0

    return (
      /^[0-9]{5,10}$/.test(cedula) &&
      form.nombres.trim().length > 0 &&
      form.apellidos.trim().length > 0 &&
      Boolean(form.fecha_nacimiento) &&
      anio > 1950 &&
      ['M', 'F'].includes(form.sexo)
    )
  },
})

function limpiarMensajes() {
  error.value = ''
  exito.value = ''
}

function iniciales(estudiante) {
  const nombres = estudiante.nombres?.split(' ') ?? []
  const apellidos = estudiante.apellidos?.split(' ') ?? []

  return `${nombres[0]?.[0] ?? ''}${apellidos[0]?.[0] ?? ''}`.toUpperCase()
}

function edad(estudiante) {
  if (!estudiante.fecha_nacimiento) return ''

  const nacimiento = new Date(estudiante.fecha_nacimiento)
  const ahora = new Date()
  let anios = ahora.getFullYear() - nacimiento.getFullYear()
  const mes = ahora.getMonth() - nacimiento.getMonth()

  if (mes < 0 || (mes === 0 && ahora.getDate() < nacimiento.getDate())) {
    anios -= 1
  }

  return `${anios} años`
}

function limpiarForm() {
  form.cedula = ''
  form.nombres = ''
  form.apellidos = ''
  form.fecha_nacimiento = ''
  form.sexo = null
  form.lugar_nacimiento = ''
  form.direccion = ''
  form.telefono = ''
}

function abrirCreacion() {
  limpiarMensajes()
  editando.value = null
  limpiarForm()
  dialogo.value = true
}

function abrirEdicion(estudiante) {
  limpiarMensajes()
  editando.value = estudiante
  form.cedula = estudiante.cedula ?? ''
  form.nombres = estudiante.nombres ?? ''
  form.apellidos = estudiante.apellidos ?? ''
  form.fecha_nacimiento = estudiante.fecha_nacimiento ?? ''
  form.sexo = estudiante.sexo ?? null
  form.lugar_nacimiento = estudiante.lugar_nacimiento ?? ''
  form.direccion = estudiante.direccion ?? ''
  form.telefono = estudiante.telefono ?? ''
  dialogo.value = true
}

async function guardar() {
  limpiarMensajes()

  try {
    if (editando.value) {
      await estudiantesStore.actualizar(editando.value.id, form)
      exito.value = 'Datos del estudiante actualizados.'
    } else {
      await estudiantesStore.crear(form)
      exito.value = 'Estudiante registrado correctamente.'
    }

    dialogo.value = false
  } catch (e) {
    error.value = e.message
  }
}

async function eliminar() {
  const estudiante = confirmarEliminar.value
  if (!estudiante) return

  limpiarMensajes()

  try {
    await estudiantesStore.eliminar(estudiante.id)
    exito.value = 'Estudiante eliminado.'
  } catch (e) {
    error.value = e.message
  } finally {
    confirmarEliminar.value = null
  }
}

function irAInscribir(estudiante) {
  router.push({
    name: 'representante-inscripciones',
    query: { estudiante: estudiante.id },
  })
}

onMounted(async () => {
  try {
    await estudiantesStore.cargar()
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
          Mis estudiantes
        </h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          Registra a los estudiantes que representas para iniciar su
          inscripción.
        </p>
      </div>

      <v-btn
        color="primary"
        prepend-icon="mdi-account-plus"
        @click="abrirCreacion"
      >
        Nuevo estudiante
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

    <div
      v-if="estudiantesStore.cargando"
      class="d-flex justify-center py-12"
    >
      <v-progress-circular
        color="primary"
        indeterminate
        size="48"
      />
    </div>

    <v-card
      v-else-if="estudiantesStore.total === 0"
      class="text-center py-12"
      rounded="lg"
      variant="outlined"
    >
      <v-icon
        class="mb-3 text-medium-emphasis"
        size="56"
      >
        mdi-account-school
      </v-icon>
      <div class="text-h6 font-weight-bold">
        Aún no tienes estudiantes registrados
      </div>
      <p class="text-body-2 text-medium-emphasis mt-1 mb-5">
        Agrega a tu primer estudiante para poder crear su inscripción.
      </p>
      <v-btn
        color="primary"
        prepend-icon="mdi-account-plus"
        @click="abrirCreacion"
      >
        Registrar estudiante
      </v-btn>
    </v-card>

    <v-row v-else>
      <v-col
        v-for="estudiante in estudiantesStore.estudiantes"
        :key="estudiante.id"
        cols="12"
        lg="6"
        xl="4"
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
                size="44"
                variant="tonal"
              >
                <span class="text-body-2 font-weight-bold">
                  {{ iniciales(estudiante) }}
                </span>
              </v-avatar>
            </template>

            <v-card-title class="text-body-1 font-weight-bold">
              {{ estudiante.nombres }} {{ estudiante.apellidos }}
            </v-card-title>

            <v-card-subtitle>
              C.I. {{ estudiante.cedula }}
            </v-card-subtitle>
          </v-card-item>

          <v-card-text class="flex-grow-1">
            <v-chip
              class="mr-2 mb-2"
              prepend-icon="mdi-cake-variant"
              size="small"
              variant="tonal"
            >
              {{ edad(estudiante) }}
            </v-chip>

            <v-chip
              class="mr-2 mb-2"
              prepend-icon="mdi-calendar"
              size="small"
              variant="tonal"
            >
              {{ formatearFecha(estudiante.fecha_nacimiento) }}
            </v-chip>

            <v-chip
              v-if="estudiante.telefono"
              class="mr-2 mb-2"
              prepend-icon="mdi-phone"
              size="small"
              variant="tonal"
            >
              {{ estudiante.telefono }}
            </v-chip>
          </v-card-text>

          <v-card-actions class="flex-wrap ga-1 px-4 pb-4">
            <v-btn
              color="primary"
              prepend-icon="mdi-file-document-plus"
              size="small"
              variant="tonal"
              @click="irAInscribir(estudiante)"
            >
              Inscribir
            </v-btn>

            <v-btn
              prepend-icon="mdi-pencil"
              size="small"
              variant="text"
              @click="abrirEdicion(estudiante)"
            >
              Editar
            </v-btn>

            <v-btn
              color="error"
              prepend-icon="mdi-delete"
              size="small"
              variant="text"
              @click="confirmarEliminar = estudiante"
            >
              Eliminar
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog
      v-model="dialogo"
      max-width="720"
      persistent
    >
      <v-card>
        <v-card-title>{{ tituloDialogo }}</v-card-title>

        <v-card-text>
          <v-row>
            <v-col
              cols="12"
              md="6"
            >
              <v-text-field
                v-model="form.cedula"
                label="Cédula del estudiante"
                :maxlength="10"
                prepend-inner-icon="mdi-card-account-details"
                variant="outlined"
              />
            </v-col>

            <v-col
              cols="12"
              md="6"
            >
              <v-select
                v-model="form.sexo"
                :items="opcionesSexo"
                label="Sexo"
                variant="outlined"
              />
            </v-col>

            <v-col
              cols="12"
              md="6"
            >
              <v-text-field
                v-model="form.nombres"
                label="Nombres"
                variant="outlined"
              />
            </v-col>

            <v-col
              cols="12"
              md="6"
            >
              <v-text-field
                v-model="form.apellidos"
                label="Apellidos"
                variant="outlined"
              />
            </v-col>

            <v-col
              cols="12"
              md="6"
            >
              <v-text-field
                v-model="form.fecha_nacimiento"
                label="Fecha de nacimiento"
                type="date"
                variant="outlined"
              />
            </v-col>

            <v-col
              cols="12"
              md="6"
            >
              <v-text-field
                v-model="form.telefono"
                label="Teléfono (opcional)"
                prepend-inner-icon="mdi-phone"
                variant="outlined"
              />
            </v-col>

            <v-col cols="12">
              <v-text-field
                v-model="form.lugar_nacimiento"
                label="Lugar de nacimiento (opcional)"
                variant="outlined"
              />
            </v-col>

            <v-col cols="12">
              <v-text-field
                v-model="form.direccion"
                label="Dirección (opcional)"
                variant="outlined"
              />
            </v-col>
          </v-row>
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
            :loading="estudiantesStore.guardando"
            @click="guardar"
          >
            Guardar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      :model-value="Boolean(confirmarEliminar)"
      max-width="460"
      @update:model-value="confirmarEliminar = null"
    >
      <v-card>
        <v-card-title>Eliminar estudiante</v-card-title>

        <v-card-text>
          ¿Eliminar a
          <strong>
            {{ confirmarEliminar?.nombres }}
            {{ confirmarEliminar?.apellidos }}
          </strong>? Solo se puede eliminar si aún no tiene inscripciones.
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="confirmarEliminar = null"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="error"
            :loading="estudiantesStore.guardando"
            @click="eliminar"
          >
            Eliminar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
