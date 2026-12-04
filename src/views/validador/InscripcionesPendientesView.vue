<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useValidadorStore } from '@/stores/validador'
import { formatearFechaHora } from '@/utils/fechas'
import {
  colorEstadoAcademico,
  colorEstadoInscripcion,
  etiquetaEstadoAcademico,
  etiquetaEstadoInscripcion,
  etiquetaAnio,
  etiquetaTipoIngreso,
} from '@/utils/inscripciones'

const router = useRouter()
const validadorStore = useValidadorStore()

const error = ref('')
const exito = ref('')
const filtroEstadoAcademico = ref('aprobado')
const filtroAnio = ref(null)

const opcionesEstadoAcademico = [
  { title: 'Aprobados', value: 'aprobado' },
  { title: 'Pendientes', value: 'pendiente' },
  { title: 'Rechazados', value: 'rechazado' },
]

const opcionesAnio = computed(() => {
  const anios = new Set(validadorStore.inscripciones.map((i) => i.anio_escolar))
  return Array.from(anios).sort((a, b) => a - b).map((a) => ({
    title: etiquetaAnio(a),
    value: a,
  }))
})

const inscripcionesFiltradas = computed(() =>
  validadorStore.inscripciones.filter((i) => {
    if (filtroEstadoAcademico.value && i.estado_academico !== filtroEstadoAcademico.value) return false
    if (filtroAnio.value && i.anio_escolar !== filtroAnio.value) return false
    return true
  }),
)

function limpiarMensajes() {
  error.value = ''
  exito.value = ''
}

async function cargar() {
  limpiarMensajes()
  try {
    await validadorStore.cargar({ estado: 'pendiente', estadoAcademico: filtroEstadoAcademico.value || null })
  } catch (e) {
    error.value = e.message
  }
}

async function verDetalle(inscripcion) {
  router.push({
    name: 'validador-inscripcion',
    params: { inscripcionId: inscripcion.id },
  })
}

async function validar(inscripcion) {
  limpiarMensajes()
  try {
    await validadorStore.validar(inscripcion.id)
    exito.value = 'Inscripción validada y sección asignada.'
    await cargar()
  } catch (e) {
    error.value = e.message
  }
}

async function observar(inscripcion) {
  const motivo = prompt('Motivo de la observación (mín. 10 caracteres):')
  if (!motivo || motivo.trim().length < 10) {
    error.value = 'El motivo es obligatorio (mínimo 10 caracteres).'
    return
  }

  limpiarMensajes()
  try {
    await validadorStore.observar(inscripcion.id, motivo.trim())
    exito.value = 'Inscripción observada. El representante deberá corregir.'
    await cargar()
  } catch (e) {
    error.value = e.message
  }
}

async function anular(inscripcion) {
  const motivo = prompt('Motivo de la anulación (mín. 10 caracteres):')
  if (!motivo || motivo.trim().length < 10) {
    error.value = 'El motivo es obligatorio (mínimo 10 caracteres).'
    return
  }

  if (!confirm('¿Está seguro de anular esta inscripción? Esta acción no se puede deshacer.')) {
    return
  }

  limpiarMensajes()
  try {
    await validadorStore.anular(inscripcion.id, motivo.trim())
    exito.value = 'Inscripción anulada correctamente.'
    await cargar()
  } catch (e) {
    error.value = e.message
  }
}

onMounted(() => {
  cargar()
})

// Observar cambios en filtros
import { watch } from 'vue'
watch([filtroEstadoAcademico, filtroAnio], cargar)
</script>

