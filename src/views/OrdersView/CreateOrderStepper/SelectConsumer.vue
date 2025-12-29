<template>
  <v-card class="pa-4">
    <v-text-field
      :label="$t('name')"
      :error="!v$.name.$pending && v$.name.$error"
      v-model="clientForm.name"
    />

    <v-text-field
      :label="$t('phone')"
      :error="!v$.phone.$pending && v$.phone.$error"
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
    <v-card-actions> <slot name="actions" :v="v$" :form="clientForm"></slot></v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { ref, toRef } from 'vue'
import useVuelidate from '@vuelidate/core'
import { minLength, numeric, required } from '@vuelidate/validators'

import { clientForm } from './state'

const showMoreInfo = ref(false)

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
</script>
