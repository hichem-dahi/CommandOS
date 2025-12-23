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
            @click="submitOrganization"
            >{{ $t('confirm') }}
          </v-btn>
          </template>
        </v-card>
      </div>
      <div v-else>
        <v-card class="pa-4" :title="$t('pick-organization')">
          <v-progress-linear v-if="isLoadingOrgSelection" indeterminate color="primary" />

          <v-list
            :items="organizations"
            item-title="name"
            item-value="id"
            :disabled="isLoadingOrgSelection"
            @update:selected="setCurrentOrg"
          >
            <template #item="{ props }">
              <v-list-item v-bind="props" :disabled="isLoadingOrgSelection">
                <template #append>
                  <v-btn
                    variant="text"
                    :icon="mdiDelete"
                    color="error"
                    :disabled="isLoadingOrgSelection"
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
            :disabled="isLoadingOrgSelection"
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
import { useLiveQuery } from '@/composables/pouchdb/useLiveQuery'
import useVuelidate from '@vuelidate/core'
import { mdiChevronLeft, mdiDelete, mdiPlus } from '@mdi/js'
import { minLength, numeric, required } from '@vuelidate/validators'

import { upsertOrganizationDB } from '@/pouchdb/queries/organizations/upsertOrganizationDB'
import { useSoftDeleteOrganizationsDB } from '@/composables/db/organizations/useSoftDeleteOrganizationsDb'

import self, { Subscription } from '@/composables/localStore/useSelf'

import DeleteItemModal from './OrderView/DeleteItemModal.vue'

const router = useRouter()

const softDeleteOrganizationsDb = useSoftDeleteOrganizationsDB()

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

const organizationsQuery = useLiveQuery<'organizations'>('organizations', {
  selector: {
    deleted: { $ne: true },
    org_id: null
  } as any
})

const organizations = computed(() => {
  return organizationsQuery.rows.value || []
})

async function setCurrentOrg(payload: unknown) {
  try {
    isLoadingOrgSelection.value = true

    const selectedOrg = organizations.value?.find((o: Record<string, any>) => o.id === (payload as string[])[0])
    
    // Organizations are now B2B clients, not the main entity
    // No need to set current_org - warehouses/stores are the main entities
    // Just ensure the organization is synced
    if (selectedOrg) {
      try {
        const user_id = self.value.current_user?.id
        await upsertOrganizationDB({ ...selectedOrg, user_id })
      } catch (error) {
        console.error('Error syncing organization:', error)
      }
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
    try {
      const form = { ...organizationForm.value, user_id: self.value.user?.id }
      const result = await upsertOrganizationDB({ ...form, _synced: false })
      if (result) {
        fillOrganizationForm.value = false
        // Reset form
        organizationForm.value = {
          name: '',
          phone: '',
          rc: '',
          nif: null,
          nis: null,
          art: null,
          address: '',
          activity: '',
          user_id: ''
        }
      }
    } catch (error) {
      console.error('Error submitting organization:', error)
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
