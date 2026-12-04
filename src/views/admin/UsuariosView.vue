<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useUsuariosStore } from '@/stores/usuarios'
import { ROLES, etiquetaRol } from '@/utils/roles'

const auth = useAuthStore()
const usuariosStore = useUsuariosStore()

const error = ref('')
const exito = ref('')
const busqueda = ref('')
const filtroRol = ref(null)
const filtroEstado = ref(null)

const dialogoCrear = ref(false)
const dialogoRol = ref(false)
const dialogoPassword = ref(false)
const usuarioSeleccionado = ref(null)
const confirmarEstado = ref(null)

const form = reactive({
  correo: '',
  password: '',
  cedula: '',
  nombres: '',
  apellidos: '',
  telefono: '',
  rol: ROLES.VALIDADOR,
})

const formRol = reactive({ rol: ROLES.VALIDADOR })
const formPassword = reactive({ password: '', confirmar: '' })

const opcionesRol = Object.values(ROLES).map((rol) => ({
  title: etiquetaRol(rol),
  value: rol,
}))

const opcionesEstado = [
  { title: 'Activos', value: true },
  { title: 'Inactivos', value: false },
]

const COLORES_ROL = {
  representante: 'secondary',
  validador: 'info',
  coordinador: 'accent',
  administrador: 'primary',
}

const usuariosFiltrados = computed(() => {
  const termino = busqueda.value.trim().toLowerCase()

  return usuariosStore.usuarios.filter((usuario) => {
    const contenido = [
      usuario.nombres,
      usuario.apellidos,
      usuario.cedula,
      usuario.correo,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    if (termino && !contenido.includes(termino)) return false
    if (filtroRol.value && usuario.rol !== filtroRol.value) return false
    if (
      filtroEstado.value !== null &&
      filtroEstado.value !== undefined &&
      usuario.activo !== filtroEstado.value
    ) {
      return false
    }

    return true
  })
})

const formCrearValido = computed(() => {
  const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    form.correo.trim(),
  )
  const cedula = form.cedula.replace(/\D/g, '')

  return (
    correoValido &&
    form.password.length >= 8 &&
    /^[0-9]{5,10}$/.test(cedula) &&
    form.nombres.trim().length > 0 &&
    form.apellidos.trim().length > 0 &&
    Object.values(ROLES).includes(form.rol)
  )
})

const passwordValido = computed(
  () =>
    formPassword.password.length >= 8 &&
    formPassword.password === formPassword.confirmar,
)

function limpiarMensajes() {
  error.value = ''
  exito.value = ''
}

function iniciales(usuario) {
  const nombres = usuario.nombres?.split(' ') ?? []
  const apellidos = usuario.apellidos?.split(' ') ?? []

  return `${nombres[0]?.[0] ?? ''}${apellidos[0]?.[0] ?? ''}`.toUpperCase()
}

function colorRol(rol) {
  return COLORES_ROL[rol] ?? 'grey'
}

function esUsuarioActual(usuario) {
  return auth.session?.user?.id === usuario.id
}

function abrirCreacion() {
  limpiarMensajes()
  form.correo = ''
  form.password = ''
  form.cedula = ''
  form.nombres = ''
  form.apellidos = ''
  form.telefono = ''
  form.rol = ROLES.VALIDADOR
  dialogoCrear.value = true
}

function abrirRol(usuario) {
  limpiarMensajes()
  usuarioSeleccionado.value = usuario
  formRol.rol = usuario.rol
  dialogoRol.value = true
}

function abrirPassword(usuario) {
  limpiarMensajes()
  usuarioSeleccionado.value = usuario
  formPassword.password = ''
  formPassword.confirmar = ''
  dialogoPassword.value = true
}

async function crearUsuario() {
  if (!formCrearValido.value) return

  limpiarMensajes()

  try {
    await usuariosStore.crearUsuario({ ...form })
    dialogoCrear.value = false
    exito.value = 'Usuario creado correctamente.'
  } catch (e) {
    error.value = e.message
  }
}

async function guardarRol() {
  if (!usuarioSeleccionado.value) return

  limpiarMensajes()

  try {
    await usuariosStore.actualizarUsuario(usuarioSeleccionado.value.id, {
      rol: formRol.rol,
      activo: usuarioSeleccionado.value.activo,
    })
    dialogoRol.value = false
    exito.value = 'Rol actualizado correctamente.'
  } catch (e) {
    error.value = e.message
  }
}

async function cambiarEstado() {
  const usuario = confirmarEstado.value
  if (!usuario) return

  limpiarMensajes()

  try {
    await usuariosStore.actualizarUsuario(usuario.id, {
      rol: usuario.rol,
      activo: !usuario.activo,
    })
    exito.value = usuario.activo
      ? 'Usuario desactivado. Ya no podrá iniciar sesión.'
      : 'Usuario activado. Ya puede iniciar sesión.'
  } catch (e) {
    error.value = e.message
  } finally {
    confirmarEstado.value = null
  }
}

