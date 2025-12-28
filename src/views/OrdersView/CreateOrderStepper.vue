<template>
  <v-stepper v-model="step">
    <template v-slot:default>
      <v-stepper-header>
        <template v-for="n in steps" :key="`${n}-step`">
          <v-stepper-item :complete="step > n" :step="`Step {{ n }}`" :value="n">
            {{ $t(stepLabels[n]) }}
          </v-stepper-item>
          <v-divider v-if="n !== steps[steps.length - 1]" :key="n" />
        </template>
      </v-stepper-header>

      <v-stepper-window>
        <form>
          <!-- Step 1: SelectConsumer - Only displayed if no consumer in route query -->
          <v-stepper-window-item :value="Steps.SelectConsumer">
            <SelectConsumer :clients="clients">
              <template v-slot:actions="{ v }">
                <v-card-actions>
                  <v-spacer></v-spacer>
                  <v-btn @click="nextStep(v)">{{ $t('next') }}</v-btn>
                </v-card-actions>
              </template>
            </SelectConsumer>
          </v-stepper-window-item>

          <!-- Step 3: ExtraInfo -->
          <v-stepper-window-item :value="Steps.ExtraInfo">
            <ExtraInfo>
              <template v-slot:actions="{ v }">
                <v-card-actions>
                  <v-btn @click="step--">{{ $t('back') }}</v-btn>
                  <v-spacer></v-spacer>
                  <v-btn :loading="isLoading" @click="nextStep(v)">
                    {{ $t('confirm') }}
                  </v-btn>
                </v-card-actions>
              </template>
            </ExtraInfo>
          </v-stepper-window-item>
        </form>
      </v-stepper-window>
    </template>
  </v-stepper>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useLiveQuery } from '@electric-sql/pglite-vue'

import self from '@/composables/localStore/useSelf'

import { useUpsertDeliveriesDb } from '@/composables/db/deliveries/useUpsertDeliveriesDb'
import { useUpsertOrganizationsDb } from '@/composables/db/organizations/useUpsertOrganizationsDb'

import SelectConsumer from './CreateOrderStepper/SelectConsumer.vue'
import ExtraInfo from './CreateOrderStepper/ExtraInfo.vue'

import { form, deliveryForm, clientForm, consumerType } from './CreateOrderStepper/state'

import type { Validation } from '@vuelidate/core'
import type { Tables, TablesInsert } from '@/types/database.types'
import { ConsumerType, DocumentType } from '@/models/models'

enum Steps {
  SelectConsumer = 1,
  ExtraInfo
}

const steps = [Steps.SelectConsumer, Steps.ExtraInfo] as const

const stepLabels: Record<Steps, string> = {
  [Steps.SelectConsumer]: 'Select client',
  [Steps.ExtraInfo]: 'Select document type'
}

const emits = defineEmits(['success'])

const upsertDeliveriesDb = useUpsertDeliveriesDb()
const upsertOrganizationDb = useUpsertOrganizationsDb()

const organizationsQuery = useLiveQuery<Tables<'organizations'>>(
  'SELECT * FROM public.organizations WHERE _deleted = false AND org_id = $1;',
  [self.value.current_org?.id]
)

const clients = computed(() => organizationsQuery.rows.value || [])

const step = ref(Steps.SelectConsumer)

const isLoading = computed(
  () => upsertDeliveriesDb.isLoading.value || upsertOrganizationDb.isLoading.value
)

async function nextStep(v: Validation) {
  v.$touch()
  if (!v.$invalid) {
    if (step.value === Steps.ExtraInfo) {
      if (form.document_type === DocumentType.DeliveryNote) {
        const state = await upsertDelivery(deliveryForm.value)
        const deliveryId = state?.rows[0].id
        if (deliveryId) form.delivery_id = deliveryId
      }

      form.client_id = await getOrganisation(clientForm.value)
      emits('success')
      return
    }
    step.value++
  }
}

function upsertDelivery(form?: TablesInsert<'deliveries'>) {
  if (form) upsertDeliveriesDb.form.value = [{ ...form, _synced: false }]
  return upsertDeliveriesDb.execute()
}

async function getOrganisation(form: TablesInsert<'organizations'>) {
  let orgId: string | undefined

  if (!form.id) {
    const org = (await upsertOrganization(form))?.rows?.[0]
    orgId = org?.id
  }

  return form.id ?? orgId ?? null
}

function upsertOrganization(form?: TablesInsert<'organizations'>) {
  if (form) upsertOrganizationDb.form.value = [{ ...form, _synced: false }]
  return upsertOrganizationDb.execute()
}

watch(consumerType, (newVal) => {
  if (newVal === ConsumerType.Organization) {
    form.document_type = DocumentType.Invoice
  } else if (newVal === ConsumerType.Individual) {
    form.document_type = DocumentType.Voucher
  }
})
</script>
