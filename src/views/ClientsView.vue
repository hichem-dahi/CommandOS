<template>
  <v-btn
    class="my-5"
    variant="tonal"
    size="small"
    :append-icon="mdiPlus"
    :to="{ name: 'create-client' }"
    >{{ $t('add-client') }}
  </v-btn>
  <v-row v-for="(_, i) in organizations" :key="i">
    <v-col sm="12" md="6">
      <ClientCard v-model="organizations[i]" />
    </v-col>
  </v-row>
  <v-row v-for="(_, i) in individuals" :key="i">
    <v-col sm="12" md="6">
      <ClientCard v-model="individuals[i]" />
    </v-col>
  </v-row>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLiveQuery } from '@/composables/pouchdb/useLiveQuery'
import { mdiPlus } from '@mdi/js'

import self from '@/composables/localStore/useSelf'

import ClientCard from '@/views/ClientsView/ClientCard.vue'

import type { Tables } from '@/types/database.types'

const organizationsQuery = useLiveQuery<'organizations'>('organizations', {
  orgId: self.value.current_warehouse?.id || undefined,
  selector: {
    _deleted: { $ne: true },
    org_id: self.value.current_warehouse?.id || null
  } as any
})

const individualsQuery = useLiveQuery<'individuals'>('individuals', {
  orgId: self.value.current_warehouse?.id || undefined,
  selector: {
    _deleted: { $ne: true },
    warehouse_id: self.value.current_warehouse?.id || null
  } as any
})

const individuals = computed(
  () => individualsQuery.rows.value as unknown as Tables<'individuals'>[]
)
const organizations = computed(
  () => organizationsQuery.rows.value as unknown as Tables<'organizations'>[]
)
</script>
