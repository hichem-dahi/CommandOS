<template>
  <div class="barcode-wrapper">
    <div v-if="!model || !model.trim()" class="text-center text-medium-emphasis pa-8">
      {{
        $t('no-barcode-available') ||
        'No barcode available. Please generate or scan a barcode first.'
      }}
    </div>
    <div v-else id="barcode-container" class="barcode-container">
      <svg ref="barcodeRef"></svg>
      <div class="barcode-actions mt-4 no-print">
        <v-btn variant="text" size="small" @click="printBarcode">{{ $t('print') }}</v-btn>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, onMounted } from 'vue'

import { constructBarcodeRefSvg } from '@/helpers/constructBarcodeSvg'

import type { TablesInsert } from '@/types/database.types'

const model = defineModel<string | null>('barcode')
const props = defineProps<{
  product: TablesInsert<'products'>
  density?: string // Legacy prop, kept for compatibility
}>()

const barcodeRef = ref<SVGSVGElement | null>(null)

// Regenerate barcode when barcode/product changes
watch(
  [() => model.value, () => props.product],
  async ([barcode, product]) => {
    if (barcodeRef.value && barcode && product) {
      // Wait for next tick to ensure SVG element is rendered
      await nextTick()
      try {
        constructBarcodeRefSvg(barcodeRef.value, barcode, product)
      } catch (error) {
        console.error('Error generating barcode:', error)
      }
    } else if (barcodeRef.value && !barcode) {
      barcodeRef.value.innerHTML = ''
    }
  },
  { immediate: true }
)

// Generate barcode on mount if data is available
onMounted(async () => {
  if (barcodeRef.value && model.value && props.product) {
    await nextTick()
    try {
      constructBarcodeRefSvg(barcodeRef.value, model.value, props.product)
    } catch (error) {
      console.error('Error generating barcode on mount:', error)
    }
  }
})

const printBarcode = async () => {
  // Get only the SVG element, not the container with buttons
  const svgElement = barcodeRef.value
  if (!svgElement) {
    console.error('Barcode SVG not found')
    return
  }

  // Clone the SVG to avoid modifying the original
  const svgClone = svgElement.cloneNode(true) as SVGSVGElement

  // Create a new window for printing
  const printWindow = window.open('', '', 'width=800,height=600')
  if (!printWindow) {
    console.error('Failed to open print window')
    return
  }

  // Write the HTML content to the new window
  printWindow.document.write(`
    <html>
      <head>
        <title>Print Barcode</title>
        <style>
          body {
            margin: 0;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            width: 100%;
            height: 100vh;
          }
          svg {
            max-width: 100%;
            height: auto;
            display: block;
          }
          @media print {
            body {
              margin: 0;
              padding: 0;
            }
            svg {
              width: 100% !important;
              height: auto !important;
              max-width: 100% !important;
              image-rendering: pixelated;
            }
          }
        </style>
      </head>
      <body>
        ${svgClone.outerHTML}
      </body>
    </html>
  `)

  // Wait for the content to load before printing
  printWindow.document.close()
  setTimeout(() => {
    printWindow.print()
    setTimeout(() => {
      printWindow.close()
    }, 100)
  }, 100)
}
</script>

<style scoped>
.barcode-wrapper {
  width: 100%;
}

.barcode-container {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  margin: auto;
  text-align: center;
  min-height: 200px;
  padding: 20px;
  border: 1px solid #dddddd;
}

.barcode-container svg {
  max-width: 100%;
  height: auto;
  display: block;
}

.barcode-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
}

@media print {
  .no-print {
    display: none !important;
  }
}
</style>
