<template>
  <div class="pa-4">
    <v-combobox
      :label="$t('name')"
      :items="clients"
      :error="!v$.name.$pending && v$.name.$error"
      v-model="clientForm.name"
      :item-props="itemProps"
      @update:model-value="handleCustomerChange"
    />

    <v-text-field
      :label="$t('phone')"
      :error="!v$.phone.$pending && v$.phone.$error"
      :readonly="!!clientForm.id"
      v-model="clientForm.phone"
    />

    <!-- Show more info toggle -->
    <v-btn variant="text" size="small" block class="mt-2" @click="showMoreInfo = !showMoreInfo">
      {{ showMoreInfo ? $t('show-less') : $t('show-more-info') }}
    </v-btn>

    <!-- Extra info -->
    <v-expand-transition>
      <div v-if="showMoreInfo">
        <v-row dense>
          <v-col cols="12">
            <v-text-field
              :label="$t('address')"
              v-model="clientForm.address"
              :readonly="!!clientForm.id"
            />
          </v-col>

          <v-col cols="12" md="6">
            <v-text-field
              :label="$t('activity')"
              v-model="clientForm.activity"
              :readonly="!!clientForm.id"
            />
          </v-col>

          <v-col cols="12" md="6">
            <v-text-field
              :label="$t('NIS')"
              v-model.number="clientForm.nis"
              :readonly="!!clientForm.id"
            />
          </v-col>

          <v-col cols="12" md="6">
            <v-text-field
              :label="$t('NIF')"
              v-model.number="clientForm.nif"
              :readonly="!!clientForm.id"
            />
          </v-col>

          <v-col cols="12" md="6">
            <v-text-field :label="$t('RC')" v-model="clientForm.rc" :readonly="!!clientForm.id" />
          </v-col>

          <v-col cols="12" md="6">
            <v-text-field :label="$t('ART')" v-model="clientForm.art" :readonly="!!clientForm.id" />
          </v-col>
        </v-row>
      </div>
    </v-expand-transition>
  </div>

  <slot name="actions" :v="v$"></slot>
</template>

<script setup lang="ts">
import { ref, toRef } from 'vue'
import { isString } from 'lodash'
import useVuelidate from '@vuelidate/core'
import { minLength, numeric, required } from '@vuelidate/validators'

import { clientForm, defaultClientForm } from './state'

import type { Tables } from '@/types/database.types'

const showMoreInfo = ref(false)

const props = defineProps<{
  readonly clients: ReadonlyArray<Tables<'organizations'>>
}>()

const rules = {
  name: {
    required
  },
  phone: {
    numeric,
    minLength: minLength(10)
  }
}

// Initialize the Vuelidate validation instance
const v$ = useVuelidate(
  rules,
  toRef(() => clientForm.value)
)

const itemProps = (item: Tables<'organizations'>) => {
  if (isString(item)) return item
  return {
    title: item.name,
    subtitle: item.phone
  }
}

function handleCustomerChange(item: any) {
  if (!clientForm.value) return

  clientForm.value.name = ''
  clientForm.value.phone = ''

  const existingClient = item?.id ? props.clients.find((c) => item.id === c.id) : null

  if (existingClient) {
    clientForm.value = { ...existingClient }
  } else if (isString(item)) {
    clientForm.value = { ...defaultClientForm(), name: item }
  }
}
</script>
