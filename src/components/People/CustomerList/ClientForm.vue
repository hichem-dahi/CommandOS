<template>
  <form>
    <div class="row">
      <!-- Name -->
      <div class="col-lg-6">
        <div class="form-group mb-15">
          <UInput
            class="bg_ash"
            label="Client Name"
            v-model="client.name"
            placeholder="Enter client name"
            size="sm"
            :color="$v.name.$error ? 'red' : 'primary'"
          />
          <span v-if="$v.name.$error" class="text-danger fs-12 d-block mt-1">
            {{ $v.name.$errors.map((e) => e.$message).join(', ') }}
          </span>
        </div>
      </div>

      <!-- Phone -->
      <div class="col-lg-6">
        <div class="form-group mb-15">
          <UInput
            class="bg_ash"
            label="Phone"
            v-model="client.phone"
            placeholder="Phone number"
            size="sm"
            :color="$v.phone.$error ? 'red' : 'primary'"
          />
          <span v-if="$v.phone.$error" class="text-danger fs-12 d-block mt-1">
            {{ $v.phone.$errors.map((e) => e.$message).join(', ') }}
          </span>
        </div>
      </div>

      <!-- Address -->
      <div class="col-lg-12">
        <div class="form-group mb-15">
          <UInput
            class="bg_ash"
            label="Address"
            v-model="client.address"
            placeholder="Client address"
            size="sm"
            :color="$v.address.$error ? 'red' : 'primary'"
          />
          <span v-if="$v.address.$error" class="text-danger fs-12 d-block mt-1">
            {{ $v.address.$errors.map((e) => e.$message).join(', ') }}
          </span>
        </div>
      </div>

      <!-- Toggle -->
      <button
        type="button"
        class="btn btn-link p-0 fs-14 text-primary mx-auto mb-4 d-block"
        @click="showMore = !showMore"
      >
        {{ showMore ? '− Less information' : '+ More information' }}
      </button>

      <!-- Extra fields -->
      <template v-if="showMore">
        <div class="col-lg-6" v-for="field in extraFields" :key="field.key">
          <div class="form-group mb-15">
            <UInput
              class="bg_ash"
              :label="field.label"
              v-model="client[field.key] as any"
              :type="field.type || 'text'"
              size="sm"
            />
          </div>
        </div>
      </template>
    </div>

    <!-- Actions -->
    <div class="row mt-6">
      <slot name="actions" :v="$v"></slot>
    </div>
  </form>
</template>

<script setup lang="ts">
import { ref, toRef, watch } from 'vue'
import useVuelidate from '@vuelidate/core'
import { minLength, numeric, required } from '@vuelidate/validators'

import UInput from '@/components/UI/UInput.vue'

import { defaultClientForm } from '@/views/OrdersView/CreateOrderStepper/state'

import type { TablesInsert } from '@/types/database.types'

const showMore = ref(false)

const extraFields = [
  { key: 'activity' as keyof TablesInsert<'organizations'>, label: 'Activity' },
  { key: 'nis' as keyof TablesInsert<'organizations'>, label: 'NIS', type: 'number' },
  { key: 'nif' as keyof TablesInsert<'organizations'>, label: 'NIF', type: 'number' },
  { key: 'rc' as keyof TablesInsert<'organizations'>, label: 'RC' },
  { key: 'art' as keyof TablesInsert<'organizations'>, label: 'ART' }
]

const client = defineModel<TablesInsert<'organizations'>>({ default: defaultClientForm })

const rules = {
  name: { required, minLength: minLength(3) },
  phone: { minLength: minLength(10), numeric },
  address: { minLength: minLength(10) }
}

const clientForm = toRef(() => ({
  name: client.value.name,
  phone: client.value.phone,
  address: client.value.address
}))

const $v = useVuelidate(rules, clientForm)

watch(
  () => showMore.value,
  (newVal) => {
    if (!newVal) {
      client.value.activity = null
      client.value.nif = null
      client.value.rc = null
      client.value.art = null
    }
  }
)
</script>
