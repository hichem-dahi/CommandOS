<template>
  <div class="language-dropdown" ref="dropdownRef">
    <button
      class="dropdown-toggle text-start text-black-emphasis d-flex align-items-center p-0 position-relative bg-transparent border-0 transition lh-1"
      type="button"
      @click="toggleDropdown"
      :aria-expanded="isDropdownOpen"
      :aria-label="$t('select-language')"
    >
      <img src="../../../assets/img/icons/globe.svg" alt="globe" />
    </button>
    <div
      v-show="isDropdownOpen"
      class="dropdown-menu rounded-1 bg-white border-0 start-auto end-0"
      :class="{ show: isDropdownOpen }"
    >
      <ul class="list-style dropdown-body">
        <li class="position-relative">
          <button
            class="flag-item border-0 bg-transparent text-start d-flex align-items-center p-0 w-100"
            :class="{ active: currentLocale === 'en' }"
            @click="changeLanguage('en')"
          >
            <img src="../../../assets/img/flags/uk.webp" alt="English" />
            <span class="text-title fs-14 d-block ms-3">{{ $t('english') }}</span>
            <span v-if="currentLocale === 'en'" class="ms-auto">✓</span>
          </button>
        </li>
        <li class="position-relative">
          <button
            class="flag-item border-0 bg-transparent text-start d-flex align-items-center p-0 w-100"
            :class="{ active: currentLocale === 'fr' }"
            @click="changeLanguage('fr')"
          >
            <img src="../../../assets/img/flags/france.webp" alt="French" />
            <span class="text-title fs-14 d-block ms-3">{{ $t('french') }}</span>
            <span v-if="currentLocale === 'fr'" class="ms-auto">✓</span>
          </button>
        </li>
        <li class="position-relative">
          <button
            class="flag-item border-0 bg-transparent text-start d-flex align-items-center p-0 w-100"
            :class="{ active: currentLocale === 'ar' }"
            @click="changeLanguage('ar')"
          >
            <div class="flag-placeholder" v-if="!hasArabicFlag">
              <span class="flag-emoji">🇸🇦</span>
            </div>
            <img v-else src="../../../assets/img/flags/arabic.webp" alt="Arabic" />
            <span class="text-title fs-14 d-block ms-3">{{ $t('arabic') }}</span>
            <span v-if="currentLocale === 'ar'" class="ms-auto">✓</span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLanguage } from '@/composables/useLanguage'

const { locale } = useI18n()
const { changeLanguage: switchLanguage } = useLanguage()

const currentLocale = computed(() => locale.value)
const hasArabicFlag = ref(false)
const isDropdownOpen = ref(false)
const dropdownRef = ref<HTMLElement | null>(null)

// Check if Arabic flag exists
onMounted(() => {
  const img = new Image()
  img.onload = () => { hasArabicFlag.value = true }
  img.onerror = () => { hasArabicFlag.value = false }
  img.src = '/src/assets/img/flags/arabic.webp'
})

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

const changeLanguage = (lang: 'en' | 'fr' | 'ar') => {
  switchLanguage(lang)
  closeDropdown()
}
</script>

<style lang="scss" scoped>
.language-dropdown {
  position: relative;
  
  .dropdown-menu {
    position: absolute;
    top: 100%;
    right: 0;
    width: 225px;
    font-size: 14px;
    box-shadow: 0px 4px 34px rgba(101, 96, 240, 0.1);
    margin-top: 19px !important;
    margin-right: -10px !important;
    z-index: 1000;
    opacity: 0;
    visibility: hidden;
    transform: translateY(-10px);
    transition: all 0.2s ease-in-out;
    
    &.show {
      opacity: 1;
      visibility: visible;
      transform: translateY(0);
    }
    
    .dropdown-body {
      padding: 15px 30px;
      li {
        position: relative;
        border-bottom: 1px solid rgba(0, 0, 0, 0.1);
        margin-bottom: 15px;
        padding-bottom: 15px;
        &:last-child {
          padding-bottom: 0;
          margin-bottom: 0;
          border-bottom: none;
        }
        button {
          cursor: pointer;
          transition: background-color 0.2s;
          padding: 5px;
          border-radius: 4px;
          
          &:hover {
            background-color: rgba(0, 0, 0, 0.05);
          }
          
          &.active {
            background-color: rgba(101, 96, 240, 0.1);
            font-weight: 600;
          }
          
          img, .flag-placeholder {
            max-width: 40px;
            width: 40px;
            height: 30px;
            object-fit: cover;
            border-radius: 2px;
          }
          
          .flag-placeholder {
            display: flex;
            align-items: center;
            justify-content: center;
            background-color: #f0f0f0;
            
            .flag-emoji {
              font-size: 24px;
            }
          }
        }
      }
    }
  }
}

</style>