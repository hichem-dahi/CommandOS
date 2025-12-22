<template>
  <form>
    <div class="row">
      <!-- Name -->
      <div class="col-lg-6">
        <div class="form-group mb-15">
          <label class="d-block fs-14 text-black mb-10">Client Name</label>
          <input
            v-model="client.name"
            type="text"
            class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 border-0"
            :class="{ 'border-danger': $v.name.$error }"
            placeholder="Enter client name"
            required
          />
          <span v-if="$v.name.$error" class="text-danger fs-12 d-block mt-1">
            {{ $v.name.$errors.map((e) => e.$message).join(', ') }}
          </span>
        </div>
      </div>

      <!-- Phone -->
      <div class="col-lg-6">
        <div class="form-group mb-15">
          <label class="d-block fs-14 text-black mb-10">Phone</label>
          <input
            v-model.number="client.phone"
            type="number"
            class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 border-0"
            :class="{ 'border-danger': $v.phone.$error }"
            placeholder="Phone number"
          />
          <span v-if="$v.phone.$error" class="text-danger fs-12 d-block mt-1">
            {{ $v.phone.$errors.map((e) => e.$message).join(', ') }}
          </span>
        </div>
      </div>
      <div class="col-lg-12">
        <div class="form-group mb-15">
          <label class="d-block fs-14 text-black mb-10">Address</label>
          <input
            v-model="client.address"
            type="text"
            class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 border-0"
            :class="{ 'border-danger': $v.address.$error }"
            placeholder="Client address"
          />
          <span v-if="$v.address.$error" class="text-danger fs-12 d-block mt-1">
            {{ $v.address.$errors.map((e) => e.$message).join(', ') }}
          </span>
        </div>
      </div>

      <!-- ➕ More info toggle -->
      <button
        type="button"
        class="btn btn-link p-0 fs-14 text-primary mx-auto mb-6 d-block"
        @click="showMore = !showMore"
      >
        <span v-if="!showMore">+ More information</span>
        <span v-else>− Less information</span>
      </button>
      <!-- Extra fields -->
      <template v-if="showMore">
        <div class="col-lg-6">
          <div class="form-group mb-15">
            <label class="d-block fs-14 text-black mb-10">Activity</label>
            <input
              v-model="client.activity"
              type="text"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 border-0"
            />
          </div>
        </div>

        <div class="col-lg-6">
          <div class="form-group mb-15">
            <label class="d-block fs-14 text-black mb-10">NIF</label>
            <input
              v-model="client.nif"
              type="number"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 border-0"
            />
          </div>
        </div>
        <div class="col-lg-6">
          <div class="form-group mb-15">
            <label class="d-block fs-14 text-black mb-10">NIF</label>
            <input
              v-model="client.nif"
              type="number"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 border-0"
            />
          </div>
        </div>

        <div class="col-lg-6">
          <div class="form-group mb-15">
            <label class="d-block fs-14 text-black mb-10">RC</label>
            <input
              v-model="client.rc"
              type="text"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 border-0"
            />
          </div>
        </div>

        <div class="col-lg-6">
          <div class="form-group mb-15">
            <label class="d-block fs-14 text-black mb-10">ART</label>
            <input
              v-model="client.art"
              type="text"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 border-0"
            />
          </div>
        </div>
        <div class="col-lg-6"></div>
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

import { defaultClientForm } from '@/views/OrdersView/CreateOrderStepper/state'

import type { TablesInsert } from '@/types/database.types'

const showMore = ref(false)

const client = defineModel<TablesInsert<'organizations'>>({ default: defaultClientForm })

const rules = {
  name: { required, minLength: minLength(3) },
  phone: { minLength: minLength(10), numeric },
  address: { minLength: minLength(10) }
}

const clientForm = toRef(() => ({
  name: client.value.name,
  phone: client.value.phone,
  address: client.value.address || '' // Provide a default if optional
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
