<template>
  <div>
    <div class="modal-dialog modal-lg modal-dialog-centered">
      <div class="modal-content">
        <!-- Header -->
        <div class="modal-header">
          <h5 class="modal-title text-title" id="clientModalLabel">Add Client</h5>
          <button type="button" class="btn-close p-0" data-bs-dismiss="modal" aria-label="Close">
            <img src="@/assets/img/icons/close-circle.svg" alt="Close" />
          </button>
        </div>

        <!-- Body -->
        <div class="modal-body">
          <ClientForm v-model="clientForm">
            <template #actions="{ v }">
              <div class="col-lg-6 mb-md-15">
                <button type="button" class="btn style-four w-100 d-block" data-bs-dismiss="modal">
                  Cancel
                </button>
              </div>

              <div class="col-lg-6">
                <button
                  type="button"
                  class="btn style-five w-100 d-block"
                  @click.prevent="submit(v)"
                >
                  Save Client
                </button>
              </div>
            </template>
          </ClientForm>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import ClientForm from '@/components/People/CustomerList/ClientForm.vue'

import { useUpsertDataDb } from '@/composables/db/useUpsertDataDb'

import { clientForm } from '@/views/OrdersView/CreateOrderStepper/state'

import type { Tables } from '@/types/database.types'
import type { Validation } from '@vuelidate/core'

const upsertOrganisationDb = useUpsertDataDb<Tables<'organizations'>>('organizations')

function submit(v: Validation) {
  v.$touch()
  if (v.$invalid) {
    debugger
    alert('Please fill in all fields')
    return
  }

  // Remove empty string id to let DB generate a proper uuid
  const { id, ...rest } = clientForm.value as any

  upsertOrganisationDb.execute([rest])
}

upsertOrganisationDb.onSuccess((rows) => {
  const newClient = rows?.[0]
  if (newClient) {
    // Sync global client form with the saved client (including id)
    clientForm.value = newClient
  }

  // Close modal after successful client save
  setTimeout(() => {
    const modal = document.getElementById('clientModal')
    if (!modal) return

    // Prefer triggering the existing dismiss button so it uses
    // whatever modal implementation is already wired in the app
    const closeBtn = modal.querySelector('[data-bs-dismiss="modal"]') as HTMLElement | null
    if (closeBtn) {
      closeBtn.click()
      return
    }

    // Fallback: if Bootstrap JS is available globally, hide via API
    const bootstrap = (window as any).bootstrap
    if (bootstrap && bootstrap.Modal) {
      const bsModal = bootstrap.Modal.getInstance(modal)
      if (bsModal) {
        bsModal.hide()
      } else {
        const newModal = new bootstrap.Modal(modal)
        newModal.hide()
      }
    }
  }, 100)
})
</script>
