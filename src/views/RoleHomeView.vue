<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

onMounted(() => {
  void router.replace(auth.rutaInicio)
})
</script>

<template>
  <v-main>
    <v-container
      class="fill-height"
      fluid
    >
      <v-row
        align="center"
        justify="center"
      >
        <v-col
          class="text-center"
          cols="12"
        >
          <v-progress-circular
            color="primary"
            indeterminate
            size="48"
          />
          <p class="mt-4 text-body-2 text-medium-emphasis">
            Redirigiendo a tu panel...
          </p>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
</template>
