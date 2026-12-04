<script setup>
import { reactive, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { esCedulaValida, normalizarCedula } from '@/utils/cedula'

const auth = useAuthStore()

const tab = ref('representante')
const cargando = ref(false)
const error = ref('')
const exito = ref('')

const formRepresentante = reactive({
  cedula: '',
  nombreCompleto: '',
  correo: '',
  password: '',
  confirmar: '',
})

const correoPersonal = ref('')

const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function limpiarMensajes() {
  error.value = ''
  exito.value = ''
}

async function recuperarRepresentante() {
  limpiarMensajes()

  const cedula = normalizarCedula(formRepresentante.cedula)
  const nombreCompleto = formRepresentante.nombreCompleto.trim()
  const correo = formRepresentante.correo.trim()

  if (!esCedulaValida(cedula)) {
    error.value = 'Ingresa una cédula válida.'
    return
  }

  if (nombreCompleto.split(/\s+/).length < 2) {
    error.value = 'Escribe el nombre y apellido del representante.'
    return
  }

  if (!regexCorreo.test(correo)) {
    error.value = 'Ingresa un correo válido.'
    return
  }

  if (formRepresentante.password.length < 8) {
    error.value = 'La contraseña debe tener al menos 8 caracteres.'
    return
  }

  if (formRepresentante.password !== formRepresentante.confirmar) {
    error.value = 'Las contraseñas no coinciden.'
    return
  }

  cargando.value = true

  try {
    await auth.recuperarRepresentante({
      cedula,
      nombre_completo: nombreCompleto,
      correo,
      nueva_password: formRepresentante.password,
    })

    exito.value =
      'Contraseña actualizada. Ya puedes iniciar sesión con tu cédula.'

    formRepresentante.password = ''
    formRepresentante.confirmar = ''
  } catch (err) {
    error.value =
      err instanceof Error
        ? err.message
        : 'No se pudo actualizar la contraseña.'
  } finally {
    cargando.value = false
  }
}

async function enviarCorreoPersonal() {
  limpiarMensajes()

  const correo = correoPersonal.value.trim()

  if (!regexCorreo.test(correo)) {
    error.value = 'Ingresa un correo válido.'
    return
  }

  cargando.value = true

  try {
    await auth.solicitarRecuperacionCorreo(correo)

    exito.value =
      'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.'
  } catch (err) {
    error.value =
      err instanceof Error
        ? err.message
        : 'No se pudo enviar el correo de recuperación.'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <v-main>
    <v-container
      class="auth-page"
      fluid
    >
      <v-row
        align="center"
        justify="center"
      >
        <v-col
          cols="12"
          sm="9"
          md="7"
          lg="5"
        >
          <v-card
            class="pa-6 pa-sm-8"
            elevation="8"
            rounded="xl"
          >
            <div class="d-flex align-center ga-3 mb-6">
              <v-avatar
                color="primary"
                size="48"
              >
                <v-icon size="28">
                  mdi-lock-reset
                </v-icon>
              </v-avatar>
              <div>
                <h1 class="text-h6 font-weight-bold">
                  Recuperar contraseña
                </h1>
                <p class="text-body-2 text-medium-emphasis">
                  Elige el tipo de acceso
                </p>
              </div>
            </div>

            <v-tabs
              v-model="tab"
              color="primary"
              grow
              @update:model-value="limpiarMensajes"
            >
              <v-tab value="representante">
                Representante
              </v-tab>
              <v-tab value="personal">
                Personal
              </v-tab>
            </v-tabs>

            <v-divider class="mb-5" />

            <v-alert
              v-if="error"
              class="mb-4"
              density="compact"
              type="error"
              variant="tonal"
            >
              {{ error }}
            </v-alert>

            <v-alert
              v-if="exito"
              class="mb-4"
              density="compact"
              type="success"
              variant="tonal"
            >
              {{ exito }}
            </v-alert>

            <template v-if="tab === 'representante'">
              <p class="text-body-2 text-medium-emphasis mb-4">
                Valida tu cédula, nombre completo y correo registrado para
                crear una nueva contraseña.
              </p>

              <v-form @submit.prevent="recuperarRepresentante">
                <v-text-field
                  v-model="formRepresentante.cedula"
                  label="Cédula"
                  prepend-inner-icon="mdi-card-account-details"
                  inputmode="numeric"
                  maxlength="10"
                />

                <v-text-field
                  v-model="formRepresentante.nombreCompleto"
                  label="Nombre completo"
                  prepend-inner-icon="mdi-account"
                />

                <v-text-field
                  v-model="formRepresentante.correo"
                  label="Correo registrado"
                  prepend-inner-icon="mdi-email"
                  type="email"
                  autocomplete="email"
                />

                <v-text-field
                  v-model="formRepresentante.password"
                  label="Nueva contraseña"
                  prepend-inner-icon="mdi-lock"
                  type="password"
                  autocomplete="new-password"
                />

                <v-text-field
                  v-model="formRepresentante.confirmar"
                  label="Confirmar contraseña"
                  prepend-inner-icon="mdi-lock-check"
                  type="password"
                  autocomplete="new-password"
                />

                <v-btn
                  block
                  color="primary"
                  :loading="cargando"
                  size="large"
                  type="submit"
                >
                  Actualizar contraseña
                </v-btn>
              </v-form>
            </template>

            <template v-else>
              <p class="text-body-2 text-medium-emphasis mb-4">
                Para validadores, coordinadores y administradores enviaremos
                un enlace al correo registrado.
              </p>

              <v-form @submit.prevent="enviarCorreoPersonal">
                <v-text-field
                  v-model="correoPersonal"
                  label="Correo registrado"
                  prepend-inner-icon="mdi-email"
                  type="email"
                  autocomplete="email"
                />

                <v-btn
                  block
                  color="primary"
                  :loading="cargando"
                  size="large"
                  type="submit"
                >
                  Enviar enlace
                </v-btn>
              </v-form>
            </template>

            <div class="text-center mt-6">
              <v-btn
                color="primary"
                to="/login"
                variant="text"
              >
                Volver al inicio de sesión
              </v-btn>
            </div>
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
</template>

<style scoped>
.auth-page {
  min-height: 100vh;
}
</style>
