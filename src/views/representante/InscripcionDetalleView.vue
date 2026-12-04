<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAcademicoStore } from '@/stores/academico'
import { useInscripcionesStore } from '@/stores/inscripciones'
import { supabase } from '@/lib/supabase'
import { formatearFechaHora } from '@/utils/fechas'
import {
  TIPOS_INGRESO,
  colorEstadoAcademico,
  colorEstadoInscripcion,
  documentosFaltantes,
  documentosRequeridos,
  esInscripcionEditable,
  etiquetaAnio,
  etiquetaEstadoAcademico,
  etiquetaEstadoInscripcion,
  iconoDocumento,
  etiquetaDocumento,
} from '@/utils/inscripciones'

const route = useRoute()
const router = useRouter()
const academico = useAcademicoStore()
const inscripcionesStore = useInscripcionesStore()

const error = ref('')
const exito = ref('')

const form = reactive({
  anioEscolar: 1,
  tipoIngreso: TIPOS_INGRESO.NUEVO_INGRESO,
  colegioAnterior: '',
})

// Estado para subida de documentos
const subiendoDocumento = ref(null)
const dialogoSubida = ref(false)
const tipoSubiendo = ref('')

const ACCIONES_HISTORIAL = {
  creacion: { titulo: 'Inscripción creada', color: 'grey', icon: 'mdi-plus' },
  envio: { titulo: 'Enviada a revisión', color: 'info', icon: 'mdi-send' },
  observacion: {
    titulo: 'Observada',
    color: 'warning',
    icon: 'mdi-alert-circle-outline',
  },
  reenvio: { titulo: 'Reenviada', color: 'info', icon: 'mdi-send-check' },
  validacion: {
    titulo: 'Inscripción aceptada',
    color: 'success',
    icon: 'mdi-check-decagram',
  },
  anulacion: {
    titulo: 'Inscripción anulada',
    color: 'error',
    icon: 'mdi-cancel',
  },
  aprobacion_academica: {
    titulo: 'Revisión académica aprobada',
    color: 'success',
    icon: 'mdi-school-outline',
  },
  rechazo_academico: {
    titulo: 'Revisión académica rechazada',
    color: 'error',
    icon: 'mdi-school-outline',
  },
  cambio_seccion: {
    titulo: 'Cambio de sección',
    color: 'info',
    icon: 'mdi-seat',
  },
}

const inscripcion = computed(() => inscripcionesStore.actual)
const editable = computed(() => esInscripcionEditable(inscripcion.value))

const opcionesIngreso = [
  { title: 'Nuevo ingreso', value: TIPOS_INGRESO.NUEVO_INGRESO },
  { title: 'Regular', value: TIPOS_INGRESO.REGULAR },
]

const opcionesAnio = computed(() => {
  const ultimo = Number(inscripcion.value?.periodo?.ultimo_anio ?? 6)
  return Array.from({ length: ultimo }, (_, indice) => indice + 1).map(
    (anio) => ({ title: etiquetaAnio(anio), value: anio }),
  )
})

const requiereColegio = computed(
  () =>
    form.tipoIngreso === TIPOS_INGRESO.NUEVO_INGRESO &&
    Number(form.anioEscolar) > 1,
)

const requeridos = computed(() => documentosRequeridos(inscripcion.value))
const faltantes = computed(() =>
  documentosFaltantes(inscripcion.value, inscripcionesStore.documentos),
)
const documentoVigente = (tipo) =>
  inscripcionesStore.documentos.find(
    (documento) => documento.tipo === tipo && documento.es_vigente,
  ) ?? null

const documentoHistorial = (tipo) =>
  inscripcionesStore.documentos.filter((d) => d.tipo === tipo)

const puedeEnviar = computed(
  () => editable.value && faltantes.value.length === 0,
)

const historial = computed(() =>
  inscripcionesStore.historial.map((evento) => ({
    ...evento,
    meta: ACCIONES_HISTORIAL[evento.accion] ?? {
      titulo: evento.accion,
      color: 'grey',
      icon: 'mdi-circle',
    },
  })),
)

function limpiarMensajes() {
  error.value = ''
  exito.value = ''
}

function sincronizarForm() {
  if (!inscripcion.value) return

  form.anioEscolar = Number(inscripcion.value.anio_escolar)
  form.tipoIngreso = inscripcion.value.tipo_ingreso
  form.colegioAnterior = inscripcion.value.colegio_anterior ?? ''
}

async function cargar() {
  limpiarMensajes()

  try {
    await inscripcionesStore.cargarDetalle(route.params.inscripcionId)
    sincronizarForm()
  } catch (e) {
    error.value = e.message
  }
}

