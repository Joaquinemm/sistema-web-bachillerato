<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAcademicoStore } from '@/stores/academico'

const LETRAS = ['A', 'B', 'C', 'D', 'E']

const route = useRoute()
const router = useRouter()
const academico = useAcademicoStore()

const periodoId = ref('')
const cargando = ref(true)
const error = ref('')
const exito = ref('')
const confirmarGeneracion = ref(false)
const dialogoCapacidad = ref(false)
const seccionEditando = ref(null)
const nuevaCapacidad = ref(0)

const periodoSeleccionado = computed(
  () =>
    academico.periodos.find((periodo) => periodo.id === periodoId.value) ??
    null,
)

const opcionesPeriodo = computed(() =>
  academico.periodos.map((periodo) => ({
    title: periodo.activo ? `${periodo.nombre} (activo)` : periodo.nombre,
    value: periodo.id,
  })),
)

const matriz = computed(() => {
  if (!periodoSeleccionado.value) return []

  const filas = []
  const ultimoAnio = Number(periodoSeleccionado.value.ultimo_anio)

  for (let anio = 1; anio <= ultimoAnio; anio += 1) {
    filas.push({
      anio,
      celdas: LETRAS.map((letra) => ({
        letra,
        seccion:
          academico.secciones.find(
            (seccion) =>
              Number(seccion.anio_escolar) === anio &&
              seccion.letra === letra,
          ) ?? null,
      })),
    })
  }

  return filas
})

const haySecciones = computed(() => academico.secciones.length > 0)

const totales = computed(() => academico.totalesSecciones)

function irAPeriodos() {
  router.push({ name: 'admin-periodos' })
}

function porcentajeOcupacion(seccion) {
  const capacidad = Number(seccion.capacidad || 0)
  if (capacidad <= 0) return 0

  return Math.min((Number(seccion.inscritos || 0) / capacidad) * 100, 100)
}

function colorOcupacion(seccion) {
  const porcentaje = porcentajeOcupacion(seccion)
  if (porcentaje >= 100) return 'error'
  if (porcentaje >= 80) return 'warning'
  return 'success'
}

function abrirCapacidad(seccion) {
  error.value = ''
  exito.value = ''
  seccionEditando.value = seccion
  nuevaCapacidad.value = Number(seccion.capacidad)
  dialogoCapacidad.value = true
}

async function guardarCapacidad() {
  if (!seccionEditando.value) return

  error.value = ''
  exito.value = ''

  try {
    await academico.actualizarCapacidadSeccion(
      seccionEditando.value.id,
      nuevaCapacidad.value,
    )
    exito.value = 'Capacidad actualizada correctamente.'
    dialogoCapacidad.value = false
  } catch (e) {
    error.value = e.message
  }
}

async function generarSecciones() {
  error.value = ''
  exito.value = ''

  try {
    const creadas = await academico.generarSecciones(periodoId.value)

    exito.value =
      creadas > 0
        ? `Se generaron ${creadas} secciones nuevas.`
        : 'No se generaron secciones nuevas: ya existen todas las del período.'
  } catch (e) {
    error.value = e.message
  } finally {
    confirmarGeneracion.value = false
  }
}

async function cargarSecciones() {
  if (!periodoId.value) return

  cargando.value = true
  error.value = ''

  try {
    await academico.cargarSecciones(periodoId.value)
  } catch (e) {
    error.value = e.message
  } finally {
    cargando.value = false
  }
}

function seleccionarPeriodoInicial() {
  const solicitado = String(route.query.periodo ?? '')
  const existe = academico.periodos.some(
    (periodo) => periodo.id === solicitado,
  )

  periodoId.value = existe
    ? solicitado
    : (academico.periodoActivo?.id ?? academico.periodos[0]?.id ?? '')
}

async function cambiarPeriodo(valor) {
  periodoId.value = valor
  await cargarSecciones()
}

