<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAcademicoStore } from '@/stores/academico'
import { formatearFecha } from '@/utils/fechas'

const academico = useAcademicoStore()
const router = useRouter()

const dialogo = ref(false)
const editando = ref(null)
const confirmarActivacion = ref(null)
const error = ref('')
const exito = ref('')

const form = reactive({
  nombre: '',
  ultimo_anio: 5,
  capacidad_por_seccion: 30,
})

const opcionesAnio = [
  { title: 'Hasta 5° año', value: 5 },
  { title: 'Hasta 6° año', value: 6 },
]

const formValido = computed(() => {
  const capacidad = Number(form.capacidad_por_seccion)

  return (
    form.nombre.trim().length >= 4 &&
    [5, 6].includes(Number(form.ultimo_anio)) &&
    Number.isInteger(capacidad) &&
    capacidad >= 1 &&
    capacidad <= 100
  )
})

const tituloDialogo = computed(() =>
  editando.value ? 'Editar período' : 'Nuevo período',
)

function limpiarMensajes() {
  error.value = ''
  exito.value = ''
}

function abrirCreacion() {
  limpiarMensajes()
  editando.value = null
  form.nombre = ''
  form.ultimo_anio = 5
  form.capacidad_por_seccion = 30
  dialogo.value = true
}

function abrirEdicion(periodo) {
  limpiarMensajes()
  editando.value = periodo
  form.nombre = periodo.nombre
  form.ultimo_anio = Number(periodo.ultimo_anio)
  form.capacidad_por_seccion = Number(periodo.capacidad_por_seccion)
  dialogo.value = true
}

async function guardar() {
  limpiarMensajes()

  try {
    if (editando.value) {
      await academico.actualizarPeriodo(editando.value.id, form)
      exito.value = 'Período actualizado correctamente.'
    } else {
      await academico.crearPeriodo(form)
      exito.value = 'Período creado correctamente.'
    }

    dialogo.value = false
  } catch (e) {
    error.value = e.message
  }
}

async function activar() {
  const periodo = confirmarActivacion.value
  if (!periodo) return

  limpiarMensajes()

  try {
    await academico.activarPeriodo(periodo.id)
    exito.value = `El período ${periodo.nombre} quedó activo.`
  } catch (e) {
    error.value = e.message
  } finally {
    confirmarActivacion.value = null
  }
}

function irAVentanas(periodo) {
  router.push({
    name: 'admin-ventanas',
    params: { periodoId: periodo.id },
  })
}

function irASecciones(periodo) {
  router.push({
    name: 'admin-secciones',
    query: { periodo: periodo.id },
  })
}

