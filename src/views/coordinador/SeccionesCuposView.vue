<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAcademicoStore } from '@/stores/academico'
import { useValidadorStore } from '@/stores/validador'
import { etiquetaAnio } from '@/utils/inscripciones'

const router = useRouter()
const academico = useAcademicoStore()
const validadorStore = useValidadorStore()

const periodoId = ref('')
const cargando = ref(true)
const error = ref('')
const secciones = ref([])
const mostrarTodas = ref(false)

const periodoSeleccionado = computed(
  () => academico.periodos.find((p) => p.id === periodoId.value) ?? null,
)

const opcionesPeriodo = computed(() =>
  academico.periodos.map((p) => ({
    title: p.activo ? `${p.nombre} (activo)` : p.nombre,
    value: p.id,
  })),
)

const hayPeriodo = computed(() => Boolean(periodoSeleccionado.value))

const resumenPorAnio = computed(() => {
  if (!hayPeriodo.value) return []

  const ultimoAnio = Number(periodoSeleccionado.value.ultimo_anio)
  const resumen = []

  for (let anio = 1; anio <= ultimoAnio; anio++) {
    const delAnio = secciones.value.filter((s) => s.anio_escolar === anio)
    const capacidad = delAnio.reduce((sum, s) => sum + Number(s.capacidad), 0)
    const inscritos = delAnio.reduce((sum, s) => sum + Number(s.inscritos), 0)
    const disponibles = Math.max(capacidad - inscritos, 0)

    resumen.push({
      anio,
      secciones: delAnio.length,
      capacidad,
      inscritos,
      disponibles,
      ocupacion: capacidad > 0 ? (inscritos / capacidad) * 100 : 0,
    })
  }

  return resumen
})

async function cargar() {
  if (!periodoId.value) return
  cargando.value = true
  error.value = ''

  try {
    await Promise.all([
      validadorStore.cargar({ estado: 'inscrito' }),
      validadorStore.obtenerSeccionesDisponibles(periodoId.value, 1), // dummy para cargar cache
    ])
    // Cargar secciones del período
    const { data, error: err } = await validadorStore.$supabase
      .from('secciones')
      .select('id, anio_escolar, letra, capacidad, inscritos')
      .eq('periodo_id', periodoId.value)
      .order('anio_escolar')
      .order('letra')

    if (err) throw err
    secciones.value = data ?? []
  } catch (e) {
    error.value = e.message
  } finally {
    cargando.value = false
  }
}

function irACambioSeccion(seccionId) {
  // Buscar una inscripción en esa sección para ir a cambiar
  const insc = validadorStore.inscripciones.find((i) => i.seccion_id === seccionId)
  if (insc) {
    router.push({
      name: 'coordinador-cambiar-seccion',
      params: { inscripcionId: insc.id },
    })
  } else {
    router.push({
      name: 'coordinador-cambiar-seccion',
      params: { inscripcionId: 'nueva' }, // placeholder
    })
  }
}

function colorOcupacion(porcentaje) {
  if (porcentaje >= 100) return 'error'
  if (porcentaje >= 80) return 'warning'
  return 'success'
}

onMounted(async () => {
  await academico.cargarPeriodos()
  if (academico.periodoActivo) {
    periodoId.value = academico.periodoActivo.id
  }
  await cargar()
})

watch(
  () => periodoId.value,
  cargar,
)
</script>

