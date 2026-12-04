<script setup>
import { ref } from 'vue'

const cedula = ref('')
const password = ref('')
const cargando = ref(false)

function iniciarSesion() {
  // El inicio de sesión real se implementa en el Sprint 1.
}
</script>

<template>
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
              Acceso al sistema
            </p>
          </div>

          <v-form @submit.prevent="iniciarSesion">
            <v-text-field
              v-model="cedula"
              label="Cédula"
              prepend-inner-icon="mdi-card-account-details"
              inputmode="numeric"
              autocomplete="username"
            />

            <v-text-field
              v-model="password"
              label="Contraseña"
              prepend-inner-icon="mdi-lock"
              type="password"
              autocomplete="current-password"
            />

            <v-alert
              class="mb-4"
              density="compact"
              type="info"
              variant="tonal"
            >
              El inicio de sesión se conectará en el Sprint 1.
            </v-alert>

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
</template>

<style scoped>
.login-page {
  min-height: 100vh;
}
</style>
