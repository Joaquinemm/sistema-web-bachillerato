<script setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { normalizarCedula } from '@/utils/cedula'

const router = useRouter()
const auth = useAuthStore()

const error = ref('')
const exito = ref('')
const cargando = ref(false)

const form = reactive({
  cedula: '',
  nombres: '',
  apellidos: '',
  telefono: '',
  correo: '',
  password: '',
  confirmarPassword: '',
})

const formValido = computed(() => {
  const cedula = normalizarCedula(form.cedula)
  const correoValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())

  return (
    /^[0-9]{5,10}$/.test(cedula) &&
    form.nombres.trim().length > 0 &&
    form.apellidos.trim().length > 0 &&
    correoValido &&
    form.password.length >= 8 &&
    form.password === form.confirmarPassword
  )
})

function limpiarMensajes() {
  error.value = ''
  exito.value = ''
}

async function registrar() {
  limpiarMensajes()
  cargando.value = true

  try {
    const resultado = await auth.registrarRepresentante({
      cedula: form.cedula,
      nombres: form.nombres,
      apellidos: form.apellidos,
      telefono: form.telefono,
      correo: form.correo,
      password: form.password,
    })

    if (resultado.sesion) {
      // Usuario creado y confirmado (mailer_autoconfirm=true o ya confirmó)
      exito.value = 'Registro exitoso. Redirigiendo al panel...'
      setTimeout(() => {
        router.push(auth.rutaInicio)
      }, 1500)
    } else {
      // Usuario creado pero pendiente de confirmación de correo
      exito.value = 'Registro exitoso. Revisa tu correo para confirmar la cuenta.'
      setTimeout(() => {
        router.push({ name: 'login', query: { registrado: 'true' } })
      }, 3000)
    }
  } catch (e) {
    error.value = e.message
  } finally {
    cargando.value = false
  }
}

function irALogin() {
  router.push({ name: 'login' })
}
</script>

<template>
  <v-container class="py-6">
    <v-row justify="center">
      <v-col cols="12" md="8" lg="6">
        <v-card class="pa-6" rounded="lg" variant="outlined">
          <div class="text-center mb-6">
            <v-icon color="primary" size="64">mdi-account-plus-outline</v-icon>
            <h1 class="text-h5 font-weight-bold mt-3">Crear cuenta de representante</h1>
            <p class="text-body-2 text-medium-emphasis mt-1">
              Regístrate para inscribir a tus estudiantes en el sistema.
            </p>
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

          <v-form>
            <v-text-field
              v-model="form.cedula"
              label="Cédula"
              hint="Solo números, entre 5 y 10 dígitos"
              persistent-hint
              prepend-inner-icon="mdi-card-account-details"
              variant="outlined"
              :loading="cargando"
              @keydown.enter="registrar"
            />

            <v-row>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.nombres"
                  label="Nombres"
                  variant="outlined"
                  :loading="cargando"
                  @keydown.enter="registrar"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.apellidos"
                  label="Apellidos"
                  variant="outlined"
                  :loading="cargando"
                  @keydown.enter="registrar"
                />
              </v-col>
            </v-row>

            <v-text-field
              v-model="form.telefono"
              label="Teléfono (opcional)"
              prepend-inner-icon="mdi-phone"
              variant="outlined"
              :loading="cargando"
              @keydown.enter="registrar"
            />

            <v-text-field
              v-model="form.correo"
              label="Correo electrónico"
              type="email"
              prepend-inner-icon="mdi-email"
              variant="outlined"
              :loading="cargando"
              @keydown.enter="registrar"
            />

            <v-text-field
              v-model="form.password"
              label="Contraseña"
              type="password"
              hint="Mínimo 8 caracteres"
              persistent-hint
              prepend-inner-icon="mdi-lock"
              variant="outlined"
              :loading="cargando"
              @keydown.enter="registrar"
            />

            <v-text-field
              v-model="form.confirmarPassword"
              label="Confirmar contraseña"
              type="password"
              prepend-inner-icon="mdi-lock-check"
              variant="outlined"
              :loading="cargando"
              :error-messages="
                form.confirmarPassword && form.password !== form.confirmarPassword
                  ? 'Las contraseñas no coinciden.'
                  : ''
              "
              @keydown.enter="registrar"
            />
          </v-form>

          <v-btn
            class="mt-4"
            block
            color="primary"
            size="large"
            :disabled="!formValido || cargando"
            :loading="cargando"
            @click="registrar"
          >
            Crear cuenta
          </v-btn>

          <div class="text-center mt-4">
            <p class="text-body-2 text-medium-emphasis">
              ¿Ya tienes cuenta?
              <v-btn variant="text" size="small" @click="irALogin">
                Iniciar sesión
              </v-btn>
            </p>
          </div>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>