<template>
  <v-container class="py-6">
    <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-6">
      <div>
        <h1 class="text-h5 font-weight-bold">
          Secciones y cupos
        </h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          Supervisa la ocupación y cambia estudiantes de sección.
        </p>
      </div>
      <v-select
        v-model="periodoId"
        :items="opcionesPeriodo"
        label="Período"
        variant="outlined"
        hide-details
        style="min-width: 280px;"
      />
    </div>

    <v-alert v-if="error" class="mb-4" closable type="error" variant="tonal" @click:close="error = ''">
      {{ error }}
    </v-alert>

    <div v-if="cargando" class="d-flex justify-center py-12">
      <v-progress-circular color="primary" indeterminate size="48" />
    </div>

    <v-alert v-else-if="!hayPeriodo" type="warning" variant="tonal">
      Selecciona un período académico.
    </v-alert>

    <v-alert v-else-if="secciones.length === 0" class="text-center py-12" variant="outlined">
      <v-icon class="mb-3 text-medium-emphasis" size="56"> mdi-seat </v-icon>
      <div class="text-h6 font-weight-bold"> No hay secciones generadas </div>
      <p class="text-body-2 text-medium-emphasis mt-1 mb-5"> Ve a <router-link to="/app/administrador/secciones"> Secciones y cupos (Admin) </router-link> para generarlas. </p>
    </v-alert>

    <template v-else>
      <v-row class="mb-6">
        <v-col v-for="resumen in resumenPorAnio" :key="resumen.anio" cols="12" md="6" lg="4">
          <v-card class="h-100" variant="outlined">
            <v-card-item>
              <template #prepend>
                <v-avatar color="primary" variant="tonal">
                  <v-icon> mdi-numeric-{{ resumen.anio }}-box-multiple </v-icon>
                </v-avatar>
              </template>
              <v-card-title class="text-body-1 font-weight-bold">
                {{ etiquetaAnio(resumen.anio) }}
              </v-card-title>
              <v-card-subtitle> {{ resumen.secciones }} secciones </v-card-subtitle>
            </v-card-item>
            <v-card-text>
              <div class="d-flex flex-wrap ga-2 mb-3">
                <v-chip color="primary" size="small" variant="tonal">
                  Capacidad: {{ resumen.capacidad }}
                </v-chip>
                <v-chip color="secondary" size="small" variant="tonal">
                  Inscritos: {{ resumen.inscritos }}
                </v-chip>
                <v-chip :color="colorOcupacion(resumen.ocupacion)" size="small" variant="tonal">
                  Disponibles: {{ resumen.disponibles }}
                </v-chip>
              </div>
              <v-progress-linear
                :value="resumen.ocupacion"
                :color="colorOcupacion(resumen.ocupacion)"
                height="8"
              />
            </v-card-text>
            <v-card-actions>
              <v-btn size="small" variant="text" @click="irACambioSeccion(resumen.anio)">
                Gestionar
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>
      </v-row>

      <v-divider class="my-6" />

      <v-card variant="outlined">
        <v-card-title class="text-body-1 font-weight-bold">
          Detalle de secciones
        </v-card-title>
        <v-card-text>
          <v-select v-model="mostrarTodas" :items="[{ title: 'Solo con cupo', value: false }, { title: 'Todas', value: true }]" label="Filtro" variant="outlined" hide-details style="max-width: 200px" />
        </v-card-text>
        <v-card-text>
          <div class="overflow-x-auto">
            <v-table class="text-no-wrap">
              <thead>
                <tr>
                  <th class="text-left"> Año </th>
                  <th class="text-left"> Sección </th>
                  <th class="text-left"> Capacidad </th>
                  <th class="text-left"> Inscritos </th>
                  <th class="text-left"> Disponibles </th>
                  <th class="text-left"> Ocupación </th>
                  <th class="text-right"> Acciones </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="s in secciones" :key="s.id">
                  <td> {{ etiquetaAnio(s.anio_escolar) }} </td>
                  <td> {{ s.letra }} </td>
                  <td> {{ s.capacidad }} </td>
                  <td> {{ s.inscritos }} </td>
                  <td> {{ s.disponibles }} </td>
                  <td>
                    <v-progress-linear :value="(s.inscritos / s.capacidad) * 100" :color="colorOcupacion((s.inscritos / s.capacidad) * 100)" height="6" />
                  </td>
                  <td class="text-right">
                    <v-btn
                      v-if="s.disponibles > 0"
                      size="x-small"
                      variant="text"
                      @click="() => router.push({ name: 'coordinador-cambiar-seccion', params: { inscripcionId: 'nueva' } })"
                    >
                      Cambiar estudiante aquí
                    </v-btn>
                    <v-chip v-else color="grey" size="x-small"> Lleno </v-chip>
                  </td>
                </tr>
              </tbody>
            </v-table>
          </div>
        </v-card-text>
      </v-card>
    </template>
  </v-container>
</template>