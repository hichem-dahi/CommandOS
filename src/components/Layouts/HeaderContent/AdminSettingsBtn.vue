<template>
  <div v-if="isAdmin" class="option-item">
    <router-link
      to="/admin-settings"
      class="admin-settings-btn d-flex flex-column justify-content-center align-items-center"
      title="Admin Settings"
    >
      <v-icon color="white" size="20">mdi-cog</v-icon>
    </router-link>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import self from '@/composables/localStore/useSelf'

const isAdmin = computed(() => {
  return self.value.current_user?.role === 'admin'
})
</script>

<style lang="scss" scoped>
.admin-settings-btn {
  width: 40px;
  height: 40px;
  border-radius: 7px;
  background: var(
    --Purple-Gradient,
    linear-gradient(132deg, #4f46e5 4.27%, #6366f1 100%)
  );
  box-shadow: 0px 4px 20px 0px rgba(91, 89, 236, 0.2);
  text-decoration: none;
  transition: transform 0.2s;
  
  &:hover {
    transform: scale(1.05);
  }
}
</style>