onMounted(async () => {
  try {
    await academico.cargarPeriodos()
    seleccionarPeriodoInicial()
    await cargarSecciones()
  } catch (e) {
    error.value = e.message
  } finally {
    cargando.value = false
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
          Secciones y cupos
        </h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          Genera las secciones A–E de cada año y supervisa su ocupación.
        </p>
      </div>

      <div class="d-flex flex-wrap ga-2">
        <v-select
          :model-value="periodoId"
          class="flex-grow-0"
          density="compact"
          hide-details
          :items="opcionesPeriodo"
          label="Período"
          min-width="240"
          style="min-width: 240px"
          variant="outlined"
          @update:model-value="cambiarPeriodo"
        />

        <v-btn
          color="primary"
          :disabled="!periodoId"
          prepend-icon="mdi-shuffle-variant"
          variant="tonal"
          @click="confirmarGeneracion = true"
        >
          Generar secciones
        </v-btn>
      </div>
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

    <v-card
      v-if="academico.periodos.length === 0"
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
        Primero necesitas un período académico
      </div>
      <p class="text-body-2 text-medium-emphasis mt-1 mb-5">
        Crea un período para poder generar las secciones.
      </p>
      <v-btn
        color="primary"
        prepend-icon="mdi-arrow-right"
        @click="irAPeriodos"
      >
        Ir a períodos
      </v-btn>
    </v-card>

    <template v-else>
      <v-alert
        class="mb-6"
        density="comfortable"
        type="info"
        variant="tonal"
      >
        Generar secciones crea las secciones A, B, C, D y E de cada año hasta
        el último año del período. Las secciones existentes no se duplican.
      </v-alert>

      <v-row class="mb-2">
        <v-col
          cols="6"
          md="3"
        >
          <v-card
            rounded="lg"
            variant="tonal"
          >
            <v-card-text>
              <div class="text-caption text-medium-emphasis">
                Secciones
              </div>
              <div class="text-h5 font-weight-bold">
                {{ academico.secciones.length }}
              </div>
            </v-card-text>
          </v-card>
        </v-col>

        <v-col
          cols="6"
          md="3"
        >
          <v-card
            color="primary"
            rounded="lg"
            variant="tonal"
          >
            <v-card-text>
              <div class="text-caption text-medium-emphasis">
                Cupos totales
              </div>
              <div class="text-h5 font-weight-bold">
                {{ totales.capacidad }}
              </div>
            </v-card-text>
          </v-card>
        </v-col>

        <v-col
          cols="6"
          md="3"
        >
          <v-card
            color="success"
            rounded="lg"
            variant="tonal"
          >
            <v-card-text>
              <div class="text-caption text-medium-emphasis">
                Inscritos
              </div>
              <div class="text-h5 font-weight-bold">
                {{ totales.inscritos }}
              </div>
            </v-card-text>
          </v-card>
        </v-col>

        <v-col
          cols="6"
          md="3"
        >
          <v-card
            color="warning"
            rounded="lg"
            variant="tonal"
          >
            <v-card-text>
              <div class="text-caption text-medium-emphasis">
                Disponibles
              </div>
              <div class="text-h5 font-weight-bold">
                {{ totales.disponibles }}
              </div>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>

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

      <v-card
        v-else-if="!haySecciones"
        class="text-center py-12"
        rounded="lg"
        variant="outlined"
      >
        <v-icon
          class="mb-3 text-medium-emphasis"
          size="56"
        >
          mdi-seat-outline
        </v-icon>
        <div class="text-h6 font-weight-bold">
          Este período todavía no tiene secciones
        </div>
        <p class="text-body-2 text-medium-emphasis mt-1 mb-5">
          Genera las secciones A–E para cada año escolar.
        </p>
        <v-btn
          color="primary"
          prepend-icon="mdi-shuffle-variant"
          @click="confirmarGeneracion = true"
        >
          Generar secciones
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
                  Año
                </th>
                <th
                  v-for="letra in LETRAS"
                  :key="letra"
                  class="text-center"
                >
                  Sección {{ letra }}
                </th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="fila in matriz"
                :key="fila.anio"
              >
                <td class="font-weight-bold">
                  {{ fila.anio }}° año
                </td>

                <td
                  v-for="celda in fila.celdas"
                  :key="`${fila.anio}-${celda.letra}`"
                  class="py-3"
                >
                  <div
                    v-if="celda.seccion"
                    class="seccion-celda"
                  >
                    <div class="d-flex justify-space-between text-caption mb-1">
                      <span class="font-weight-medium">
                        {{ celda.seccion.inscritos }}/{{
                          celda.seccion.capacidad
                        }}
                      </span>
                      <span class="text-medium-emphasis">
                        {{
                          Math.max(
                            celda.seccion.capacidad - celda.seccion.inscritos,
                            0,
                          )
                        }}
                        libres
                      </span>
                    </div>

                    <v-progress-linear
                      :color="colorOcupacion(celda.seccion)"
                      height="6"
                      :model-value="porcentajeOcupacion(celda.seccion)"
                      rounded
                    />

                    <v-btn
                      class="mt-2"
                      density="comfortable"
                      prepend-icon="mdi-pencil"
                      size="x-small"
                      variant="text"
                      @click="abrirCapacidad(celda.seccion)"
                    >
                      Capacidad
                    </v-btn>
                  </div>

                  <span
                    v-else
                    class="text-medium-emphasis"
                  >
                    —
                  </span>
                </td>
              </tr>
            </tbody>
          </v-table>
        </div>
      </v-card>
    </template>

    <v-dialog
      v-model="confirmarGeneracion"
      max-width="480"
    >
      <v-card>
        <v-card-title>Generar secciones</v-card-title>

        <v-card-text>
          Se crearán las secciones A–E de cada año hasta el último año del
          período <strong>{{ periodoSeleccionado?.nombre }}</strong>. Las
          secciones que ya existan se conservarán.
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="confirmarGeneracion = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="primary"
            :loading="academico.guardando"
            @click="generarSecciones"
          >
            Generar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      v-model="dialogoCapacidad"
      max-width="480"
    >
      <v-card>
        <v-card-title>
          Capacidad de {{ seccionEditando?.anio_escolar }}° año sección
          {{ seccionEditando?.letra }}
        </v-card-title>

        <v-card-text>
          <v-alert
            class="mb-4"
            density="compact"
            type="info"
            variant="tonal"
          >
            La sección tiene
            <strong>{{ seccionEditando?.inscritos }}</strong> estudiantes
            inscritos. No puedes reducir la capacidad por debajo de ese
            número.
          </v-alert>

          <v-text-field
            v-model.number="nuevaCapacidad"
            :min="Number(seccionEditando?.inscritos ?? 0) || 1"
            label="Nueva capacidad"
            max="100"
            type="number"
            variant="outlined"
          />
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="dialogoCapacidad = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="primary"
            :loading="academico.guardando"
            @click="guardarCapacidad"
          >
            Guardar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
.seccion-celda {
  min-width: 130px;
}
</style>
