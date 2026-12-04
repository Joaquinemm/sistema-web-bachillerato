<script setup>
import { onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

const password = ref('')
const confirmar = ref('')
const cargando = ref(false)
const verificando = ref(true)
const enlaceValido = ref(false)
const error = ref('')
const exito = ref('')

onMounted(async () => {
  await auth.inicializar()
  enlaceValido.value = auth.estaAutenticado
  verificando.value = false
})

async function guardarPassword() {
  error.value = ''
  exito.value = ''

  if (password.value.length < 8) {
    error.value = 'La contraseña debe tener al menos 8 caracteres.'
    return
  }

  if (password.value !== confirmar.value) {
    error.value = 'Las contraseñas no coinciden.'
    return
  }

  cargando.value = true

  try {
    await auth.actualizarPassword(password.value)
    await auth.cerrarSesion()

    enlaceValido.value = false
    exito.value =
      'Contraseña actualizada correctamente. Ya puedes iniciar sesión.'
  } catch (err) {
    error.value =
      err instanceof Error
        ? err.message
        : 'No se pudo actualizar la contraseña.'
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
          sm="8"
          md="5"
          lg="4"
        >
          <v-card
            class="pa-6 pa-sm-8"
            elevation="8"
            rounded="xl"
          >
            <div class="text-center mb-6">
              <v-icon
                color="primary"
                size="56"
              >
                mdi-lock-check
              </v-icon>
              <h1 class="text-h5 font-weight-bold mt-3">
                Nueva contraseña
              </h1>
            </div>

            <div
              v-if="verificando"
              class="text-center py-8"
            >
              <v-progress-circular
                color="primary"
                indeterminate
                size="40"
              />
              <p class="mt-4 text-body-2 text-medium-emphasis">
                Validando enlace...
              </p>
            </div>

            <template v-else>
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

              <template v-if="enlaceValido">
                <p class="text-body-2 text-medium-emphasis mb-4">
                  Define una contraseña de al menos 8 caracteres.
                </p>

                <v-form @submit.prevent="guardarPassword">
                  <v-text-field
                    v-model="password"
                    label="Nueva contraseña"
                    prepend-inner-icon="mdi-lock"
                    type="password"
                    autocomplete="new-password"
                  />

                  <v-text-field
                    v-model="confirmar"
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
                    Guardar contraseña
                  </v-btn>
                </v-form>
              </template>

              <v-alert
                v-else-if="!exito"
                class="mb-4"
                density="compact"
                type="warning"
                variant="tonal"
              >
                El enlace no es válido o ya expiró. Solicita uno nuevo.
              </v-alert>

              <div class="text-center mt-6">
                <v-btn
                  color="primary"
                  to="/login"
                  variant="text"
                >
                  Ir al inicio de sesión
                </v-btn>
                <v-btn
                  v-if="!exito"
                  color="primary"
                  to="/recuperar"
                  variant="text"
                >
                  Solicitar otro enlace
                </v-btn>
              </div>
            </template>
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
