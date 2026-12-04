<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { esCedulaValida, normalizarCedula } from '@/utils/cedula'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const formRef = ref(null)
const cedula = ref('')
const password = ref('')
const cargando = ref(false)
const error = ref('')

const reglasCedula = [
  (valor) => esCedulaValida(valor) || 'Ingresa una cédula válida.',
]

const reglasPassword = [
  (valor) => Boolean(valor) || 'Ingresa tu contraseña.',
]

async function iniciarSesion() {
  error.value = ''

  const { valid } = await formRef.value.validate()

  if (!valid) return

  cargando.value = true

  try {
    await auth.iniciarSesion(
      normalizarCedula(cedula.value),
      password.value,
    )

    const destino =
      typeof route.query.redirect === 'string' &&
      route.query.redirect.startsWith('/')
        ? route.query.redirect
        : auth.rutaInicio

    await router.replace(destino)
  } catch (err) {
    error.value =
      err instanceof Error
        ? err.message
        : 'No se pudo iniciar sesión.'
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <v-main>
    <v-container
      class="login-page"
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
                mdi-school
              </v-icon>
              <h1 class="text-h5 font-weight-bold mt-3">
                Inscripción de Bachillerato
              </h1>
              <p class="text-body-2 text-medium-emphasis mt-1">
                Acceso para representantes y personal administrativo
              </p>
            </div>

            <v-alert
              v-if="error"
              class="mb-4"
              density="compact"
              type="error"
              variant="tonal"
            >
              {{ error }}
            </v-alert>

            <v-form
              ref="formRef"
              @submit.prevent="iniciarSesion"
            >
              <v-text-field
                v-model="cedula"
                label="Cédula"
                prepend-inner-icon="mdi-card-account-details"
                inputmode="numeric"
                maxlength="10"
                autocomplete="username"
                :rules="reglasCedula"
              />

              <v-text-field
                v-model="password"
                label="Contraseña"
                prepend-inner-icon="mdi-lock"
                type="password"
                autocomplete="current-password"
                :rules="reglasPassword"
              />

              <div class="d-flex justify-space-between mb-4">
                <v-btn
                  color="primary"
                  size="small"
                  to="/recuperar"
                  variant="text"
                >
                  ¿Olvidaste tu contraseña?
                </v-btn>
                <v-btn
                  color="primary"
                  size="small"
                  to="/registro"
                  variant="text"
                >
                  Crear cuenta
                </v-btn>
              </div>

              <v-btn
                block
                color="primary"
                :loading="cargando"
                size="large"
                type="submit"
              >
                Ingresar
              </v-btn>
            </v-form>
          </v-card>

          <p class="text-center text-caption text-medium-emphasis mt-4">
            Sistema de inscripción · Período escolar
          </p>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
}
</style>