async function guardar() {
  limpiarMensajes()

  try {
    await inscripcionesStore.actualizar(inscripcion.value.id, {
      anioEscolar: form.anioEscolar,
      tipoIngreso: form.tipoIngreso,
      colegioAnterior: requiereColegio.value ? form.colegioAnterior : null,
    })
    exito.value = 'Datos de la inscripción actualizados.'
    await inscripcionesStore.cargarDetalle(inscripcion.value.id)
    sincronizarForm()
  } catch (e) {
    error.value = e.message
  }
}

async function enviar() {
  limpiarMensajes()

  try {
    await inscripcionesStore.enviar(inscripcion.value.id)
    exito.value = 'Inscripción enviada a revisión.'
    sincronizarForm()
  } catch (e) {
    error.value = e.message
  }
}

async function reenviar() {
  limpiarMensajes()

  try {
    await inscripcionesStore.reenviar(inscripcion.value.id)
    exito.value = 'Inscripción reenviada a revisión.'
    sincronizarForm()
  } catch (e) {
    error.value = e.message
  }
}

async function descargarComprobante() {
  limpiarMensajes()

  try {
    await inscripcionesStore.descargarComprobante(inscripcion.value.id)
    exito.value = 'Comprobante descargado.'
  } catch (e) {
    error.value = e.message
  }
}

async function descargarCarnet() {
  limpiarMensajes()

  try {
    await inscripcionesStore.descargarCarnet(inscripcion.value.id)
    exito.value = 'Carné descargado.'
  } catch (e) {
    error.value = e.message
  }
}

function volver() {
  router.push({ name: 'representante-inscripciones' })
}

function nombreActor(evento) {
  const actor = evento.actor
  return actor ? `${actor.nombres} ${actor.apellidos}` : 'Sistema'
}

// ===== DOCUMENTOS =====

function abrirSubida(tipo) {
  if (!editable.value) return
  tipoSubiendo.value = tipo
  dialogoSubida.value = true
}

async function subirDocumento(file) {
  const tipo = tipoSubiendo.value
  if (!tipo || !inscripcion.value) return

  subiendoDocumento.value = tipo
  limpiarMensajes()

  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('inscripcion_id', inscripcion.value.id)
    formData.append('tipo', tipo)

    const { data, error } = await supabase.functions.invoke('subir-documento', {
      body: formData,
    })

    if (error) {
      const msg = error.context
      const body = await msg?.json?.()
      throw new Error(body?.error || 'Error subiendo documento')
    }

    if (data?.error) throw new Error(data.error)

    exito.value = `Documento "${etiquetaDocumento(tipo)}" subido correctamente.`
    await inscripcionesStore.cargarDetalle(inscripcion.value.id)
    dialogoSubida.value = false
  } catch (e) {
    error.value = e.message
  } finally {
    subiendoDocumento.value = null
  }
}

async function descargarDocumento(documento) {
  limpiarMensajes()
  try {
    const { data, error } = await supabase.functions.invoke('url-documento', {
      body: { documento_id: documento.id, expires_in: 3600 },
    })

    if (error) throw new Error(await error.context?.json?.()?.error ?? 'Error generando URL')
    if (data?.error) throw new Error(data.error)

    // Abrir en nueva pestaña
    window.open(data.url, '_blank')
  } catch (e) {
    error.value = e.message
  }
}

function puedeSubir(_tipo) {
  if (!editable.value) return false
  // Permitir reemplazar documentos ya subidos
  return true
}

onMounted(() => {
  academico.cargarPeriodoVigente().catch(() => {})
  cargar()
})

watch(
  () => route.params.inscripcionId,
  (nuevo, anterior) => {
    if (nuevo && nuevo !== anterior) cargar()
  },
)
</script>

