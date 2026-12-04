<script setup>
import { RouterView } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <v-app>
    <div
      v-if="!auth.inicializado"
      class="app-loading"
    >
      <v-progress-circular
        color="primary"
        indeterminate
        size="48"
      />
      <p class="text-body-2 text-medium-emphasis">
        Cargando sesión...
      </p>
    </div>

    <RouterView v-else />
  </v-app>
</template>

<style scoped>
.app-loading {
  display: grid;
  min-height: 100vh;
  place-content: center;
  justify-items: center;
  gap: 16px;
}
</style>