onMounted(async () => {
  try {
    await academico.cargarPeriodos()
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
          Períodos académicos
        </h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          Configura el período vigente y las secciones del año escolar.
        </p>
      </div>

      <v-btn
        color="primary"
        prepend-icon="mdi-plus"
        @click="abrirCreacion"
      >
        Nuevo período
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
      class="mb-6"
      density="comfortable"
      type="info"
      variant="tonal"
    >
      Solo un período puede estar activo a la vez. Al activar uno nuevo, el
      anterior se desactiva automáticamente.
    </v-alert>

    <div
      v-if="academico.cargandoPeriodos"
      class="d-flex justify-center py-12"
    >
      <v-progress-circular
        color="primary"
        indeterminate
        size="48"
      />
    </div>

    <v-card
      v-else-if="academico.periodos.length === 0"
      class="text-center py-12"
      rounded="lg"
      variant="outlined"
    >
      <v-icon
        class="mb-3 text-medium-emphasis"
        size="56"
      >
        mdi-calendar-blank
      </v-icon>
      <div class="text-h6 font-weight-bold">
        Aún no hay períodos académicos
      </div>
      <p class="text-body-2 text-medium-emphasis mt-1 mb-5">
        Crea el primer período para habilitar las ventanas de inscripción y las
        secciones.
      </p>
      <v-btn
        color="primary"
        prepend-icon="mdi-plus"
        @click="abrirCreacion"
      >
        Crear período
      </v-btn>
    </v-card>

    <v-row v-else>
      <v-col
        v-for="periodo in academico.periodos"
        :key="periodo.id"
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
                variant="tonal"
              >
                <v-icon>mdi-calendar-range</v-icon>
              </v-avatar>
            </template>

            <v-card-title class="text-body-1 font-weight-bold">
              {{ periodo.nombre }}
            </v-card-title>

            <v-card-subtitle>
              Creado el {{ formatearFecha(periodo.created_at) }}
            </v-card-subtitle>
          </v-card-item>

          <v-card-text class="flex-grow-1">
            <div class="d-flex flex-wrap ga-2">
              <v-chip
                :color="periodo.activo ? 'success' : 'grey'"
                :prepend-icon="
                  periodo.activo ? 'mdi-check-circle' : 'mdi-circle-outline'
                "
                size="small"
                variant="tonal"
              >
                {{ periodo.activo ? 'Activo' : 'Inactivo' }}
              </v-chip>

              <v-chip
                prepend-icon="mdi-school"
                size="small"
                variant="tonal"
              >
                1° a {{ periodo.ultimo_anio }}° año
              </v-chip>

              <v-chip
                prepend-icon="mdi-account-multiple"
                size="small"
                variant="tonal"
              >
                {{ periodo.capacidad_por_seccion }} cupos por sección
              </v-chip>
            </div>
          </v-card-text>

          <v-card-actions class="flex-wrap ga-1 px-4 pb-4">
            <v-btn
              v-if="!periodo.activo"
              color="success"
              prepend-icon="mdi-check"
              size="small"
              variant="tonal"
              @click="confirmarActivacion = periodo"
            >
              Activar
            </v-btn>

            <v-btn
              prepend-icon="mdi-pencil"
              size="small"
              variant="text"
              @click="abrirEdicion(periodo)"
            >
              Editar
            </v-btn>

            <v-btn
              prepend-icon="mdi-calendar-clock"
              size="small"
              variant="text"
              @click="irAVentanas(periodo)"
            >
              Ventanas
            </v-btn>

            <v-btn
              prepend-icon="mdi-seat"
              size="small"
              variant="text"
              @click="irASecciones(periodo)"
            >
              Secciones
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog
      v-model="dialogo"
      max-width="560"
      persistent
    >
      <v-card>
        <v-card-title>{{ tituloDialogo }}</v-card-title>

        <v-card-text>
          <v-alert
            v-if="editando"
            class="mb-4"
            density="compact"
            type="info"
            variant="tonal"
          >
            Si ya generaste secciones, cambiar el último año no elimina las
            secciones existentes.
          </v-alert>

          <v-text-field
            v-model="form.nombre"
            autofocus
            label="Nombre del período"
            placeholder="2026-2027"
            variant="outlined"
          />

          <v-select
            v-model.number="form.ultimo_anio"
            :items="opcionesAnio"
            label="Último año del período"
            variant="outlined"
          />

          <v-text-field
            v-model.number="form.capacidad_por_seccion"
            hint="Entre 1 y 100 estudiantes por sección."
            label="Capacidad por sección"
            max="100"
            min="1"
            persistent-hint
            type="number"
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
            :loading="academico.guardando"
            @click="guardar"
          >
            Guardar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      :model-value="Boolean(confirmarActivacion)"
      max-width="460"
      @update:model-value="confirmarActivacion = null"
    >
      <v-card>
        <v-card-title>Activar período</v-card-title>

        <v-card-text>
          ¿Activar el período
          <strong>{{ confirmarActivacion?.nombre }}</strong>? El período que
          esté activo se desactivará.
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="confirmarActivacion = null"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="success"
            :loading="academico.guardando"
            @click="activar"
          >
            Activar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
