<script setup>
import { computed, ref, watch } from 'vue'
import { RouterView, useRouter } from 'vue-router'
import { useDisplay } from 'vuetify'
import { useAuthStore } from '@/stores/auth'
import { etiquetaRol } from '@/utils/roles'

const auth = useAuthStore()
const router = useRouter()
const { mobile } = useDisplay()

const drawer = ref(!mobile.value)

watch(mobile, (esMovil) => {
  drawer.value = !esMovil
})

const iniciales = computed(() => {
  const nombres = auth.perfil?.nombres?.split(' ') ?? []
  const apellidos = auth.perfil?.apellidos?.split(' ') ?? []
  const valor = `${nombres[0]?.[0] ?? ''}${apellidos[0]?.[0] ?? ''}`

  return valor.toUpperCase() || 'U'
})

const menuItems = computed(() => {
  const items = [
    {
      title: 'Panel principal',
      icon: 'mdi-view-dashboard',
      to: auth.rutaInicio,
      exact: true,
    },
  ]

  if (auth.rol === 'representante') {
    items.push(
      {
        title: 'Mis estudiantes',
        icon: 'mdi-account-school',
        to: '/app/representante/estudiantes',
      },
      {
        title: 'Mis inscripciones',
        icon: 'mdi-file-document-multiple',
        to: '/app/representante/inscripciones',
      },
    )
  }

  if (auth.rol === 'validador') {
    items.push(
      {
        title: 'Inscripciones pendientes',
        icon: 'mdi-clipboard-check',
        to: '/app/validador/inscripciones',
      },
    )
  }

  if (auth.rol === 'coordinador') {
    items.push(
      {
        title: 'Revisión académica',
        icon: 'mdi-school-outline',
        to: '/app/coordinador/revision',
      },
      {
        title: 'Secciones y cupos',
        icon: 'mdi-seat',
        to: '/app/coordinador/secciones',
      },
    )
  }

  if (auth.rol === 'administrador') {
    items.push(
      {
        title: 'Períodos y ventanas',
        icon: 'mdi-calendar-cog',
        to: '/app/administrador/periodos',
      },
      {
        title: 'Secciones y cupos',
        icon: 'mdi-seat',
        to: '/app/administrador/secciones',
      },
      {
        title: 'Usuarios y roles',
        icon: 'mdi-account-cog',
        to: '/app/administrador/usuarios',
      },
    )
  }

  return items
})

function seleccionarMenu() {
  if (mobile.value) {
    drawer.value = false
  }
}

async function cerrarSesion() {
  await auth.cerrarSesion()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <v-navigation-drawer
    v-model="drawer"
    color="primary"
    :temporary="mobile"
    theme="dark"
    width="280"
  >
    <div class="d-flex align-center ga-3 pa-5">
      <v-avatar
        color="white"
        size="44"
      >
        <v-icon
          color="primary"
          size="28"
        >
          mdi-school
        </v-icon>
      </v-avatar>
      <div>
        <div class="text-subtitle-1 font-weight-bold">
          Inscripciones
        </div>
        <div class="text-caption">
          Bachillerato
        </div>
      </div>
    </div>

    <v-divider class="border-opacity-25" />

    <v-list nav>
      <v-list-item
        v-for="item in menuItems"
        :key="item.to"
        :exact="item.exact"
        :prepend-icon="item.icon"
        :title="item.title"
        :to="item.to"
        @click="seleccionarMenu"
      />
    </v-list>

    <template #append>
      <div class="pa-4">
        <v-card
          class="text-grey-darken-3"
          color="white"
          rounded="lg"
          variant="flat"
        >
          <v-card-text class="pa-3">
            <div class="text-caption text-medium-emphasis">
              Sesión actual
            </div>
            <div class="text-body-2 font-weight-medium text-truncate">
              {{ auth.nombreCompleto || 'Usuario' }}
            </div>
            <v-chip
              class="mt-2"
              color="primary"
              size="small"
              variant="tonal"
            >
              {{ etiquetaRol(auth.rol) }}
            </v-chip>
          </v-card-text>
        </v-card>
      </div>
    </template>
  </v-navigation-drawer>

  <v-app-bar
    color="white"
    elevation="1"
  >
    <v-app-bar-nav-icon @click="drawer = !drawer" />

    <v-app-bar-title class="font-weight-bold text-primary">
      Sistema de Inscripción
    </v-app-bar-title>

    <v-spacer />

    <v-menu location="bottom end">
      <template #activator="{ props }">
        <v-btn
          v-bind="props"
          icon
        >
          <v-avatar
            color="primary"
            size="38"
          >
            <span class="text-white text-body-2 font-weight-bold">
              {{ iniciales }}
            </span>
          </v-avatar>
        </v-btn>
      </template>

      <v-list>
        <v-list-item
          :subtitle="etiquetaRol(auth.rol)"
          :title="auth.nombreCompleto || 'Usuario'"
        />
        <v-divider />
        <v-list-item
          prepend-icon="mdi-logout"
          title="Cerrar sesión"
          @click="cerrarSesion"
        />
      </v-list>
    </v-menu>
  </v-app-bar>

  <v-main>
    <RouterView />
  </v-main>
</template>
