<template>
  <v-main>
    <v-container
      class="not-found-page"
      fluid
    >
      <v-row
        align="center"
        justify="center"
      >
        <v-col
          class="text-center"
          cols="12"
          sm="8"
          md="6"
        >
          <v-icon
            color="primary"
            size="72"
          >
            mdi-map-search
          </v-icon>
          <h1 class="text-h4 font-weight-bold mt-4">
            Página no encontrada
          </h1>
          <p class="text-body-1 text-medium-emphasis mt-2">
            La ruta que buscas no existe o fue movida.
          </p>
          <v-btn
            class="mt-6"
            color="primary"
            size="large"
            to="/"
          >
            Volver al inicio
          </v-btn>
        </v-col>
      </v-row>
    </v-container>
  </v-main>
</template>

<style scoped>
.not-found-page {
  min-height: 100vh;
}
</style>
