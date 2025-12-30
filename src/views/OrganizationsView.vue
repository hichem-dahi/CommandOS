<template>
  <div class="d-flex justify-center align-center pa-4" style="height: 100vh">
    <div
      class="inner"
      :class="{ 'w-33': $vuetify.display.lgAndUp, 'w-100': !$vuetify.display.lgAndUp }"
    >
      <div v-if="fillOrganizationForm">
        <v-btn
          class="mt-3"
          size="small"
          color="grey"
          variant="text"
          :prepend-icon="mdiChevronLeft"
          @click="fillOrganizationForm = false"
          :text="$t('back')"
        />

        <v-card :title="$t('your-informations')" class="pa-4">
          <v-text-field
            density="compact"
            :label="$t('name')"
            v-model="organizationForm.name"
            :error-messages="getErrorMessages('name')"
            @blur="$v.name.$touch()"
          />
          <v-text-field
            density="compact"
            :label="$t('phone')"
            v-model.trim="organizationForm.phone"
            :error-messages="getErrorMessages('phone')"
            @blur="$v.phone.$touch()"
          />
          <template v-slot:actions>
            <v-btn
              block
              :loading="upsertOrganizationApi.isLoading.value"
              @click="submitOrganization"
            >
              {{ $t('confirm') }}
            </v-btn>
          </template>
        </v-card>
      </div>
      <div v-else>
        <v-card
          class="pa-4"
          :title="$t('pick-organization')"
          :prepend-icon="mdiStore"
          :loading="isLoading"
        >
          <v-list
            :items="organizations"
            item-title="name"
            item-value="id"
            @update:selected="setCurrentOrg"
          >
            <template #item="{ props }">
              <v-list-item v-bind="props">
                <template #append>
                  <v-btn
                    variant="text"
                    :icon="mdiDelete"
                    color="error"
                    @click.stop="selectedOrgToDelete(props.value)"
                  />
                  <DeleteItemModal
                    v-model="deleteDialog"
                    @close="deleteDialog = false"
                    @confirm="deleteOrganization(selectedOrg)"
                  />
                </template>
              </v-list-item>
            </template>
          </v-list>

          <v-list-item
            @click="fillOrganizationForm = true"
            :append-icon="mdiPlus"
            subtitle="Creé une organization"
          ></v-list-item>
        </v-card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, toRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { injectPGlite, useLiveQuery } from '@electric-sql/pglite-vue'
import useVuelidate from '@vuelidate/core'
import { mdiChevronLeft, mdiDelete, mdiPlus, mdiStore } from '@mdi/js'
import { minLength, numeric, required } from '@vuelidate/validators'

import { useGetProfileApi } from '@/composables/api/auth/useGetProfileApi'
import { useUpsertOrganizationsApi } from '@/composables/api/organizations/useUpsertOrganizationsApi'

import { upsertOrganizationDB } from '@/pglite/queries/organizations/upsertOrganizationDB'
import { useSoftDeleteOrganizationsDB } from '@/composables/db/organizations/useSoftDeleteOrganizationsDb'

import self from '@/composables/localStore/useSelf'

import DeleteItemModal from './OrderView/DeleteItemModal.vue'

import type { Tables, TablesInsert } from '@/types/database.types'

const db = injectPGlite()
const router = useRouter()

const upsertOrganizationApi = useUpsertOrganizationsApi()
const softDeleteOrganizationsDb = useSoftDeleteOrganizationsDB()

const getProfileApi = useGetProfileApi()

const deleteDialog = ref(false)
const selectedOrg = ref<string>()
const fillOrganizationForm = ref(false)
const isLoading = ref(false)

const rules = {
  name: { required, minLength: minLength(3) },
  phone: { required, minLength: minLength(10), numeric }
}

const $v = useVuelidate(
  rules,
  toRef(() => organizationForm.value)
)

const organizationForm = ref({
  name: '',
  phone: '',
  rc: '',
  nif: null as number | null,
  nis: null as number | null,
  art: null as number | null,
  address: '',
  activity: '',
  user_id: ''
})

const organizationsQuery = useLiveQuery<Tables<'organizations'>>(
  'SELECT * FROM public.organizations WHERE _deleted = false AND org_id IS NULL',
  []
)

const organizations = computed(() => {
  const pgliteOrgs = organizationsQuery.rows.value || []
  const apiOrgs = self.value.user?.organizations || []

  // Merge and deduplicate by ID, prioritizing PGlite data
  const orgMap = new Map<string, Tables<'organizations'>>()

  // Add API orgs first
  apiOrgs.forEach((org) => orgMap.set(org.id, org))

  // Override with PGlite orgs (they may have local changes)
  pgliteOrgs.forEach((org) => orgMap.set(org.id, org))

  return Array.from(orgMap.values())
})

async function setCurrentOrg(payload: unknown) {
  isLoading.value = true

  const org = organizations.value?.find((o) => o.id === (payload as string[])[0])
  if (!org) return
  const syncedOrg = await syncOrganisation(org)
  self.value.current_org = syncedOrg || org
  router.push({
    name: 'home'
  })
  isLoading.value = false
}

function selectedOrgToDelete(id: string) {
  selectedOrg.value = id
  deleteDialog.value = true
}

function deleteOrganization(id: string | undefined) {
  if (!id) return
  softDeleteOrganizationsDb.ids.value = [id]
  softDeleteOrganizationsDb.execute()
}

async function submitOrganization() {
  $v.value.$touch()
  if (!$v.value.$invalid) {
    const form = { ...organizationForm.value, user_id: self.value.session?.user.id }
    await syncOrganisation(form)

    fillOrganizationForm.value = false
  }
}

async function syncOrganisation(org: TablesInsert<'organizations'>) {
  if (!org?.user_id && org && self.value.session?.user.id) {
    upsertOrganizationApi.form.value = [{ ...org, user_id: self.value.session?.user.id }]
    await upsertOrganizationApi.execute()
  }
  const syncedOrg = upsertOrganizationApi.data.value?.[0]
  if (db) await upsertOrganizationDB(db, syncedOrg || org)
  return syncedOrg
}

const getErrorMessages = (field: string) => {
  const v = $v.value[field]

  return !v.$pending && v.$error
    ? [
        v.required?.$invalid ? `${field} is required` : '',
        v.numeric?.$invalid ? `${field} must be numeric` : '',
        v.minLength?.$invalid ? `${field} must be at least ${v.minLength?.$params.min} digits` : ''
      ].filter(Boolean)
    : []
}

watch(
  () => upsertOrganizationApi.isSuccess.value,
  (isSuccess) => {
    if (isSuccess) {
      const session = self.value.session
      if (session?.user) {
        getProfileApi.userId.value = session.user.id
        getProfileApi.execute()
      }
    }
  }
)

watch(
  () => getProfileApi.isSuccess.value,
  (isSuccess) => {
    if (isSuccess && getProfileApi.data.value) {
      self.value.user = getProfileApi.data.value
      fillOrganizationForm.value = false
    }
  }
)

watch(
  () => softDeleteOrganizationsDb.isSuccess.value,
  (isSuccess) => {
    if (isSuccess) {
      deleteDialog.value = false
      selectedOrg.value = undefined
      fillOrganizationForm.value = false
    }
  }
)
</script>
