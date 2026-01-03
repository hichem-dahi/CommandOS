<template>
  <v-card v-if="client" class="pa-4 pb-0 mx-auto" :prepend-icon="mdiAccount" :title="client?.name">
    <v-card-subtitle style="line-height: 150%">
      <div v-if="'address' in client">{{ $t('address') }}: {{ client?.address }}</div>
      <div>
        {{ $t('phone') }}: <a :href="`tel:${client?.phone}`">{{ client?.phone }}</a>
      </div>
    </v-card-subtitle>

    <v-card-actions>
      <v-spacer></v-spacer>

      <v-btn
        v-if="client.id"
        size="small"
        :append-icon="mdiHistory"
        variant="plain"
        :to="{
          name: 'client-history',
          query: { client_id: client.id }
        }"
      >
        {{ $t('history') }}
      </v-btn>
    </v-card-actions>

    <template v-slot:append>
      <v-menu>
        <template v-slot:activator="{ props }">
          <v-btn class="ml-auto" v-bind="props" variant="text" :icon="mdiDotsVertical" />
        </template>
        <v-list density="compact">
          <v-list-item @click="deleteDialog = true">
            <v-list-item-title>{{ $t('delete') }}</v-list-item-title>
          </v-list-item>
          <v-list-item @click="editDialog = true">
            <v-list-item-title>{{ $t('modify') }}</v-list-item-title>
          </v-list-item>
        </v-list>
      </v-menu>
    </template>
    <DeleteItemModal v-model="deleteDialog" @confirm="deleteClient" @close="deleteDialog = false" />
    <v-dialog max-width="500px" v-model="editDialog">
      <ClientForm :title="$t('modify-client')" v-model="proxyForm">
        <template v-slot:actions>
          <v-btn block :loading="upsertClientDb.isLoading.value" @click="submitForm()">
            {{ $t('confirm') }}
          </v-btn>
        </template>
      </ClientForm>
    </v-dialog>
  </v-card>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { clone } from 'lodash'
import useVuelidate from '@vuelidate/core'
import { mdiAccount, mdiDotsVertical, mdiHistory } from '@mdi/js'

import DeleteItemModal from '@/views/OrderView/DeleteItemModal.vue'
import ClientForm from './ClientForm.vue'

import { useSoftDeleteOrganizationsDB } from '@/composables/db/organizations/useSoftDeleteOrganizationsDb'
import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'

import type { Tables } from '@/types/database.types'

const $v = useVuelidate()

const props = defineProps<{ client: Tables<'organizations'> }>()
const proxyForm = ref(clone(props.client))

const softDeleteOrganizationsDb = useSoftDeleteOrganizationsDB()
const upsertClientDb = useUpsertDataDb<Tables<'organizations'>>('organizations')

const deleteDialog = ref(false)
const editDialog = ref(false)

function deleteClient() {
  if (props.client.id) softDeleteOrganizationsDb.ids.value = [props.client.id]
  softDeleteOrganizationsDb.execute()
}

async function submitForm() {
  $v.value.$touch()
  if (!$v.value.$invalid) {
    upsertClientDb.execute([{ ...proxyForm.value, _synced: false }])
  }
}

upsertClientDb.onSuccess(() => {
  editDialog.value = false
})

watch(
  () => softDeleteOrganizationsDb.isSuccess.value,
  (isSuccess1) => {
    if (isSuccess1) {
      deleteDialog.value = true
    }
  }
)
</script>
