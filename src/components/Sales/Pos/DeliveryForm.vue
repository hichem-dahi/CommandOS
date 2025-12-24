<template>
  <div class="row g-3">
    <div class="col-md-6">
      <UInput
        class="bg-white"
        label="Driver name"
        v-model="delivery.driver_name"
        type="text"
        placeholder="Enter driver name"
      />
    </div>
    <div class="col-md-6">
      <UInput
        class="bg-white"
        label="Driver phone"
        v-model="delivery.phone"
        type="text"
        placeholder="Enter driver phone"
      />
    </div>
    <div class="col-md-6">
      <UInput
        class="bg-white"
        label="License plate"
        v-model="delivery.license_plate"
        type="text"
        placeholder="Enter license plate"
      />
    </div>
    <div class="col-md-6">
      <UInput
        class="bg-white"
        label="Destination"
        v-model="delivery.destination"
        type="text"
        placeholder="Enter destination"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import UInput from '@/components/UI/UInput.vue'

interface DeliveryForm {
  driver_name: string
  phone: string
  license_plate: string
  destination: string
}

const delivery = defineModel<DeliveryForm>('delivery', {
  default: () => ({
    driver_name: '',
    phone: '',
    license_plate: '',
    destination: ''
  })
})
</script>
