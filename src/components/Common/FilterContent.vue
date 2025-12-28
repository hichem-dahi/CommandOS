<template>
  <div class="row gx-0 mb-30">
    <div class="col-md-6">
      <div class="filter-left d-flex align-items-center flex-wrap">
        <form class="search-area position-relative w-sm-100" @submit.prevent>
          <UInput
            type="text"
            :placeholder="$t('search-on-table')"
            class="h-55"
            :model-value="search"
            @update:modelValue="onSearchChange"
          />

          <button type="submit" class="position-absolute top-0 end-0 h-100 px-2">
            <img src="../../assets/img/icons/search.svg" alt="Image" />
          </button>
        </form>
      </div>
    </div>
    <div class="col-md-6">
      <div class="filter-right d-flex align-items-center justify-content-md-end flex-wrap">
        <button
          v-if="exportData && exportColumns"
          @click="handleExcelExport"
          class="btn style-three"
          type="button"
        >
          {{ $t('excel') }}
        </button>
        <button
          v-if="exportData && exportColumns"
          @click="handlePDFExport"
          class="btn style-four"
          type="button"
        >
          {{ $t('pdf') }}
        </button>
        <div class="btn style-five upload-btn">
          {{ $t('import') }}
          <img src="../../assets/img/icons/download.svg" alt="Image" />
          <input type="file" name="myfile" />
        </div>
        <router-link 
          v-if="btnLink && (requiredPermission ? can(requiredPermission) : true)" 
          :to="btnLink" 
          class="btn style-one"
        >
          {{ $t('create') }} {{ btnText }}
          <img src="../../assets/img/icons/add-circle.svg" alt="Image" />
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import UInput from '@/components/UI/UInput.vue'
import { exportToExcel, exportToPDF } from '@/utils/exportUtils'
import { usePermissions } from '@/composables/permissions/usePermissions'
import type { Permission } from '@/types/permissions'

const { t } = useI18n()

const props = defineProps({
  btnText: String,
  btnLink: String,
  requiredPermission: {
    type: String as () => Permission | undefined,
    default: undefined
  },
  exportData: {
    type: Array,
    default: null
  },
  exportColumns: {
    type: Array as () => { key: string; label: string }[],
    default: null
  },
  exportTitle: {
    type: String,
    default: 'Export'
  },
  exportFilename: {
    type: String,
    default: 'export'
  },
  search: {
    type: String,
    default: ''
  }
})

const { can } = usePermissions()

const emit = defineEmits(['update:search'])

const isExporting = ref(false)

function onSearchChange(val: string) {
  emit('update:search', val)
}

async function handleExcelExport() {
  if (!props.exportData || !props.exportColumns) return
  
  isExporting.value = true
  try {
    exportToExcel(
      props.exportData as any[],
      props.exportColumns,
      `${props.exportFilename || 'export'}.xlsx`
    )
  } catch (error) {
    console.error('Excel export error:', error)
    alert(t('export-failed') || 'Failed to export to Excel. Please try again.')
  } finally {
    isExporting.value = false
  }
}

async function handlePDFExport() {
  if (!props.exportData || !props.exportColumns) return
  
  isExporting.value = true
  try {
    await exportToPDF(
      props.exportData as any[],
      props.exportColumns,
      props.exportTitle || 'Export',
      `${props.exportFilename || 'export'}.pdf`
    )
  } catch (error) {
    console.error('PDF export error:', error)
    alert(t('export-failed') || 'Failed to export to PDF. Please try again.')
  } finally {
    isExporting.value = false
  }
}
</script>

<style lang="scss" scoped>
.filter-left {
  button {
    margin-right: 10px;
  }
  .search-area {
    input {
      padding-left: 20px;
      &::placeholder {
        opacity: 0.8;
      }
    }
  }
}
.filter-right {
  a {
    margin-right: 10px;
    &:last-child {
      margin-right: 0;
    }
  }
  div,
  button {
    margin-right: 10px;
  }
}

@media only screen and (max-width: 767px) {
  .filter-left {
    .btn {
      margin-bottom: 15px;
    }
  }
  .filter-right {
    a,
    div,
    button {
      margin-bottom: 10px;
    }
  }
}

@media only screen and (min-width: 768px) and (max-width: 991px) {
  .filter-right {
    width: calc(100% + 20px);
    margin-left: -20px;
  }
}

@media only screen and (max-width: 991px) {
  .filter-left {
    margin-bottom: 20px;
  }
}

@media only screen and (min-width: 992px) {
  .filter-left {
    .search-area {
      width: 320px;
    }
  }
}

@media only screen and (min-width: 1400px) {
  .filter-left {
    button {
      margin-right: 15px;
    }
    .search-area {
      width: 320px;
    }
  }
  .filter-right {
    a,
    div,
    button {
      margin-right: 15px;
    }
  }
}
</style>
