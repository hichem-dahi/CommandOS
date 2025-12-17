<template>
  <v-card>
    <v-card-actions>
      <v-btn block variant="tonal" :loading="isScanning" color="blue" @click="activateScanner">
        {{ $t('start-scanning') }}
      </v-btn>
    </v-card-actions>
    <v-card-text>
      <video
        ref="videoRef"
        class="barcode-video"
        height="300"
        width="300"
        autoplay
        playsinline
      ></video>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { ref, onBeforeUnmount, onMounted } from 'vue'
import { BarcodeDetector } from 'barcode-detector/pure'

let videoStream: MediaStream | null = null
let intervalId: ReturnType<typeof setInterval> | null = null

const emits = defineEmits<{
  (event: 'detected', value: string): void
}>()

const videoRef = ref<HTMLVideoElement | null>(null)
const isScanning = ref(false)

// Function to activate the barcode scanner
const activateScanner = async () => {
  try {
    if (!videoRef.value) return
    if (intervalId) {
      clearInterval(intervalId)
    }
    isScanning.value = true
    intervalId = setInterval(async () => {
      if (videoRef.value && isScanning.value) {
        await detectBarcodes(videoRef.value)
      }
    }, 200)
  } catch (err) {
    console.error('Error activating scanner:', err)
    isScanning.value = false
  }
}

const stopScanner = () => {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
  isScanning.value = false
}

onMounted(async () => {
  await setUpVideoRef()
})

async function setUpVideoRef() {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.error('Camera API not available')
      return
    }

    // Request access to the back camera on Android devices
    videoStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'environment'
      }
    })

    // Launch video camera and set focus continuous
    if (videoRef.value) {
      videoRef.value.srcObject = videoStream
      videoRef.value.setAttribute('playsinline', 'true')
      await videoRef.value.play()

      const track = videoStream.getVideoTracks()[0] as any
      if (track && track.getCapabilities) {
        const capabilities = track.getCapabilities() as any
        if (capabilities?.focusMode) {
          const focusMode = capabilities.focusMode.includes('continuous')
            ? 'continuous'
            : capabilities.focusMode.includes('auto')
              ? 'auto'
              : null
          if (focusMode) {
            try {
              await track.applyConstraints({ advanced: [{ focusMode }] })
            } catch (constraintErr) {
              console.warn('Could not set focus mode:', constraintErr)
            }
          }
        }
      }
    }
  } catch (err: any) {
    console.error('Error setting up camera:', err)
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      alert('Camera permission denied. Please allow camera access to scan barcodes.')
    } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      alert('No camera found. Please connect a camera device.')
    } else {
      alert('Error accessing camera: ' + (err.message || 'Unknown error'))
    }
    isScanning.value = false
  }
}

const barcodeDetector = new BarcodeDetector()

const detectBarcodes = async (videoElement: HTMLVideoElement) => {
  try {
    if (!isScanning.value || videoElement.readyState !== videoElement.HAVE_ENOUGH_DATA) {
      return
    }
    const barcodes = await barcodeDetector.detect(videoElement)
    if (barcodes.length > 0) {
      const barcode = barcodes[0]
      if (barcode.rawValue) {
        console.log('Detected barcode:', barcode.rawValue)
        emits('detected', barcode.rawValue)
        stopScanner()
      }
    }
  } catch (err) {
    console.error('Error detecting barcodes:', err)
  }
}

const closeScanner = () => {
  stopScanner()
  if (videoStream) {
    videoStream.getTracks().forEach((track) => track.stop())
    videoStream = null
  }
  if (videoRef.value) {
    videoRef.value.srcObject = null
  }
}

onBeforeUnmount(() => {
  closeScanner()
})
</script>

<style scoped>
.barcode-video {
  width: 100%; /* Makes the video fill the available width */
  max-height: 500px; /* Ensures the height does not exceed 500px */
  object-fit: cover; /* Ensures the video scales proportionally to fit the container */
  border: 1px solid #ccc; /* Optional styling for better visuals */
}
</style>
