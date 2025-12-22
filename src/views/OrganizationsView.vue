<template>
  <div class="d-flex justify-content-center align-items-center p-4 vh-100">
    <div class="col-12 col-lg-4">
      <!-- ORGANIZATION FORM -->
      <div v-if="fillOrganizationForm">
        <button class="btn btn-link text-secondary mb-3 px-0" @click="fillOrganizationForm = false">
          ← {{ $t('back') }}
        </button>

        <div class="card p-4">
          <h5 class="mb-3">{{ $t('your-informations') }}</h5>

          <div class="mb-3">
            <label class="form-label">{{ $t('name') }}</label>
            <input
              type="text"
              class="form-control"
              v-model="organizationForm.name"
              @blur="$v.name.$touch()"
            />
            <div class="text-danger small">
              {{ getErrorMessages('name') }}
            </div>
          </div>

          <div class="mb-3">
            <label class="form-label">{{ $t('phone') }}</label>
            <input
              type="text"
              class="form-control"
              v-model.trim="organizationForm.phone"
              @blur="$v.phone.$touch()"
            />
            <div class="text-danger small">
              {{ getErrorMessages('phone') }}
            </div>
          </div>

          <button
            class="btn btn-primary w-100"
            :disabled="insertOrganizationApi.isLoading.value"
            @click="submitOrganization"
          >
            {{ $t('confirm') }}
          </button>
        </div>
      </div>

      <!-- ORGANIZATION LIST -->
      <div v-else>
        <div class="card p-4">
          <h5 class="mb-3">{{ $t('pick-organization') }}</h5>

          <div v-if="isLoadingOrgSelection" class="text-center my-3">
            <div class="spinner-border text-primary"></div>
          </div>

          <ul class="list-group mb-3">
            <li
              v-for="org in organizations"
              :key="org.id"
              class="list-group-item d-flex justify-content-between align-items-center"
              :class="{ disabled: isLoadingOrgSelection }"
              @click="setCurrentOrg(org.id)"
              style="cursor: pointer"
            >
              <span>{{ org.name }}</span>

              <button
                class="btn btn-sm btn-outline-danger"
                :disabled="isLoadingOrgSelection"
                @click.stop="selectedOrgToDelete(org.id)"
              >
                🗑
              </button>
            </li>
          </ul>

          <button
            class="btn btn-outline-secondary w-100"
            :disabled="isLoadingOrgSelection"
            @click="fillOrganizationForm = true"
          >
            + {{ $t('Creé une organization') }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, toRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { injectPGlite, useLiveQuery } from '@electric-sql/pglite-vue'
import useVuelidate from '@vuelidate/core'
import { minLength, numeric, required } from '@vuelidate/validators'

import { useInsertOrganizationApi } from '@/composables/api/organizations/useInsertOrganizationApi'
import { useGetProfileApi } from '@/composables/api/auth/useGetProfileApi'

import { upsertOrganizationDB } from '@/pglite/queries/organizations/upsertOrganizationDB'
import { useSoftDeleteOrganizationsDB } from '@/composables/db/organizations/useSoftDeleteOrganizationsDb'

import self, { Subscription } from '@/composables/localStore/useSelf'

import type { Tables } from '@/types/database.types'
import { useUpsertOrganizationsApi } from '@/composables/api/organizations/useUpsertOrganizationsApi'

const db = injectPGlite()
const router = useRouter()

const insertOrganizationApi = useInsertOrganizationApi()
const upsertOrganizationsApi = useUpsertOrganizationsApi()
const softDeleteOrganizationsDb = useSoftDeleteOrganizationsDB()

const getProfileApi = useGetProfileApi()

const deleteDialog = ref(false)
const selectedOrg = ref<string>()
const fillOrganizationForm = ref(false)
const isLoadingOrgSelection = ref(false)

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

async function setCurrentOrg(id: string) {
  try {
    isLoadingOrgSelection.value = true

    const selectedOrg = organizations.value?.find((o) => o.id === id)
    self.value.current_org = selectedOrg

    // Send to remote first if not synced, then sync to local PGlite
    if (selectedOrg && db) {
      await db.waitReady
      const user_id = self.value.user?.id

      // If not synced, send to remote first
      if (selectedOrg._synced === false) {
        const { _synced, updated_at, ...orgToSync } = selectedOrg
        upsertOrganizationsApi.form.value = [{ ...orgToSync, user_id }]
        await upsertOrganizationsApi.execute()

        // Update local org to mark as synced after successful remote sync
        if (upsertOrganizationsApi.isSuccess.value) {
          selectedOrg._synced = true
        }
      }

      // Then sync to local PGlite
      await upsertOrganizationDB(db, { ...selectedOrg, user_id })
    }

    router.push({
      name: 'DashboardPage'
    })
  } catch (error) {
    console.error('Error selecting organization:', error)
  } finally {
    isLoadingOrgSelection.value = false
  }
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
    if (self.value.subscription === Subscription.PAID) {
      insertOrganizationApi.form.value = { ...form }
      insertOrganizationApi.execute()
    } else if (db) {
      await upsertOrganizationDB(db, { ...form, _synced: false })
      fillOrganizationForm.value = false
    }
  }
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
  () => insertOrganizationApi.isSuccess.value,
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
