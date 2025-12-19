<template>
  <PreLoader />
  <SettingSidebar />
  <router-view />
</template>
<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { providePGlite } from '@electric-sql/pglite-vue'
import { PGliteWorker } from '@electric-sql/pglite/worker'
import { live, type LiveNamespace } from '@electric-sql/pglite/live'

import { supabase } from './supabase/supabase'

import { useGetProfileApi } from './composables/api/auth/useGetProfileApi'
import self, { Subscription } from './composables/localStore/useSelf'

import SettingSidebar from './components/Layouts/SettingSidebar.vue'
import PreLoader from './components/Layouts/PreLoader.vue'

type PGliteWithLive = PGliteWorker & { live: LiveNamespace }

const db = new PGliteWorker(
  new Worker(new URL('./pglite/pglite.ts', import.meta.url), {
    type: 'module'
  }),
  {
    extensions: { live }
  }
) as PGliteWithLive

providePGlite(db)

const router = useRouter()

const getProfileApi = useGetProfileApi()

onMounted(async () => {
  supabase.auth.onAuthStateChange((_, _session) => {
    if (_session) {
      self.value.session = _session
    }
    getProfileApi.userId.value = self.value.session?.user.id
    getProfileApi.execute()
  })
})

watch(
  () => getProfileApi.isReady.value,
  async (isSuccess) => {
    if (isSuccess && getProfileApi.data.value) {
      self.value.user = getProfileApi.data.value
    }
    if (!self.value.user?.full_name && self.value.subscription !== Subscription.FREE) {
      router.push({ name: 'auth' })
      return
    }
    if (!self.value.current_org) {
      router.push({ name: 'organizations' })
      return
    }
  }
)
</script>
