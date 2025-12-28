<template>
  <div class="profile-dropdown" ref="dropdownRef">
    <button
      class="dropdown-toggle text-start text-black-emphasis d-flex align-items-center p-0 position-relative bg-transparent border-0 transition lh-1"
      type="button"
      @click="toggleDropdown"
      aria-expanded="false"
    >
      <img src="../../../assets/img/admin.webp" alt="admin" />

      <span class="md-none">
        <span class="d-block fw-bold text-title">{{ currentUserName || $t('user') }}</span>
        <span class="text-paragraph fs-14">{{ currentUserRole || $t('employee') }}</span>
      </span>
    </button>
    <div 
      v-show="isDropdownOpen"
      class="dropdown-menu top-1 shadow-none border-0"
      :class="{ show: isDropdownOpen }"
    >
      <ul class="list-style">
        <li class="fs-14 d-block transition">
          <router-link to="/my-profile" class="d-block" @click="closeDropdown">{{ $t('my-profile') }}</router-link>
        </li>
        <li class="fs-14 d-block transition">
          <router-link to="/admin-settings" class="d-block" @click="closeDropdown">{{ $t('settings') }}</router-link>
        </li>
        <li class="fs-14 d-block transition">
          <a @click="logout" href="#" class="d-block" style="cursor: pointer">{{ $t('logout') }}</a>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import self, { resetLocalAuth } from '@/composables/localStore/useSelf'

const router = useRouter()
const warehouse = computed(() => self.value.current_warehouse)
const currentUserName = computed(() => self.value.current_user?.name || 'User')
const currentUserRole = computed(() => {
  const role = self.value.current_user?.role || 'employee'
  return role.charAt(0).toUpperCase() + role.slice(1) // Capitalize first letter
})
const isDropdownOpen = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)

function toggleDropdown() {
  isDropdownOpen.value = !isDropdownOpen.value
}

function closeDropdown() {
  isDropdownOpen.value = false
}

// Click outside handler
function handleClickOutside(event: Event) {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target as Node)) {
    closeDropdown()
  }
}

// Close dropdown on escape key
function handleEscape(e: KeyboardEvent) {
  if (e.key === 'Escape' && isDropdownOpen.value) {
    closeDropdown()
  }
}

onMounted(() => {
  document.addEventListener('keydown', handleEscape)
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleEscape)
  document.removeEventListener('click', handleClickOutside)
})

function logout(event: Event) {
  event.preventDefault()
  event.stopPropagation()
  
  try {
    // Clear all local storage data
    resetLocalAuth()
    
    // Clear warehouse and store
    self.value.current_warehouse = undefined
    self.value.current_store = undefined
    
    // Close dropdown
    closeDropdown()
    
    // Navigate to auth page
    router.push({ name: 'auth' }).catch((err) => {
      console.error('Router navigation error:', err)
      // Fallback: force page reload
      window.location.href = '/auth'
    })
  } catch (error) {
    console.error('Logout error:', error)
    // Fallback: force page reload
    window.location.href = '/auth'
  }
}
</script>

<style lang="scss" scoped>
.profile-dropdown {
  position: relative;
  
  img {
    border-radius: 5px;
    margin-right: 10px;
  }
  .dropdown-toggle {
    &:after {
      display: none;
    }
  }
  span {
    &:nth-child(1) {
      margin-bottom: 5px;
    }
    &:nth-child(2) {
      color: #8a939b;
    }
  }
  .dropdown-menu {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 10px;
    min-width: 200px;
    background: white;
    box-shadow: 0 0 15px rgba(0, 0, 0, 0.15) !important;
    padding: 14px 20px;
    z-index: 1000;
    border-radius: 4px;
    
    &.show {
      display: block !important;
    }
    
    ul {
      list-style: none;
      padding: 0;
      margin: 0;
      
      li {
        margin-bottom: 7px;
        padding-bottom: 7px;
        border-bottom: 1px solid rgba(0, 0, 0, 0.03);
        &:last-child {
          margin-bottom: 0;
          padding-bottom: 0;
          border-bottom: none;
        }
        a {
          text-decoration: none;
          color: inherit;
          display: block;
          transition: all 0.2s;
          &:hover {
            color: var(--secondaryColor);
            padding-left: 5px;
          }
        }
      }
    }
  }
}
</style>
