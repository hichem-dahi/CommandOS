<template>
  <v-responsive>
    <v-app>
      <AppBar v-model:drawer="drawer" />

      <v-main>
        <v-navigation-drawer width="200" v-model="drawer">
          <MenuBar />
        </v-navigation-drawer>

        <v-container>
          <router-view></router-view>
        </v-container>
      </v-main>
    </v-app>
    <BannerBar />
  </v-responsive>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTitle } from '@vueuse/core'

import self from '@/composables/localStore/useSelf'

import MenuBar from './HomeView/MenuBar.vue'
import AppBar from './HomeView/AppBar.vue'
import BannerBar from './HomeView/BannerBar.vue'

const title = computed(() => `CommandOS: ${self.value.current_user?.name || 'Dashboard'}`)

useTitle(title)

const drawer = ref(true)
</script>
