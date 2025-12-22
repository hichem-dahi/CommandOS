<template>
  <div class="w-100 mx-auto">
    <v-row justify="center">
      <v-col sm="12" md="5">
        <v-card class="pa-4" elevation="1">
          <template v-slot:title>
            {{ $t('profile') }}
          </template>
          <v-text-field :label="$t('name')" v-model="userForm.full_name" />
          <v-text-field :label="$t('phone')" v-model="userForm.phone" />

          <v-btn block @click="submitProfile">
            {{ $t('confirm') }}
          </v-btn>
        </v-card>
      </v-col>
      <v-col sm="12" md="5">
        <ClientForm v-model="organizationForm" :title="$t('your-informations')">
          <template v-slot:actions>
            <v-btn
              block
              @click="submitNewProfile()"
            >
              {{ $t('confirm') }}
            </v-btn>
          </template>
        </ClientForm>
      </v-col>
    </v-row>
  </div>
</template>
<script setup lang="ts">
import { reactive, watch, watchEffect } from 'vue'
import useVuelidate from '@vuelidate/core'

import self from '@/composables/localStore/useSelf'

// Note: We'll need to create warehouse management functions
// For now, using organization as a temporary bridge
import { upsertOrganizationDB } from '@/pouchdb/queries/organizations/upsertOrganizationDB'

import ClientForm from './ClientsView/ClientForm.vue'
import type { Tables } from '@/types/database.types'

const $v = useVuelidate()

const userForm = reactive({
  full_name: '',
  phone: ''
})

const organizationForm = reactive({
  name: '',
  phone: '',
  rc: '',
  nif: null as number | null,
  nis: null as number | null,
  art: null as number | null,
  address: '',
  activity: ''
})

watchEffect(() => {
  Object.assign(userForm, {
    full_name: self.value.user?.full_name,
    phone: self.value.user?.phone
  })
  if (self.value.current_warehouse) {
    // Map warehouse fields to organization form for backward compatibility
    Object.assign(organizationForm, {
      name: self.value.current_warehouse.name,
      phone: self.value.current_warehouse.phone || '',
      address: self.value.current_warehouse.address || '',
      activity: self.value.current_warehouse.activity || '',
      rc: self.value.current_warehouse.rc || '',
      nif: self.value.current_warehouse.nif || null,
      nis: self.value.current_warehouse.nis || null,
      art: self.value.current_warehouse.art || null
    })
  }
})

async function submitProfile() {
  // Update user profile in local storage
  if (self.value.user) {
    self.value.user = {
      ...self.value.user,
      full_name: userForm.full_name,
      phone: userForm.phone
    }
  }
}

async function submitNewProfile() {
  $v.value.$touch()
  if (!$v.value.$invalid) {
    try {
      // Create warehouse from organization form data
      // TODO: Create proper warehouse upsert function
      // For now, we'll create it as an organization and map it
      const org = await upsertOrganizationDB({
        name: organizationForm.name,
        phone: organizationForm.phone,
        address: organizationForm.address || null,
        activity: organizationForm.activity || null,
        rc: organizationForm.rc || null,
        nif: organizationForm.nif || null,
        nis: organizationForm.nis || null,
        art: organizationForm.art || null,
        user_id: self.value.user?.id,
        org_id: null,
        _synced: false
      } as any)
      // Map organization to warehouse structure
      if (org && self.value.user) {
        self.value.current_warehouse = {
          id: org.id,
          name: org.name,
          phone: org.phone || null,
          address: org.address || null,
          activity: org.activity || null,
          rc: org.rc || null,
          nif: org.nif || null,
          nis: org.nis || null,
          art: org.art || null,
          _deleted: org._deleted,
          _synced: org._synced,
          updated_at: org.updated_at
        } as any
      }
    } catch (error) {
      console.error('Error submitting organization:', error)
    }
  }
}
</script>
