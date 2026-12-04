<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useValidadorStore } from '@/stores/validador'
import {
  colorEstadoAcademico,
  colorEstadoInscripcion,
  etiquetaEstadoAcademico,
  etiquetaEstadoInscripcion,
  etiquetaAnio,
  etiquetaTipoIngreso,
} from '@/utils/inscripciones'

const route = useRoute()
const router = useRouter()
const validadorStore = useValidadorStore()

const error = ref('')
const exito = ref('')
const secciones = ref([])
const seccionManual = ref(null)

const inscripcion = computed(() => validadorStore.actual)
const inscripcionId = computed(() => route.params.inscripcionId)

async function cargar() {
  error.value = ''
  exito.value = ''

  try {
    await validadorStore.cargarDetalle(inscripcionId.value)
    if (inscripcion.value) {
      secciones.value = await validadorStore.obtenerSeccionesDisponibles(
        inscripcion.value.periodo_id,
        inscripcion.value.anio_escolar,
      )
    }
  } catch (e) {
    error.value = e.message
  }
}

async function cambiarSeccion(seccionId) {
  error.value = ''
  exito.value = ''

  const motivo = prompt('Motivo del cambio de sección (mín. 10 caracteres):')
  if (!motivo || motivo.trim().length < 10) {
    error.value = 'El motivo es obligatorio (mínimo 10 caracteres).'
    return
  }

  try {
    await validadorStore.cambiarSeccion(inscripcionId.value, seccionId, motivo.trim())
    exito.value = 'Sección cambiada correctamente.'
    await cargar()
  } catch (e) {
    error.value = e.message
  }
}

function volver() {
  router.push({ name: 'coordinador-secciones' })
}

onMounted(cargar)
</script>

<template>
  <v-container class="py-6">
    <v-btn class="mb-4" prepend-icon="mdi-arrow-left" variant="text" @click="volver">
      Volver a secciones y cupos
    </v-btn>

    <v-alert v-if="error" class="mb-4" closable type="error" variant="tonal" @click:close="error = ''">
      {{ error }}
    </v-alert>
    <v-alert v-if="exito" class="mb-4" closable type="success" variant="tonal" @click:close="exito = ''">
      {{ exito }}
    </v-alert>

    <div v-if="validadorStore.cargandoDetalle && !inscripcion" class="d-flex justify-center py-12">
      <v-progress-circular color="primary" indeterminate size="48" />
    </div>

    <template v-else-if="inscripcion">
      <div class="d-flex flex-wrap align-start justify-space-between ga-3 mb-6">
        <div>
          <h1 class="text-h5 font-weight-bold">
            Cambio de sección
          </h1>
          <p class="text-body-2 text-medium-emphasis mt-1">
            {{ inscripcion.estudiante?.nombres }} {{ inscripcion.estudiante?.apellidos }} ·
            C.I. {{ inscripcion.estudiante?.cedula }} ·
            {{ etiquetaAnio(inscripcion.anio_escolar) }} ·
            {{ etiquetaTipoIngreso(inscripcion.tipo_ingreso) }}
          </p>
        </div>
        <div class="d-flex flex-wrap ga-2">
          <v-chip :color="colorEstadoInscripcion(inscripcion.estado)" size="large" variant="tonal">
            {{ etiquetaEstadoInscripcion(inscripcion.estado) }}
          </v-chip>
          <v-chip :color="colorEstadoAcademico(inscripcion.estado_academico)" size="large" variant="tonal">
            {{ etiquetaEstadoAcademico(inscripcion.estado_academico) }}
          </v-chip>
        </div>
      </div>

      <v-alert v-if="inscripcion.estado !== 'inscrito'" type="warning" variant="tonal">
        Solo se puede cambiar sección a inscripciones <strong>ya aceptadas (estado: inscrito)</strong>.
      </v-alert>

      <v-row>
        <v-col cols="12" lg="7">
          <v-card class="mb-4" variant="outlined">
            <v-card-title class="text-body-1 font-weight-bold">
              Sección actual
            </v-card-title>
            <v-card-text>
              <v-chip
                v-if="inscripcion.seccion"
                color="primary"
                prepend-icon="mdi-seat"
                size="large"
                variant="tonal"
              >
                Sección {{ inscripcion.seccion.letra }}
              </v-chip>
              <p v-else class="text-body-2 text-medium-emphasis"> Sin sección asignada </p>
            </v-card-text>
          </v-card>
        </v-col>

        <v-col cols="12" lg="5">
          <v-card class="mb-4" variant="outlined">
            <v-card-title class="text-body-1 font-weight-bold">
              Nueva sección
            </v-card-title>
            <v-card-text>
              <v-select
                v-model="seccionManual"
                :items="secciones.map(s => ({ title: `Sección ${s.letra} · Cupo: ${s.disponibles}/${s.capacidad} (${s.ocupacion.toFixed(1)}%)`, value: s.id }))"
                label="Seleccionar sección"
                variant="outlined"
                hide-details
              />
              <p class="text-caption text-medium-emphasis mt-2">
                Requiere motivo (mín. 10 caracteres). Solo secciones con cupo disponible.
              </p>
              <v-btn
                v-if="seccionManual"
                color="primary"
                :loading="validadorStore.guardando"
                class="mt-3"
                @click="cambiarSeccion(seccionManual)"
              >
                Cambiar a esta sección
              </v-btn>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

      <v-card v-if="secciones.length > 0" variant="outlined">
        <v-card-title class="text-body-1 font-weight-bold">
          Secciones disponibles ({{ inscripcion.anio_escolar }}° año)
        </v-card-title>
        <v-card-text>
          <div class="overflow-x-auto">
            <v-table class="text-no-wrap">
              <thead>
                <tr>
                  <th class="text-left"> Sección </th>
                  <th class="text-left"> Capacidad </th>
                  <th class="text-left"> Inscritos </th>
                  <th class="text-left"> Disponibles </th>
                  <th class="text-left"> Ocupación </th>
                  <th class="text-right"> Acción </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="s in secciones" :key="s.id">
                  <td> {{ s.letra }} </td>
                  <td> {{ s.capacidad }} </td>
                  <td> {{ s.inscritos }} </td>
                  <td> {{ s.disponibles }} </td>
                  <td>
                    <v-progress-linear :value="s.ocupacion" :color="s.ocupacion >= 100 ? 'error' : s.ocupacion >= 80 ? 'warning' : 'success'" height="6" />
                  </td>
                  <td class="text-right">
                    <v-btn
                      v-if="s.disponibles > 0 && s.id !== inscripcion.seccion_id"
                      size="x-small"
                      variant="text"
                      @click="cambiarSeccion(s.id)"
                    >
                      Cambiar aquí
                    </v-btn>
                    <v-chip v-else-if="s.id === inscripcion.seccion_id" color="primary" size="x-small"> Actual </v-chip>
                    <v-chip v-else color="grey" size="x-small"> Lleno </v-chip>
                  </td>
                </tr>
              </tbody>
            </v-table>
          </div>
        </v-card-text>
      </v-card>
    </template>

    <v-alert v-else type="warning" variant="tonal"> No se encontró la inscripción. </v-alert>
  </v-container>
</template>