<template>
  <v-container class="py-6">
    <v-btn
      class="mb-4"
      prepend-icon="mdi-arrow-left"
      variant="text"
      @click="volver"
    >
      Volver a mis inscripciones
    </v-btn>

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
      v-if="inscripcionesStore.cargandoDetalle && !inscripcion"
      class="d-flex justify-center py-12"
    >
      <v-progress-circular
        color="primary"
        indeterminate
        size="48"
      />
    </div>

    <template v-else-if="inscripcion">
      <div
        class="d-flex flex-wrap align-start justify-space-between ga-3 mb-6"
      >
        <div>
          <h1 class="text-h5 font-weight-bold">
            {{ inscripcion.estudiante?.nombres }}
            {{ inscripcion.estudiante?.apellidos }}
          </h1>
          <p class="text-body-2 text-medium-emphasis mt-1">
            C.I. {{ inscripcion.estudiante?.cedula ?? '—' }} ·
            {{ inscripcion.periodo?.nombre ?? 'Período' }}
          </p>
        </div>

        <div class="d-flex flex-wrap ga-2">
          <v-chip
            :color="colorEstadoInscripcion(inscripcion.estado)"
            prepend-icon="mdi-circle"
            size="large"
            variant="tonal"
          >
            {{ etiquetaEstadoInscripcion(inscripcion.estado) }}
          </v-chip>

          <v-chip
            :color="colorEstadoAcademico(inscripcion.estado_academico)"
            prepend-icon="mdi-school-outline"
            size="large"
            variant="tonal"
          >
            {{ etiquetaEstadoAcademico(inscripcion.estado_academico) }}
          </v-chip>
        </div>
      </div>

      <v-alert
        v-if="inscripcion.estado === 'observada' && inscripcion.motivo_observacion"
        class="mb-4"
        type="warning"
        variant="tonal"
      >
        <strong>Motivo de la observación:</strong>
        {{ inscripcion.motivo_observacion }}
      </v-alert>

      <v-alert
        v-if="inscripcion.estado === 'anulada' && inscripcion.motivo_anulacion"
        class="mb-4"
        type="error"
        variant="tonal"
      >
        <strong>Motivo de anulación:</strong>
        {{ inscripcion.motivo_anulacion }}
      </v-alert>

      <v-row>
        <v-col
          cols="12"
          lg="7"
        >
          <v-card
            class="mb-4"
            rounded="lg"
            variant="outlined"
          >
            <v-card-title class="text-body-1 font-weight-bold">
              Datos de la inscripción
            </v-card-title>

            <v-card-text>
              <v-row>
                <v-col
                  cols="12"
                  md="6"
                >
                  <v-select
                    v-model.number="form.anioEscolar"
                    :disabled="!editable"
                    :items="opcionesAnio"
                    label="Año escolar"
                    variant="outlined"
                  />
                </v-col>

                <v-col
                  cols="12"
                  md="6"
                >
                  <v-select
                    v-model="form.tipoIngreso"
                    :disabled="!editable"
                    :items="opcionesIngreso"
                    label="Tipo de ingreso"
                    variant="outlined"
                  />
                </v-col>

                <v-col
                  v-if="requiereColegio"
                  cols="12"
                >
                  <v-text-field
                    v-model="form.colegioAnterior"
                    :disabled="!editable"
                    label="Colegio anterior"
                    variant="outlined"
                  />
                </v-col>
              </v-row>

              <div class="d-flex flex-wrap ga-2">
                <v-chip
                  prepend-icon="mdi-seat"
                  size="small"
                  variant="tonal"
                >
                  Sección:
                  {{ inscripcion.seccion?.letra ?? 'sin asignar' }}
                </v-chip>

                <v-chip
                  v-if="inscripcion.codigo_comprobante"
                  prepend-icon="mdi-barcode"
                  size="small"
                  variant="tonal"
                >
                  {{ inscripcion.codigo_comprobante }}
                </v-chip>
              </div>
            </v-card-text>

            <v-card-actions
              v-if="editable"
              class="flex-wrap ga-2 px-4 pb-4"
            >
              <v-btn
                color="primary"
                :loading="inscripcionesStore.guardando"
                prepend-icon="mdi-content-save"
                @click="guardar"
              >
                Guardar cambios
              </v-btn>

              <v-btn
                color="success"
                :disabled="!puedeEnviar"
                :loading="inscripcionesStore.guardando"
                prepend-icon="mdi-send"
                variant="tonal"
                @click="enviar"
              >
                Enviar a revisión
              </v-btn>

              <v-btn
                v-if="inscripcion.estado === 'observada'"
                color="warning"
                :loading="inscripcionesStore.guardando"
                prepend-icon="mdi-send-check"
                variant="tonal"
                @click="reenviar"
              >
                Reenviar a revisión
              </v-btn>
            </v-card-actions>

            <v-card-actions
              class="flex-wrap ga-2 px-4 pb-4"
            >
              <v-btn
                v-if="inscripcion.codigo_comprobante"
                color="primary"
                :loading="inscripcionesStore.guardando"
                prepend-icon="mdi-file-download"
                variant="tonal"
                @click="descargarComprobante"
              >
                Descargar comprobante
              </v-btn>

              <v-btn
                v-if="inscripcion.estado === 'inscrito'"
                color="secondary"
                :loading="inscripcionesStore.guardando"
                prepend-icon="mdi-id-card"
                variant="tonal"
                @click="descargarCarnet"
              >
                Descargar carné
              </v-btn>
            </v-card-actions>
          </v-card>
        </v-col>

        <v-col
          cols="12"
          lg="5"
        >
          <v-card
            class="mb-4"
            rounded="lg"
            variant="outlined"
          >
            <v-card-title class="text-body-1 font-weight-bold">
              Documentos requeridos
            </v-card-title>

            <v-list density="compact">
              <v-list-item
                v-for="documento in requeridos"
                :key="documento.tipo"
                :prepend-icon="iconoDocumento(documento.tipo)"
              >
                <v-list-item-title class="text-body-2">
                  {{ documento.etiqueta }}
                </v-list-item-title>

                <template #append>
                  <div class="d-flex align-center ga-2">
                    <v-chip
                      v-if="documentoVigente(documento.tipo)"
                      color="success"
                      size="small"
                      variant="tonal"
                    >
                      Cargado v{{ documentoVigente(documento.tipo).version }}
                    </v-chip>
                    <v-chip
                      v-else
                      color="grey"
                      size="small"
                      variant="tonal"
                    >
                      Pendiente
                    </v-chip>

                    <v-btn
                      v-if="puedeSubir(documento.tipo)"
                      icon="mdi-upload"
                      size="x-small"
                      variant="text"
                      @click="abrirSubida(documento.tipo)"
                      :disabled="subiendoDocumento === documento.tipo"
                    />
                    <v-btn
                      v-if="documentoVigente(documento.tipo)"
                      icon="mdi-eye"
                      size="x-small"
                      variant="text"
                      @click="descargarDocumento(documentoVigente(documento.tipo))"
                    />
                  </div>
                </template>

                <!-- Historial de versiones del documento -->
                <v-list-item
                  v-if="documentoHistorial(documento.tipo).length > 1"
                  class="pl-16"
                >
                  <v-list-item-title class="text-caption text-medium-emphasis">
                    Versiones:
                    {{ documentoHistorial(documento.tipo).map(d => `v${d.version}`).join(', ') }}
                  </v-list-item-title>
                </v-list-item>
              </v-list-item>
            </v-list>
          </v-card>

          <v-alert
            v-if="editable && faltantes.length > 0"
            class="mb-4"
            density="comfortable"
            type="info"
            variant="tonal"
          >
            Para enviar la inscripción a revisión debes cargar los documentos
            obligatorios faltantes.
          </v-alert>

          <v-card
            rounded="lg"
            variant="outlined"
          >
            <v-card-title class="text-body-1 font-weight-bold">
              Historial
            </v-card-title>

            <v-card-text>
              <v-timeline
                v-if="historial.length"
                density="compact"
                side="end"
                truncate-line="both"
              >
                <v-timeline-item
                  v-for="evento in historial"
                  :key="evento.id"
                  :dot-color="evento.meta.color"
                  :icon="evento.meta.icon"
                  size="small"
                >
                  <div class="text-body-2 font-weight-medium">
                    {{ evento.meta.titulo }}
                  </div>
                  <div class="text-caption text-medium-emphasis">
                    {{ formatearFechaHora(evento.created_at) }} ·
                    {{ nombreActor(evento) }}
                  </div>
                  <div
                    v-if="evento.motivo"
                    class="text-caption mt-1"
                  >
                    {{ evento.motivo }}
                  </div>
                </v-timeline-item>
              </v-timeline>

              <p
                v-else
                class="text-body-2 text-medium-emphasis"
              >
                Sin movimientos registrados.
              </p>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </template>

    <v-alert
      v-else
      type="warning"
      variant="tonal"
    >
      No se encontró la inscripción solicitada.
    </v-alert>

    <!-- Diálogo subida documento -->
    <v-dialog
      v-model="dialogoSubida"
      max-width="500"
      persistent
    >
      <v-card>
        <v-card-title>
          Subir {{ etiquetaDocumento(tipoSubiendo) }}
        </v-card-title>

        <v-card-text>
          <v-file-input
            v-model="archivoSeleccionado"
            :accept="'.pdf,.jpg,.jpeg,.png'"
            :max-size="5242880"
            :loading="subiendoDocumento === tipoSubiendo"
            label="Selecciona un archivo (PDF, JPG, PNG, máx. 5 MB)"
            prepend-icon="mdi-file-upload"
            show-size
            truncate-length="25"
          >
            <template #append>
              <v-btn
                v-if="archivoSeleccionado"
                color="primary"
                :loading="subiendoDocumento === tipoSubiendo"
                @click="subirDocumento(archivoSeleccionado)"
              >
                Subir
              </v-btn>
            </template>
          </v-file-input>

          <div class="text-caption text-medium-emphasis mt-2">
            Tipos permitidos: PDF, JPEG, PNG · Tamaño máximo: 5 MB
          </div>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialogoSubida = false">
            Cancelar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script>
export default {
  data() {
    return {
      archivoSeleccionado: null,
    }
  },
  watch: {
    dialogoSubida(val) {
      if (!val) this.archivoSeleccionado = null
    },
  },
}
</script>