async function guardarPassword() {
  if (!usuarioSeleccionado.value || !passwordValido.value) return

  limpiarMensajes()

  try {
    await usuariosStore.restablecerPassword(
      usuarioSeleccionado.value.id,
      formPassword.password,
    )
    dialogoPassword.value = false
    exito.value = 'Contraseña restablecida correctamente.'
  } catch (e) {
    error.value = e.message
  }
}

onMounted(async () => {
  try {
    await usuariosStore.cargarUsuarios()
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
          Usuarios y roles
        </h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          Crea cuentas, asigna roles y controla el acceso al sistema.
        </p>
      </div>

      <v-btn
        color="primary"
        prepend-icon="mdi-account-plus"
        @click="abrirCreacion"
      >
        Nuevo usuario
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

    <v-row class="mb-2">
      <v-col
        cols="12"
        md="6"
      >
        <v-text-field
          v-model="busqueda"
          clearable
          density="comfortable"
          hide-details
          label="Buscar por nombre, cédula o correo"
          prepend-inner-icon="mdi-magnify"
          variant="outlined"
        />
      </v-col>

      <v-col
        cols="6"
        md="3"
      >
        <v-select
          v-model="filtroRol"
          clearable
          density="comfortable"
          hide-details
          :items="opcionesRol"
          label="Rol"
          variant="outlined"
        />
      </v-col>

      <v-col
        cols="6"
        md="3"
      >
        <v-select
          v-model="filtroEstado"
          clearable
          density="comfortable"
          hide-details
          :items="opcionesEstado"
          label="Estado"
          variant="outlined"
        />
      </v-col>
    </v-row>

    <div
      v-if="usuariosStore.cargando"
      class="d-flex justify-center py-12"
    >
      <v-progress-circular
        color="primary"
        indeterminate
        size="48"
      />
    </div>

    <v-card
      v-else
      rounded="lg"
      variant="outlined"
    >
      <div class="overflow-x-auto">
        <v-table>
          <thead>
            <tr>
              <th class="text-left">
                Usuario
              </th>
              <th class="text-left">
                Cédula
              </th>
              <th class="text-left">
                Rol
              </th>
              <th class="text-left">
                Estado
              </th>
              <th class="text-right">
                Acciones
              </th>
            </tr>
          </thead>

          <tbody>
            <tr
              v-for="usuario in usuariosFiltrados"
              :key="usuario.id"
            >
              <td>
                <div class="d-flex align-center ga-3 py-1">
                  <v-avatar
                    color="primary"
                    size="38"
                    variant="tonal"
                  >
                    <span class="text-caption font-weight-bold">
                      {{ iniciales(usuario) }}
                    </span>
                  </v-avatar>

                  <div>
                    <div class="font-weight-medium">
                      {{ usuario.nombres }} {{ usuario.apellidos }}
                      <v-chip
                        v-if="esUsuarioActual(usuario)"
                        class="ml-1"
                        color="primary"
                        size="x-small"
                        variant="tonal"
                      >
                        Tú
                      </v-chip>
                    </div>
                    <div class="text-caption text-medium-emphasis">
                      {{ usuario.correo }}
                    </div>
                  </div>
                </div>
              </td>

              <td>
                {{ usuario.cedula }}
              </td>

              <td>
                <v-chip
                  :color="colorRol(usuario.rol)"
                  size="small"
                  variant="tonal"
                >
                  {{ etiquetaRol(usuario.rol) }}
                </v-chip>
              </td>

              <td>
                <v-chip
                  :color="usuario.activo ? 'success' : 'grey'"
                  size="small"
                  variant="tonal"
                >
                  {{ usuario.activo ? 'Activo' : 'Inactivo' }}
                </v-chip>
              </td>

              <td class="text-right">
                <v-menu location="bottom end">
                  <template #activator="{ props }">
                    <v-btn
                      v-bind="props"
                      icon="mdi-dots-vertical"
                      size="small"
                      variant="text"
                    />
                  </template>

                  <v-list density="compact">
                    <v-list-item
                      prepend-icon="mdi-account-switch"
                      title="Cambiar rol"
                      @click="abrirRol(usuario)"
                    />
                    <v-list-item
                      prepend-icon="mdi-lock-reset"
                      title="Restablecer contraseña"
                      @click="abrirPassword(usuario)"
                    />
                    <v-list-item
                      :disabled="esUsuarioActual(usuario)"
                      :prepend-icon="
                        usuario.activo
                          ? 'mdi-account-off'
                          : 'mdi-account-check'
                      "
                      :title="
                        usuario.activo ? 'Desactivar' : 'Activar'
                      "
                      @click="confirmarEstado = usuario"
                    />
                  </v-list>
                </v-menu>
              </td>
            </tr>

            <tr v-if="usuariosFiltrados.length === 0">
              <td
                class="text-center text-medium-emphasis py-10"
                colspan="5"
              >
                No hay usuarios que coincidan con los filtros.
              </td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </v-card>

    <v-dialog
      v-model="dialogoCrear"
      max-width="680"
      persistent
    >
      <v-card>
        <v-card-title>Nuevo usuario</v-card-title>

        <v-card-text>
          <v-alert
            class="mb-4"
            density="compact"
            type="info"
            variant="tonal"
          >
            La cuenta se crea confirmada. El usuario podrá iniciar sesión con
            su cédula y la contraseña que indiques.
          </v-alert>

          <v-row>
            <v-col
              cols="12"
              md="6"
            >
              <v-text-field
                v-model="form.correo"
                label="Correo"
                type="email"
                variant="outlined"
              />
            </v-col>

            <v-col
              cols="12"
              md="6"
            >
              <v-text-field
                v-model="form.password"
                hint="Mínimo 8 caracteres."
                label="Contraseña inicial"
                type="password"
                variant="outlined"
              />
            </v-col>

            <v-col
              cols="12"
              md="6"
            >
              <v-text-field
                v-model="form.cedula"
                label="Cédula"
                maxlength="10"
                variant="outlined"
              />
            </v-col>

            <v-col
              cols="12"
              md="6"
            >
              <v-select
                v-model="form.rol"
                :items="opcionesRol"
                label="Rol"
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

            <v-col cols="12">
              <v-text-field
                v-model="form.telefono"
                label="Teléfono (opcional)"
                variant="outlined"
              />
            </v-col>
          </v-row>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="dialogoCrear = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="primary"
            :disabled="!formCrearValido"
            :loading="usuariosStore.guardando"
            @click="crearUsuario"
          >
            Crear usuario
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      v-model="dialogoRol"
      max-width="460"
    >
      <v-card>
        <v-card-title>Cambiar rol</v-card-title>

        <v-card-text>
          <p class="text-body-2 text-medium-emphasis mb-4">
            {{ usuarioSeleccionado?.nombres }}
            {{ usuarioSeleccionado?.apellidos }}
          </p>

          <v-select
            v-model="formRol.rol"
            :items="opcionesRol"
            label="Rol"
            variant="outlined"
          />

          <v-alert
            v-if="usuarioSeleccionado && esUsuarioActual(usuarioSeleccionado)"
            density="compact"
            type="warning"
            variant="tonal"
          >
            No puedes quitarte el rol de administrador a ti mismo.
          </v-alert>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="dialogoRol = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="primary"
            :disabled="
              usuarioSeleccionado &&
                esUsuarioActual(usuarioSeleccionado) &&
                formRol.rol !== ROLES.ADMINISTRADOR
            "
            :loading="usuariosStore.guardando"
            @click="guardarRol"
          >
            Guardar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      v-model="dialogoPassword"
      max-width="460"
    >
      <v-card>
        <v-card-title>Restablecer contraseña</v-card-title>

        <v-card-text>
          <p class="text-body-2 text-medium-emphasis mb-4">
            {{ usuarioSeleccionado?.nombres }}
            {{ usuarioSeleccionado?.apellidos }}
          </p>

          <v-text-field
            v-model="formPassword.password"
            hint="Mínimo 8 caracteres."
            label="Nueva contraseña"
            type="password"
            variant="outlined"
          />

          <v-text-field
            v-model="formPassword.confirmar"
            :error-messages="
              formPassword.confirmar &&
                formPassword.password !== formPassword.confirmar
                ? 'Las contraseñas no coinciden.'
                : ''
            "
            label="Confirmar contraseña"
            type="password"
            variant="outlined"
          />
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="dialogoPassword = false"
          >
            Cancelar
          </v-btn>
          <v-btn
            color="primary"
            :disabled="!passwordValido"
            :loading="usuariosStore.guardando"
            @click="guardarPassword"
          >
            Restablecer
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog
      :model-value="Boolean(confirmarEstado)"
      max-width="460"
      @update:model-value="confirmarEstado = null"
    >
      <v-card>
        <v-card-title>
          {{ confirmarEstado?.activo ? 'Desactivar' : 'Activar' }} usuario
        </v-card-title>

        <v-card-text>
          ¿{{
            confirmarEstado?.activo ? 'Desactivar' : 'Activar'
          }}
          a <strong>{{ confirmarEstado?.nombres }}
            {{ confirmarEstado?.apellidos }}</strong>?
          <span v-if="confirmarEstado?.activo">
            No podrá iniciar sesión mientras esté inactivo.
          </span>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="confirmarEstado = null"
          >
            Cancelar
          </v-btn>
          <v-btn
            :color="confirmarEstado?.activo ? 'error' : 'success'"
            :loading="usuariosStore.guardando"
            @click="cambiarEstado"
          >
            {{ confirmarEstado?.activo ? 'Desactivar' : 'Activar' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
