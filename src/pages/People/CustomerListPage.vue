<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition overflow-hidden">
    <BreadcrumbMenu pageTitle="Customer List" />
    <FilterContent />
    <CustomerList :clients="clients" @delete="deleteClient"></CustomerList>

    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>

  <div class="delete-popup offcanvas offcanvas-end border-0" tabindex="-1" id="deletePopup">
    <div class="offcanvas-body p-0">
      <div class="delete-success">
        <img src="../../assets/img/icons/tick-circle.svg" alt="Image" />
        <span class="text-white fw-medium">Your product is deleted from the list.</span>
      </div>
    </div>
  </div>

  <CreateCustomer />
  <CustomerDetails />
  <FilterModal />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLiveQuery } from '@electric-sql/pglite-vue'

import self from '@/composables/localStore/useSelf'
import { useSoftDeleteOrganizationsDB } from '@/composables/db/organizations/useSoftDeleteOrganizationsDb'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import BreadcrumbMenu from '../../components/Common/BreadcrumbMenu.vue'
import FilterContent from '../../components/People/CustomerList/FilterContent.vue'
import CustomerList from '../../components/People/CustomerList/CustomerList.vue'
import CreateCustomer from '../../components/People/CustomerList/CreateCustomer.vue'
import CustomerDetails from '../../components/People/CustomerList/CustomerDetails.vue'
import FilterModal from '../../components/People/CustomerList/FilterModal.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'

import type { Tables } from '@/types/database.types'

const softDeleteOrganizationsDb = useSoftDeleteOrganizationsDB()

const clientsQuery = useLiveQuery<Tables<'organizations'>>(
  'SELECT * FROM public.organizations WHERE _deleted = false AND org_id = $1',
  [self.value.current_org?.id]
)

const clients = computed(
  () => (clientsQuery.rows.value || []) as unknown as Tables<'organizations'>[]
)

function deleteClient(client: Tables<'organizations'>) {
  if (confirm('are you sure you want to delete this client')) {
    softDeleteOrganizationsDb.ids.value = [client.id]
    softDeleteOrganizationsDb.execute()
  }
}
</script>
