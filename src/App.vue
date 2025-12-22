<template>
  <PreLoader />
  <SettingSidebar />
  <router-view />
</template>
<script setup lang="ts">
import { watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { providePouchDB } from './composables/pouchdb/usePouchDB'
import { startSync } from './pouchdb/sync'
import { initializeIndexes } from './pouchdb/indexes'

import self, { Subscription } from './composables/localStore/useSelf'

import SettingSidebar from './components/Layouts/SettingSidebar.vue'
import PreLoader from './components/Layouts/PreLoader.vue'

// Provide PouchDB to all child components
providePouchDB()

// Initialize PouchDB indexes on app startup
onMounted(async () => {
  try {
    await initializeIndexes()
  } catch (error) {
    console.warn('Failed to initialize indexes:', error)
  }
})

const router = useRouter()

// Watch for user authentication to start sync
watch(
  () => self.value.current_user,
  async (user) => {
    if (user) {
      // Start PouchDB sync when user is authenticated
      // Sync will fail gracefully if CouchDB is not available
      try {
        await startSync()
      } catch (error) {
        // Sync errors are handled internally, app continues in offline mode
        console.warn('Sync initialization failed, continuing in offline mode:', error)
      }
    } else {
      // Redirect to auth if not authenticated
      if (router.currentRoute.value.name !== 'auth' && router.currentRoute.value.name !== 'auth-alt') {
        router.push({ name: 'auth' })
      }
    }
  },
  { immediate: true }
)

// Check authentication on route changes
router.beforeEach((to, from, next) => {
  const isAuthenticated = !!self.value.current_user
  const isAuthRoute = to.name === 'auth' || to.name === 'auth-alt'
  const requiresAdmin = to.meta.requiresAdmin === true
  const isAdmin = self.value.current_user?.role === 'admin'

  if (!isAuthenticated && !isAuthRoute) {
    // Redirect to auth if not authenticated
    next({ name: 'auth' })
  } else if (isAuthenticated && isAuthRoute) {
    // Redirect to POS (main page) if already authenticated
    next({ name: 'PosPage' })
  } else if (requiresAdmin && !isAdmin) {
    // Redirect if admin access required but user is not admin
    next({ name: 'PosPage' })
  } else {
    next()
  }
})
</script>