<template>
  <v-container class="py-6">
    <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-6">
      <div>
        <h1 class="text-h5 font-weight-bold">
          Inscripciones pendientes
        </h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          Revisa documentos y valida o asigna sección.
        </p>
      </div>
    </div>

    <v-alert v-if="error" class="mb-4" closable type="error" variant="tonal" @click:close="error = ''">
      {{ error }}
    </v-alert>
    <v-alert v-if="exito" class="mb-4" closable type="success" variant="tonal" @click:close="exito = ''">
      {{ exito }}
    </v-alert>

    <v-card class="mb-6" variant="outlined">
      <v-card-text>
        <v-row class="ga-4">
          <v-col cols="12" md="4">
            <v-select
              v-model="filtroEstadoAcademico"
              :items="opcionesEstadoAcademico"
              label="Revisión académica"
              variant="outlined"
              hide-details
            />
          </v-col>
          <v-col cols="12" md="4">
            <v-select
              v-model="filtroAnio"
              :items="opcionesAnio"
              label="Año escolar"
              variant="outlined"
              hide-details
            />
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <div v-if="validadorStore.cargando" class="d-flex justify-center py-12">
      <v-progress-circular color="primary" indeterminate size="48" />
    </div>

    <v-card v-else-if="inscripcionesFiltradas.length === 0" class="text-center py-12" variant="outlined">
      <v-icon class="mb-3 text-medium-emphasis" size="56"> mdi-clipboard-search </v-icon>
      <div class="text-h6 font-weight-bold"> No hay inscripciones </div>
      <p class="text-body-2 text-medium-emphasis mt-1"> Ajusta los filtros o no hay inscripciones en ese estado. </p>
    </v-card>

    <v-card v-else variant="outlined">
      <div class="overflow-x-auto">
        <v-table class="text-no-wrap">
          <thead>
            <tr>
              <th class="text-left"> Estudiante </th>
              <th class="text-left"> Año </th>
              <th class="text-left"> Ingreso </th>
              <th class="text-left"> Revisión académica </th>
              <th class="text-left"> Estado </th>
              <th class="text-left"> Creada </th>
              <th class="text-right"> Acciones </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="inscripcion in inscripcionesFiltradas" :key="inscripcion.id">
              <td>
                <div class="font-weight-medium">
                  {{ inscripcion.estudiante?.nombres }} {{ inscripcion.estudiante?.apellidos }}
                </div>
                <div class="text-caption text-medium-emphasis">
                  C.I. {{ inscripcion.estudiante?.cedula ?? '—' }}
                </div>
              </td>
              <td> {{ etiquetaAnio(inscripcion.anio_escolar) }} </td>
              <td> {{ etiquetaTipoIngreso(inscripcion.tipo_ingreso) }} </td>
              <td>
                <v-chip :color="colorEstadoAcademico(inscripcion.estado_academico)" size="small" variant="tonal">
                  {{ etiquetaEstadoAcademico(inscripcion.estado_academico) }}
                </v-chip>
              </td>
              <td>
                <v-chip :color="colorEstadoInscripcion(inscripcion.estado)" size="small" variant="tonal">
                  {{ etiquetaEstadoInscripcion(inscripcion.estado) }}
                </v-chip>
              </td>
              <td>
                <span class="text-caption text-medium-emphasis">
                  {{ formatearFechaHora(inscripcion.created_at) }}
                </span>
              </td>
              <td class="text-right">
                <v-menu location="bottom end">
                  <template #activator="{ props }">
                    <v-btn v-bind="props" icon="mdi-dots-vertical" size="small" variant="text" />
                  </template>
                  <v-list density="compact">
                    <v-list-item
                      prepend-icon="mdi-eye"
                      title="Ver detalle"
                      @click="verDetalle(inscripcion)"
                    />
                    <v-list-item
                      v-if="inscripcion.estado === 'pendiente' && inscripcion.estado_academico === 'aprobado'"
                      prepend-icon="mdi-check-decagram"
                      title="Validar (asignar sección)"
                      @click="validar(inscripcion)"
                    />
                    <v-list-item
                      v-if="inscripcion.estado === 'pendiente'"
                      prepend-icon="mdi-alert-circle-outline"
                      title="Observar"
                      @click="observar(inscripcion)"
                    />
                    <v-list-item
                      v-if="['pendiente', 'observada', 'inscrito'].includes(inscripcion.estado)"
                      prepend-icon="mdi-cancel"
                      title="Anular"
                      @click="anular(inscripcion)"
                    />
                  </v-list>
                </v-menu>
              </td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </v-card>
  </v-container>
</template>