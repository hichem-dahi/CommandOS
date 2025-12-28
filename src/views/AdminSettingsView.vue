<template>
  <div class="container-fluid">
    <!-- Tabs Navigation -->
    <ul class="nav nav-tabs mb-4" role="tablist">
      <li class="nav-item" role="presentation">
        <button
          class="nav-link"
          :class="{ active: activeTab === 'stores' }"
          @click="activeTab = 'stores'"
        >
          {{ $t('stores') }}
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button
          class="nav-link"
          :class="{ active: activeTab === 'users' }"
          @click="activeTab = 'users'"
        >
          {{ $t('users') }}
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button
          class="nav-link"
          :class="{ active: activeTab === 'products' }"
          @click="activeTab = 'products'"
        >
          {{ $t('products') }}
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button
          class="nav-link"
          :class="{ active: activeTab === 'allowedPhones' }"
          @click="activeTab = 'allowedPhones'"
        >
          {{ $t('allowed-phones') }}
        </button>
      </li>
    </ul>

    <!-- Stores Tab -->
    <div v-show="activeTab === 'stores'" class="tab-content">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h4 class="mb-0">{{ $t('stores') }}</h4>
        <button class="btn btn-primary" @click="openCreateStoreDialog()">
          <i class="ri-add-line me-2"></i>{{ $t('create-store') }}
        </button>
      </div>


      <div class="row">
        <div
          v-for="store in filteredStores"
          :key="store.id"
          class="col-md-6 col-lg-4 mb-4"
        >
            <div class="card store-card h-100">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-start mb-3">
                <h5 class="card-title mb-0">{{ store.name }}</h5>
                <div class="dropdown">
                  <button
                    class="btn btn-sm btn-link"
                    @click.stop
                    data-bs-toggle="dropdown"
                  >
                    <i class="ri-more-2-line"></i>
                  </button>
                  <ul class="dropdown-menu">
                    <li>
                      <a class="dropdown-item" @click.stop="editStore(store)">
                        <i class="ri-edit-line me-2"></i>{{ $t('edit') }}
                      </a>
                    </li>
                    <li>
                      <a class="dropdown-item" @click.stop="openStoreUsersDialog(store)">
                        <i class="ri-user-line me-2"></i>{{ $t('manage-users') }}
                      </a>
                    </li>
                    <li><hr class="dropdown-divider" /></li>
                    <li>
                      <a class="dropdown-item text-danger" @click.stop="deleteStore(store)">
                        <i class="ri-delete-bin-line me-2"></i>{{ $t('delete') }}
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
              <p class="text-muted mb-2" v-if="store.address">
                <i class="ri-map-pin-line me-1"></i>{{ store.address }}
              </p>
              <div class="d-flex gap-2">
                <span class="badge bg-primary">
                  {{ getStoreUserCount(store.id) }} {{ $t('users') }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="filteredStores.length === 0" class="text-center py-5">
        <div class="card border-2 border-dashed p-5">
          <i class="ri-store-line" style="font-size: 48px; color: #ccc;"></i>
          <h5 class="mt-3">{{ $t('no-stores-yet') }}</h5>
          <p class="text-muted">{{ $t('create-first-store') }}</p>
          <button class="btn btn-primary mt-3" @click="openCreateStoreDialog()">
            <i class="ri-add-line me-2"></i>{{ $t('create-store') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Users Tab -->
    <div v-show="activeTab === 'users'" class="tab-content">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 class="mb-0">{{ $t('all-users') }}</h4>
          <p class="text-muted mb-0 small">{{ $t('employee-users-note') }}</p>
        </div>
        <button class="btn btn-primary" @click="openCreateEmployeeDialog()">
          <i class="ri-user-add-line me-2"></i>{{ $t('create-employee') }}
        </button>
      </div>

      <div class="card mb-4">
        <div class="card-body">
          <div class="table-responsive">
            <table class="table table-hover">
              <thead>
                <tr>
                  <th>{{ $t('name') }}</th>
                  <th>{{ $t('phone') }}</th>
                  <th>{{ $t('role') }}</th>
                  <th>{{ $t('stores-col') }}</th>
                  <th>{{ $t('actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="user in filteredUsers" :key="user.id">
                  <td>{{ user.name }}</td>
                  <td>{{ user.phone }}</td>
                  <td>
                    <span class="badge" :class="user.role === 'admin' ? 'bg-danger' : 'bg-secondary'">
                      {{ user.role || 'employee' }}
                    </span>
                  </td>
                  <td>
                    <span class="badge bg-primary">
                      {{ getUserStoreCount(user.id) }} Stores
                    </span>
                  </td>
                  <td>
                    <div class="d-flex gap-2">
                      <button
                        class="btn btn-sm btn-outline-primary"
                        @click="openUserAssignDialog(user)"
                      >
                        <i class="ri-user-settings-line me-1"></i>{{ $t('assign') }}
                      </button>
                      <button
                        v-if="user.role !== 'admin'"
                        class="btn btn-sm btn-outline-danger"
                        @click="deleteEmployeeUser(user)"
                        :title="$t('delete') + ' ' + $t('employee')"
                      >
                        <i class="ri-delete-bin-line"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Create/Edit Store Dialog -->
    <div
      class="modal fade"
      :class="{ show: storeDialog, 'd-block': storeDialog }"
      tabindex="-1"
      @click.self="closeStoreDialog"
    >
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              {{ editingStore ? $t('edit-store') : $t('create-store') }}
            </h5>
            <button type="button" class="btn-close" @click="closeStoreDialog"></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="saveStore">
              <div class="mb-3">
                <label class="form-label">{{ $t('name') }} *</label>
                <input
                  v-model="storeForm.name"
                  type="text"
                  class="form-control"
                  required
                />
              </div>
              <div class="mb-3">
                <label class="form-label">{{ $t('address') }}</label>
                <textarea
                  v-model="storeForm.address"
                  class="form-control"
                  rows="2"
                ></textarea>
              </div>
              <div class="mb-3">
                <label class="form-label">{{ $t('phone') }}</label>
                <input
                  v-model="storeForm.phone"
                  type="tel"
                  class="form-control"
                />
              </div>
              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-secondary" @click="closeStoreDialog">
                  {{ $t('cancel') }}
                </button>
                <button type="submit" class="btn btn-primary">{{ $t('save') }}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Store Users Dialog -->
    <div
      class="modal fade"
      :class="{ show: storeUsersDialog, 'd-block': storeUsersDialog }"
      tabindex="-1"
      @click.self="storeUsersDialog = false"
    >
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">{{ $t('manage-users-title') }} - {{ selectedStore?.name }}</h5>
            <button type="button" class="btn-close" @click="storeUsersDialog = false"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <h6>{{ $t('assigned-users') }}</h6>
              <div class="list-group">
                <div
                  v-for="userWarehouse in storeUsers"
                  :key="userWarehouse.id"
                  class="list-group-item d-flex justify-content-between align-items-center"
                >
                  <div>
                    <strong>{{ getUserName(userWarehouse.user_id) }}</strong>
                    <span class="badge bg-secondary ms-2">{{ userWarehouse.role || $t('employee') }}</span>
                  </div>
                  <button
                    class="btn btn-sm btn-outline-danger"
                    @click="removeUserFromStore(userWarehouse.id)"
                  >
                    {{ $t('remove') }}
                  </button>
                </div>
                <div v-if="storeUsers.length === 0" class="list-group-item text-muted">
                  {{ $t('no-users-assigned') }}
                </div>
              </div>
            </div>

            <hr />

            <form @submit.prevent="addUserToStore">
              <h6 class="mb-3">{{ $t('add-user') }}</h6>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">{{ $t('phone-number') }} *</label>
                  <input
                    v-model="newUserPhone"
                    type="tel"
                    class="form-control"
                    :placeholder="$t('enter-user-phone')"
                    required
                  />
                </div>
                <div class="col-md-4">
                  <label class="form-label">{{ $t('role') }} *</label>
                  <select v-model="newUserRole" class="form-select" required>
                    <option value="employee">{{ $t('employee') }}</option>
                    <option value="admin">{{ $t('admin') || 'Admin' }}</option>
                  </select>
                </div>
                <div class="col-md-2 d-flex align-items-end">
                  <button type="submit" class="btn btn-primary w-100">{{ $t('add') }}</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Create Employee Dialog -->
    <div
      class="modal fade"
      :class="{ show: createEmployeeDialog, 'd-block': createEmployeeDialog }"
      tabindex="-1"
      @click.self="createEmployeeDialog = false"
    >
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">{{ $t('create-employee-user') }}</h5>
            <button type="button" class="btn-close" @click="createEmployeeDialog = false"></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="createEmployee">
              <div class="mb-3">
                <label class="form-label">{{ $t('name') }} *</label>
                <input
                  v-model="employeeForm.name"
                  type="text"
                  class="form-control"
                  required
                />
              </div>
              <div class="mb-3">
                <label class="form-label">{{ $t('phone-number') }} *</label>
                <input
                  v-model="employeeForm.phone"
                  type="tel"
                  class="form-control"
                  required
                  placeholder="10+ digits"
                />
              </div>
              <div class="mb-3">
                <label class="form-label">{{ $t('password') }} *</label>
                <input
                  v-model="employeeForm.password"
                  type="password"
                  class="form-control"
                  required
                  minlength="6"
                />
                <small class="text-muted">{{ $t('minimum-characters') }}</small>
              </div>
              <div class="mb-3">
                <label class="form-label">{{ $t('assign-to-store') }} *</label>
                <select
                  v-model="employeeForm.store_id"
                  class="form-select"
                  required
                >
                  <option value="">{{ $t('select-store') }}</option>
                  <option v-for="store in filteredStores" :key="store.id" :value="store.id">
                    {{ store.name }}
                  </option>
                </select>
                <small class="text-muted">{{ $t('user-will-have-access') }}</small>
              </div>
              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-secondary" @click="createEmployeeDialog = false">
                  {{ $t('cancel') }}
                </button>
                <button type="submit" class="btn btn-primary">{{ $t('create-employee-btn') }}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- User Assignment Dialog -->
    <div
      class="modal fade"
      :class="{ show: userAssignDialog, 'd-block': userAssignDialog }"
      tabindex="-1"
      @click.self="userAssignDialog = false"
    >
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">{{ $t('assign-user-title') }} - {{ selectedUser?.name }}</h5>
            <button type="button" class="btn-close" @click="userAssignDialog = false"></button>
          </div>
          <div class="modal-body">
            <div class="alert alert-info">
              <i class="ri-information-line me-2"></i>
              <strong>{{ $t('note') }}:</strong> {{ $t('assigning-note') }}
            </div>
            
            <!-- Show current warehouse access -->
            <div v-if="getUserWarehouses(selectedUser?.id).length > 0" class="mb-3">
              <h6>{{ $t('current-warehouse-access') }}:</h6>
              <div class="list-group mb-3">
                <div
                  v-for="userWarehouse in getUserWarehouses(selectedUser?.id)"
                  :key="userWarehouse.id"
                  class="list-group-item d-flex justify-content-between align-items-center"
                >
                  <div>
                    <strong>{{ getWarehouseName(userWarehouse.warehouse_id) }}</strong>
                    <span class="badge bg-secondary ms-2">{{ userWarehouse.role || $t('employee') }}</span>
                  </div>
                  <button
                    class="btn btn-sm btn-danger"
                    @click="removeUserFromWarehouse(userWarehouse.id)"
                    :title="$t('remove-access')"
                  >
                    <i class="ri-delete-bin-line"></i>
                  </button>
                </div>
              </div>
            </div>
            
            <h6 class="mt-3">{{ $t('assign-to-store-title') }}</h6>
            <div class="list-group">
              <div
                v-for="store in filteredStores"
                :key="store.id"
                class="list-group-item d-flex justify-content-between align-items-center"
              >
                <div>
                  <strong>{{ store.name }}</strong>
                  <div class="small text-muted">
                    {{ $t('warehouse') }}: <strong>{{ getWarehouseName(store.warehouse_id) }}</strong>
                    <span v-if="store.address"> • {{ store.address }}</span>
                  </div>
                </div>
                <button
                  v-if="!isUserInStore(selectedUser?.id, store.id)"
                  class="btn btn-sm btn-primary"
                  @click="assignUserToStore(store.id)"
                >
                  {{ $t('assign') }}
                </button>
                <span v-else class="badge bg-success">{{ $t('assigned') }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Products Tab -->
    <div v-show="activeTab === 'products'" class="tab-content">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 class="mb-0">{{ $t('product-management') }}</h4>
          <p class="text-muted mb-0 small">{{ $t('clear-existing-products') }}</p>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="alert alert-warning">
            <i class="ri-alert-line me-2"></i>
            <strong>{{ $t('warning') }}:</strong> {{ $t('delete-all-products-warning') }}
          </div>

          <div class="mb-3">
            <label class="form-label">{{ $t('new-products') }}</label>
            <textarea
              v-model="newProductsJson"
              class="form-control"
              rows="15"
              placeholder='[
  {
    "code": "PROD001",
    "name": "Product Name",
    "price": 100.00,
    "cost_price": 50.00,
    "init_qty": 0,
    "bar_code": null,
    "category_id": null
  }
]'
            ></textarea>
            <small class="text-muted">
              {{ $t('enter-products-json') }}
            </small>
          </div>

          <div class="d-flex gap-2 flex-wrap">
            <button 
              class="btn btn-danger" 
              @click="clearAllProducts"
              :disabled="isProcessing"
            >
              <i class="ri-delete-bin-line me-2"></i>{{ $t('clear-all-products') }}
            </button>
            <button 
              class="btn btn-success" 
              @click="generateFakeProducts"
              :disabled="isProcessing"
            >
              <i class="ri-magic-line me-2"></i>{{ $t('generate-fake-products') }}
            </button>
            <button 
              class="btn btn-info" 
              @click="generateAndImportFakeProducts"
              :disabled="isProcessing"
            >
              <i class="ri-download-line me-2"></i>{{ $t('generate-import-fake') }}
            </button>
            <button 
              class="btn btn-warning" 
              @click="generateFakeSales"
              :disabled="isProcessing"
            >
              <i class="ri-shopping-cart-line me-2"></i>{{ $t('generate-fake-sales') }}
            </button>
            <button 
              class="btn btn-primary" 
              @click="clearAndAddProducts"
              :disabled="isProcessing || !newProductsJson.trim()"
            >
              <i class="ri-refresh-line me-2"></i>{{ $t('clear-add-new') }}
            </button>
          </div>

          <div v-if="productOperationResult" class="mt-3">
            <div :class="productOperationResult.success ? 'alert alert-success' : 'alert alert-danger'">
              {{ productOperationResult.message }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Allowed Phones Tab -->
    <div v-show="activeTab === 'allowedPhones'" class="tab-content">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 class="mb-0">{{ $t('allowed-phone-numbers') }}</h4>
          <p class="text-muted mb-0 small">{{ $t('manage-allowed-phones') }}</p>
        </div>
        <div class="d-flex gap-2">
          <input
            v-model="newAllowedPhone"
            type="tel"
            class="form-control"
            :placeholder="$t('enter-phone-number')"
            style="max-width: 200px;"
            @keyup.enter="addNewAllowedPhone"
          />
          <button class="btn btn-primary" @click="addNewAllowedPhone">
            <i class="ri-add-line me-2"></i>{{ $t('add-phone') }}
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-body">
          <div v-if="allowedPhones.length === 0" class="text-center py-5">
            <i class="ri-phone-line" style="font-size: 48px; color: #ccc;"></i>
            <h5 class="mt-3">{{ $t('no-allowed-phones') }}</h5>
            <p class="text-muted">{{ $t('add-phones-note') }}</p>
          </div>

          <div v-else class="table-responsive">
            <table class="table table-hover">
              <thead>
                <tr>
                  <th>{{ $t('phone-number') }}</th>
                  <th>{{ $t('added-by') }}</th>
                  <th>{{ $t('date-added') }}</th>
                  <th>{{ $t('actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="phone in allowedPhones" :key="phone.id">
                  <td>{{ phone.phone }}</td>
                  <td>
                    <span v-if="phone.added_by_admin_id">
                      {{ getAdminName(phone.added_by_admin_id) || $t('unknown') }}
                    </span>
                    <span v-else class="text-muted">{{ $t('system') }}</span>
                  </td>
                  <td>{{ formatDate(phone.created_at) }}</td>
                  <td>
                    <button
                      class="btn btn-sm btn-danger"
                      @click="removeAllowedPhoneNumber(phone.phone)"
                      :title="$t('remove')"
                    >
                      <i class="ri-delete-bin-line"></i>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useLiveQueryCustom } from '@/composables/pouchdb/useLiveQuery'
import { queryDocs, getDoc, upsertDocs, deleteDocs } from '@/pouchdb/queries'
import { getUserByPhone, deleteUser } from '@/pouchdb/auth/users'
import { addAllowedPhone, removeAllowedPhone, getAllowedPhones, type AllowedPhoneNumber } from '@/pouchdb/auth/allowedPhones'
import { upsertProductsDB } from '@/pouchdb/queries/products/upsertProductsDB'
import self from '@/composables/localStore/useSelf'
import type { UserRole } from '@/pouchdb/auth/users'

const { t } = useI18n()

const activeTab = ref<'stores' | 'users' | 'products' | 'allowedPhones'>('stores')
const warehouses = ref<Record<string, any>[]>([])
const stores = ref<Record<string, any>[]>([])
const allUsers = ref<any[]>([])
const userWarehouses = ref<Record<string, any>[]>([])

const storeUsersDialog = ref(false)
const userAssignDialog = ref(false)
const storeDialog = ref(false)
const createEmployeeDialog = ref(false)

const selectedStore = ref<Record<string, any> | null>(null)
const selectedUser = ref<any | null>(null)
const editingStore = ref<Record<string, any> | null>(null)

const storeUsers = ref<Record<string, any>[]>([])

const newUserPhone = ref('')
const newUserRole = ref<UserRole>('employee')

const employeeForm = ref({
  name: '',
  phone: '',
  password: '',
  store_id: ''
})

const storeForm = ref({
  warehouse_id: '',
  name: '',
  address: '',
  phone: ''
})

// Products management
const newProductsJson = ref('')
const isProcessing = ref(false)
const productOperationResult = ref<{ success: boolean; message: string } | null>(null)

// Allowed phones management
const allowedPhones = ref<AllowedPhoneNumber[]>([])
const newAllowedPhone = ref('')

// Load warehouses (hidden from UI, used in backend)
useLiveQueryCustom<Record<string, any>>(async () => {
  const results = await queryDocs('warehouses', {
    selector: { _deleted: { $ne: true } }
  })
  warehouses.value = results
  return results
})

// Load stores - filter by admin's warehouse to prevent cross-warehouse data leakage
useLiveQueryCustom<Record<string, any>>(async () => {
  // Get admin's warehouse first
  const adminWh = warehouses.value.find(wh => 
    userWarehouses.value.some(uw => 
      uw.warehouse_id === wh.id && 
      uw.user_id === self.value.current_user?.id &&
      uw.role === 'admin'
    )
  )
  
  if (!adminWh) {
    stores.value = []
    return []
  }
  
  // Only load stores from admin's warehouse
  const results = await queryDocs('stores', {
    selector: { 
      warehouse_id: adminWh.id,
      _deleted: { $ne: true } 
    }
  })
  stores.value = results
  return results
})

// Load user-warehouse relationships
useLiveQueryCustom<Record<string, any>>(async () => {
  const results = await queryDocs('user_warehouses', {
    selector: { _deleted: { $ne: true } }
  })
  userWarehouses.value = results
  return results
})

// Load allowed phone numbers
useLiveQueryCustom<AllowedPhoneNumber>(async () => {
  const results = await getAllowedPhones()
  allowedPhones.value = results
  return results
})

// Load all users and ensure default warehouse/store exist
onMounted(async () => {
  const users = await queryDocs('users' as any, {
    selector: { deleted: { $ne: true } }
  })
  allUsers.value = users as any[]

  // Ensure default warehouse and store exist for admin
  await ensureDefaultWarehouseAndStore()
})

// Filter users to only show users from admin's warehouse
const filteredUsers = computed(() => {
  if (!self.value.current_user) return []
  
  // Get admin's warehouse
  const adminWh = adminWarehouse.value
  if (!adminWh) return []
  
  // Get all user-warehouse relationships for this warehouse
  const warehouseUserIds = userWarehouses.value
    .filter(uw => uw.warehouse_id === adminWh.id && !uw._deleted)
    .map(uw => uw.user_id)
  
  // Filter users to only those in this warehouse (always include admin)
  return allUsers.value.filter(user => 
    warehouseUserIds.includes(user.id) || user.id === self.value.current_user?.id
  )
})

// Filter stores to only show stores from admin's warehouse
const filteredStores = computed(() => {
  const adminWarehouse = warehouses.value.find(wh => 
    userWarehouses.value.some(uw => 
      uw.warehouse_id === wh.id && 
      uw.user_id === self.value.current_user?.id &&
      uw.role === 'admin'
    )
  )
  if (!adminWarehouse) return []
  return stores.value.filter(s => s.warehouse_id === adminWarehouse.id)
})

// Get admin's warehouse (hidden from UI)
const adminWarehouse = computed(() => {
  return warehouses.value.find(wh => 
    userWarehouses.value.some(uw => 
      uw.warehouse_id === wh.id && 
      uw.user_id === self.value.current_user?.id &&
      uw.role === 'admin'
    )
  )
})

// Ensure default warehouse and store exist
async function ensureDefaultWarehouseAndStore() {
  if (!self.value.current_user) return

  // Check if admin has a warehouse
  const adminWarehouseId = adminWarehouse.value?.id
  let warehouseId = adminWarehouseId

  // If no warehouse exists, create one
  if (!warehouseId) {
    const newWarehouse = await upsertDocs('warehouses', [{
      name: 'Main Warehouse',
      address: null,
      phone: null,
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }])
    warehouseId = newWarehouse[0].id

    // Assign admin to warehouse
    await upsertDocs('user_warehouses', [{
      user_id: self.value.current_user.id,
      warehouse_id: warehouseId,
      role: 'admin',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }])
  }

  // Check if default store exists
  const existingStore = await queryDocs('stores', {
    selector: {
      warehouse_id: warehouseId,
      name: 'Main Store',
      _deleted: { $ne: true }
    }
  })

  if (existingStore.length === 0) {
    await upsertDocs('stores', [{
      warehouse_id: warehouseId,
      name: 'Main Store',
      address: null,
      phone: null,
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }])
  }
}


function getStoreUserCount(storeId: string): number {
  // Users with warehouse access can work at all stores
  // This is just for display - actual access is via warehouse
  const store = stores.value.find(s => s.id === storeId)
  if (!store) return 0
  return userWarehouses.value.filter(uw => uw.warehouse_id === store.warehouse_id).length
}

function getUserStoreCount(userId: string): number {
  // Only count stores from admin's warehouse (not all warehouses user has access to)
  const adminWh = adminWarehouse.value
  if (!adminWh) return 0
  
  // Get user's warehouse assignments that match admin's warehouse
  const userHasAccess = userWarehouses.value.some(uw => 
    uw.user_id === userId && 
    uw.warehouse_id === adminWh.id &&
    !uw._deleted
  )
  
  if (!userHasAccess) return 0
  
  // Count stores only from admin's warehouse
  return stores.value.filter(s => s.warehouse_id === adminWh.id).length
}

function getUserName(userId: string): string {
  const user = allUsers.value.find(u => u.id === userId)
  return user?.name || 'Unknown User'
}

function getWarehouseName(warehouseId: string): string {
  const warehouse = warehouses.value.find(w => w.id === warehouseId)
  return warehouse?.name || t('unknown-warehouse') || 'Unknown Warehouse'
}

function getUserWarehouses(userId: string | undefined): Record<string, any>[] {
  if (!userId) return []
  return userWarehouses.value.filter(uw => uw.user_id === userId && !uw._deleted)
}

async function removeUserFromWarehouse(userWarehouseId: string) {
  if (!confirm(t('remove-warehouse-confirm'))) {
    return
  }

  try {
    const userWarehouse = userWarehouses.value.find(uw => uw.id === userWarehouseId)
    if (!userWarehouse) {
      alert(t('user-warehouse-not-found') || 'User-warehouse relationship not found')
      return
    }

    await upsertDocs('user_warehouses', [{
      ...userWarehouse,
      _deleted: true,
      _synced: false,
      updated_at: new Date().toISOString()
    }])

    // Refresh the dialog
    if (selectedUser.value) {
      userAssignDialog.value = false
      setTimeout(() => {
        openUserAssignDialog(selectedUser.value)
      }, 100)
    }
  } catch (error) {
    console.error('Error removing user from warehouse:', error)
    alert(t('failed-to-remove-user-warehouse') || 'Failed to remove user from warehouse')
  }
}

function isUserInStore(userId: string | undefined, storeId: string): boolean {
  if (!userId) return false
  const store = stores.value.find((s: Record<string, any>) => s.id === storeId)
  if (!store) return false
  return userWarehouses.value.some((uw: Record<string, any>) => uw.user_id === userId && uw.warehouse_id === store.warehouse_id)
}

// Store CRUD
function openCreateStoreDialog() {
  editingStore.value = null
  // Auto-select admin's warehouse (hidden from UI)
  const wh = adminWarehouse.value
  storeForm.value = { 
    warehouse_id: wh?.id || '', 
    name: '', 
    address: '', 
    phone: '' 
  }
  storeDialog.value = true
}

function editStore(store: Record<string, any>) {
  editingStore.value = store
  storeForm.value = {
    warehouse_id: store.warehouse_id,
    name: store.name,
    address: store.address || '',
    phone: store.phone || ''
  }
  storeDialog.value = true
}

function closeStoreDialog() {
  storeDialog.value = false
  editingStore.value = null
  storeForm.value = { warehouse_id: '', name: '', address: '', phone: '' }
}

async function saveStore() {
  try {
    const storeData: Record<string, any> = {
      warehouse_id: storeForm.value.warehouse_id,
      name: storeForm.value.name,
      address: storeForm.value.address || null,
      phone: storeForm.value.phone || null,
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }

    if (editingStore.value) {
      storeData.id = editingStore.value.id
    }

    await upsertDocs('stores', [storeData])
    closeStoreDialog()
  } catch (error) {
    console.error('Error saving store:', error)
    alert(t('failed-to-save-store') || 'Failed to save store')
  }
}

async function deleteStore(store: Record<string, any>) {
  if (!confirm(`${t('delete-store-confirm')} "${store.name}"?`)) return

  try {
    await upsertDocs('stores', [{
      ...store,
      _deleted: true,
      _synced: false
    }])
  } catch (error) {
    console.error('Error deleting store:', error)
    alert(t('failed-to-delete-store') || 'Failed to delete store')
  }
}

// User Management
async function openStoreUsersDialog(store: Record<string, any>) {
  selectedStore.value = store
  const warehouseId = store.warehouse_id
  const users = await queryDocs('user_warehouses', {
    selector: {
      warehouse_id: warehouseId,
      _deleted: { $ne: true }
    }
  })
  storeUsers.value = users
  storeUsersDialog.value = true
}

function openUserAssignDialog(user: any) {
  selectedUser.value = user
  userAssignDialog.value = true
}

async function assignUserToStore(storeId: string) {
  if (!selectedUser.value) return

  try {
    const store = stores.value.find((s: Record<string, any>) => s.id === storeId)
    if (!store) {
      alert(t('store-not-found'))
      return
    }

    const existing = await queryDocs('user_warehouses', {
      selector: {
        user_id: selectedUser.value.id,
        warehouse_id: store.warehouse_id
      }
    })

    console.log('Checking for existing assignment:', {
      userId: selectedUser.value.id,
      warehouseId: store.warehouse_id,
      existing: existing
    })

    if (existing.length > 0) {
      alert(t('user-already-assigned'))
      return
    }

    const userWarehouseEntry = {
      user_id: selectedUser.value.id,
      warehouse_id: store.warehouse_id,
      role: 'employee',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }
    
    console.log('Creating user_warehouse entry:', userWarehouseEntry)
    const result = await upsertDocs('user_warehouses', [userWarehouseEntry])
    console.log('User warehouse entry created:', result)
    
    // Verify it was created
    const verify = await queryDocs('user_warehouses', {
      selector: {
        user_id: selectedUser.value.id,
        warehouse_id: store.warehouse_id
      }
    })
    console.log('Verified user_warehouse entry:', verify)
    
    if (verify.length === 0) {
      alert(t('warning-entry-not-found') || 'Warning: Entry was created but not found. Please refresh the page.')
    } else {
      alert(`${t('user-successfully-assigned')} ${store.name} (${getWarehouseName(store.warehouse_id)})!`)
    }

    // Refresh the dialog
    userAssignDialog.value = false
    setTimeout(() => {
      openUserAssignDialog(selectedUser.value)
    }, 100)
  } catch (error) {
    console.error('Error assigning user:', error)
    alert(t('failed-to-assign-user') || 'Failed to assign user')
  }
}

async function addUserToStore() {
  if (!selectedStore.value || !newUserPhone.value) return

  try {
    const user = await getUserByPhone(newUserPhone.value)
    
    if (!user) {
      // User doesn't exist yet - add phone to allowed list so they can register
      const adminId = self.value.current_user?.id
      await addAllowedPhone(newUserPhone.value.trim(), adminId)
      alert(`${t('phone-added-allowed')} ${newUserPhone.value}`)
      newUserPhone.value = ''
      newUserRole.value = 'employee'
      return
    }

    const existing = await queryDocs('user_warehouses', {
      selector: {
        user_id: user.id,
        warehouse_id: selectedStore.value.warehouse_id,
        _deleted: { $ne: true }
      }
    })

    if (existing.length > 0) {
      alert(t('user-already-has-access'))
      return
    }

    const userWarehouseEntry = {
      user_id: user.id,
      warehouse_id: selectedStore.value.warehouse_id,
      role: newUserRole.value,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }
    
    console.log('Adding user to store - creating user_warehouse entry:', userWarehouseEntry)
    const result = await upsertDocs('user_warehouses', [userWarehouseEntry])
    console.log('User warehouse entry created:', result)
    
    // Verify it was created
    const verify = await queryDocs('user_warehouses', {
      selector: {
        user_id: user.id,
        warehouse_id: selectedStore.value.warehouse_id
      }
    })
    console.log('Verified user_warehouse entry after creation:', verify)
    
    if (verify.length === 0) {
      console.error('ERROR: Entry was created but not found in query!')
      alert(t('warning-verification-failed') || 'Warning: Entry was created but verification failed. Please check console.')
    } else {
      console.log('✅ Successfully verified user_warehouse entry exists')
    }

    await openStoreUsersDialog(selectedStore.value)
    newUserPhone.value = ''
    newUserRole.value = 'employee'
  } catch (error) {
    console.error('Error adding user to store:', error)
    alert(t('failed-to-add-user') || 'Failed to add user')
  }
}

// Employee Creation
function openCreateEmployeeDialog() {
  employeeForm.value = {
    name: '',
    phone: '',
    password: '',
    store_id: filteredStores.value[0]?.id || ''
  }
  createEmployeeDialog.value = true
}

async function createEmployee() {
  if (!employeeForm.value.name || !employeeForm.value.phone || !employeeForm.value.password || !employeeForm.value.store_id) {
    alert(t('please-fill-all-fields'))
    return
  }

  if (employeeForm.value.password.length < 6) {
    alert(t('password-min-length'))
    return
  }

  try {
    // Check if phone already exists
    const existingUser = await getUserByPhone(employeeForm.value.phone)
    if (existingUser) {
      alert(t('phone-already-registered'))
      return
    }

    // Get warehouse_id from store
    const store = stores.value.find((s: Record<string, any>) => s.id === employeeForm.value.store_id)
    if (!store) {
      alert(t('store-not-found'))
      return
    }
    
    if (!store.warehouse_id) {
      alert(t('store-missing-warehouse-id') || 'Error: Store does not have a warehouse_id. Please select a different store or contact support.')
      console.error('Store missing warehouse_id:', store)
      return
    }
    
    console.log('Selected store:', store)
    console.log('Store warehouse_id:', store.warehouse_id)

    // Import createUser
    const { createUser } = await import('@/pouchdb/auth/users')

    // Add phone to allowed list (in case user needs to re-register or for consistency)
    const adminId = self.value.current_user?.id
    await addAllowedPhone(employeeForm.value.phone.trim(), adminId)

    // Create employee user
    console.log('Creating employee user...')
    const user = await createUser({
      name: employeeForm.value.name.trim(),
      phone: employeeForm.value.phone.trim(),
      password: employeeForm.value.password,
      role: 'employee'
    })
    console.log('Employee user created:', user)

    // Automatically assign to warehouse (via store)
    const userWarehouseEntry = {
      user_id: user.id,
      warehouse_id: store.warehouse_id,
      role: 'employee',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }
    
    console.log('Creating user_warehouse entry:', userWarehouseEntry)
    const warehouseResult = await upsertDocs('user_warehouses', [userWarehouseEntry])
    console.log('User warehouse entry created:', warehouseResult)
    
    // Verify it was created
    const verify = await queryDocs('user_warehouses', {
      selector: {
        user_id: user.id,
        warehouse_id: store.warehouse_id
      }
    })
    console.log('Verified user_warehouse entry after creation:', verify)
    
    if (verify.length === 0) {
      console.error('ERROR: user_warehouse entry was created but not found in query!')
      alert(t('employee-created-verification-failed') || 'Warning: Employee created but warehouse assignment verification failed. Please check console and assign manually.')
    } else {
      console.log('✅ Successfully verified user_warehouse entry exists')
    }

    // Refresh users list
    const users = await queryDocs('users' as any, {
      selector: { deleted: { $ne: true } }
    })
    allUsers.value = users as any[]

    // Close dialog and reset form
    createEmployeeDialog.value = false
    employeeForm.value = {
      name: '',
      phone: '',
      password: '',
      store_id: ''
    }

    if (verify.length > 0) {
      alert(`${t('employee-created-assigned')} ${store.name} (${getWarehouseName(store.warehouse_id)}) ${t('successfully')}!`)
    } else {
      alert(t('employee-created-may-failed') || 'Employee created but warehouse assignment may have failed. Please verify in Users tab.')
    }
  } catch (error) {
    console.error('Error creating employee:', error)
    alert(t('failed-to-create-employee') || 'Failed to create employee')
  }
}

async function removeUserFromStore(relationshipId: string) {
  if (!confirm(t('remove-user-confirm'))) return

  try {
    const relationship = await getDoc('user_warehouses', relationshipId)
    if (relationship) {
      await upsertDocs('user_warehouses', [{
        ...relationship,
        _deleted: true,
        _synced: false
      }])
    }
    if (selectedStore.value) {
      await openStoreUsersDialog(selectedStore.value)
    }
  } catch (error) {
    console.error('Error removing user:', error)
    alert(t('failed-to-remove-user') || 'Failed to remove user')
  }
}

async function deleteEmployeeUser(user: any) {
  if (!confirm(`${t('delete-employee-confirm')} "${user.name}"? ${t('action-cannot-undone') || 'This action cannot be undone.'}`)) {
    return
  }

  try {
    // Prevent deleting admin users (shouldn't happen due to UI, but double-check)
    if (user.role === 'admin') {
      alert(t('cannot-delete-admin'))
      return
    }

    // Delete the user (soft delete)
    await deleteUser(user.id)

    // Remove phone from allowed list
    try {
      await removeAllowedPhone(user.phone)
    } catch (error) {
      console.warn('Could not remove phone from allowed list:', error)
      // Continue even if this fails
    }

    // Remove user from all warehouse/store relationships
    const userWarehouses = await queryDocs('user_warehouses', {
      selector: {
        user_id: user.id,
        _deleted: { $ne: true }
      }
    })

    if (userWarehouses.length > 0) {
      await upsertDocs('user_warehouses', userWarehouses.map(uw => ({
        ...uw,
        _deleted: true,
        _synced: false,
        updated_at: new Date().toISOString()
      })))
    }

    // Refresh users list
    const users = await queryDocs('users' as any, {
      selector: { deleted: { $ne: true } }
    })
    allUsers.value = users as any[]

    alert(t('employee-deleted-successfully'))
  } catch (error: any) {
    console.error('Error deleting employee:', error)
    alert(error.message || t('failed-to-delete-employee') || 'Failed to delete employee')
  }
}

// Products management functions
function getFakeProducts() {
  return [
    { code: 'PROD001', name: 'Laptop Computer', price: 899.99, cost_price: 600.00, init_qty: 15, bar_code: '1234567890123' },
    { code: 'PROD002', name: 'Wireless Mouse', price: 29.99, cost_price: 12.00, init_qty: 50, bar_code: '1234567890124' },
    { code: 'PROD003', name: 'Mechanical Keyboard', price: 129.99, cost_price: 70.00, init_qty: 25, bar_code: '1234567890125' },
    { code: 'PROD004', name: 'Monitor 27"', price: 299.99, cost_price: 180.00, init_qty: 20, bar_code: '1234567890126' },
    { code: 'PROD005', name: 'USB-C Cable', price: 19.99, cost_price: 5.00, init_qty: 100, bar_code: '1234567890127' },
    { code: 'PROD006', name: 'Webcam HD', price: 79.99, cost_price: 40.00, init_qty: 30, bar_code: '1234567890128' },
    { code: 'PROD007', name: 'Headphones Wireless', price: 149.99, cost_price: 80.00, init_qty: 40, bar_code: '1234567890129' },
    { code: 'PROD008', name: 'External Hard Drive 1TB', price: 89.99, cost_price: 50.00, init_qty: 35, bar_code: '1234567890130' },
    { code: 'PROD009', name: 'USB Flash Drive 64GB', price: 24.99, cost_price: 10.00, init_qty: 60, bar_code: '1234567890131' },
    { code: 'PROD010', name: 'Laptop Stand', price: 49.99, cost_price: 20.00, init_qty: 45, bar_code: '1234567890132' },
    { code: 'PROD011', name: 'Desk Lamp LED', price: 39.99, cost_price: 15.00, init_qty: 55, bar_code: '1234567890133' },
    { code: 'PROD012', name: 'Monitor Stand', price: 34.99, cost_price: 12.00, init_qty: 50, bar_code: '1234567890134' },
    { code: 'PROD013', name: 'Cable Management Kit', price: 19.99, cost_price: 8.00, init_qty: 70, bar_code: '1234567890135' },
    { code: 'PROD014', name: 'Laptop Sleeve', price: 29.99, cost_price: 12.00, init_qty: 40, bar_code: '1234567890136' },
    { code: 'PROD015', name: 'Wireless Charger', price: 44.99, cost_price: 20.00, init_qty: 30, bar_code: '1234567890137' },
    { code: 'PROD016', name: 'Phone Stand', price: 14.99, cost_price: 5.00, init_qty: 80, bar_code: '1234567890138' },
    { code: 'PROD017', name: 'HDMI Cable 2m', price: 12.99, cost_price: 4.00, init_qty: 90, bar_code: '1234567890139' },
    { code: 'PROD018', name: 'Ethernet Cable', price: 9.99, cost_price: 3.00, init_qty: 100, bar_code: '1234567890140' },
    { code: 'PROD019', name: 'Power Bank 20000mAh', price: 59.99, cost_price: 30.00, init_qty: 25, bar_code: '1234567890141' },
    { code: 'PROD020', name: 'Bluetooth Speaker', price: 69.99, cost_price: 35.00, init_qty: 35, bar_code: '1234567890142' }
  ]
}

function generateFakeProducts() {
  const fakeProducts = getFakeProducts()
  newProductsJson.value = JSON.stringify(fakeProducts, null, 2)
  productOperationResult.value = {
    success: true,
    message: `${t('generated-products')} ${fakeProducts.length} ${t('sample-products')}`
  }
}

async function generateAndImportFakeProducts() {
  if (!confirm(t('generate-fake-confirm'))) return

  const warehouseId = adminWarehouse.value?.id
  if (!warehouseId) {
    productOperationResult.value = {
      success: false,
      message: t('no-warehouse-found')
    }
    return
  }

  // Ensure current_warehouse is set for product queries to work
  if (!self.value.current_warehouse || self.value.current_warehouse.id !== warehouseId) {
    const warehouse = warehouses.value.find((w: Record<string, any>) => w.id === warehouseId)
    if (warehouse) {
      self.value.current_warehouse = warehouse
    }
  }

  isProcessing.value = true
  productOperationResult.value = null

  try {
    const fakeProducts = getFakeProducts()

    // Get all existing products for this warehouse
    const existingProducts = await queryDocs('products', {
      selector: {
        warehouse_id: warehouseId,
        deleted: { $ne: true }
      } as any
    })

    // Delete existing products
    if (existingProducts.length > 0) {
      const productIds = existingProducts.map(p => p.id)
      await deleteDocs('products', productIds, false)
    }

    // Prepare new products with warehouse_id
    const productsToInsert: Record<string, any>[] = fakeProducts.map(product => ({
      code: product.code,
      name: product.name,
      price: Number(product.price),
      cost_price: product.cost_price ? Number(product.cost_price) : null,
      init_qty: Number(product.init_qty),
      bar_code: product.bar_code || null,
      category_id: null,
      warehouse_id: warehouseId,
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }))

    // Insert new products
    await upsertProductsDB(productsToInsert)

    // Update JSON textarea
    newProductsJson.value = JSON.stringify(fakeProducts, null, 2)

    productOperationResult.value = {
      success: true,
      message: `${t('successfully-cleared')} ${existingProducts.length} ${t('and-imported')} ${productsToInsert.length} ${t('fake-products')}`
    }
  } catch (error) {
    console.error('Error generating and importing fake products:', error)
    productOperationResult.value = {
      success: false,
      message: `${t('failed-to-import-products') || 'Failed to import products'}: ${error instanceof Error ? error.message : t('unknown-error') || 'Unknown error'}`
    }
  } finally {
    isProcessing.value = false
  }
}

async function generateFakeSales() {
  if (!confirm(t('generate-sales-confirm'))) return

  const warehouseId = adminWarehouse.value?.id
  if (!warehouseId) {
    productOperationResult.value = {
      success: false,
      message: t('no-warehouse-found')
    }
    return
  }

  const storeId = self.value.current_store?.id
  if (!storeId) {
    productOperationResult.value = {
      success: false,
      message: t('no-store-selected')
    }
    return
  }

  isProcessing.value = true
  productOperationResult.value = null

  try {
    // Get all products for this warehouse
    const products = await queryDocs('products', {
      selector: {
        warehouse_id: warehouseId,
        deleted: { $ne: true }
      } as any
    })

    if (products.length === 0) {
      productOperationResult.value = {
        success: false,
        message: t('please-create-products-first')
      }
      return
    }

    // Get existing orders to determine next index
    const existingOrders = await queryDocs('orders', {
      selector: {
        deleted: { $ne: true }
      } as any
    })
    let nextIndex = existingOrders.length > 0 
      ? Math.max(...existingOrders.map((o: any) => o.index || 0)) + 1
      : 1

    // Generate sales for the past 30 days
    const sales: any[] = []
    const orderLines: any[] = []
    const today = new Date()
    
    // Payment methods
    const paymentMethods = ['cash', 'card', 'mobile_payment']
    
    // Generate 2-8 sales per day for 30 days
    for (let day = 0; day < 30; day++) {
      const saleDate = new Date(today)
      saleDate.setDate(saleDate.getDate() - day)
      
      // Random number of sales per day (2-8)
      const salesPerDay = Math.floor(Math.random() * 7) + 2
      
      for (let sale = 0; sale < salesPerDay; sale++) {
        // Random time during the day
        const saleTime = new Date(saleDate)
        saleTime.setHours(Math.floor(Math.random() * 12) + 8) // 8 AM to 8 PM
        saleTime.setMinutes(Math.floor(Math.random() * 60))
        
        // Random number of items (1-5)
        const numItems = Math.floor(Math.random() * 5) + 1
        const selectedProducts = []
        const usedProductIds = new Set()
        
        // Select random products
        for (let i = 0; i < numItems; i++) {
          let product
          let attempts = 0
          do {
            product = products[Math.floor(Math.random() * products.length)]
            attempts++
          } while (usedProductIds.has(product.id) && attempts < 10)
          
          if (product) {
            usedProductIds.add(product.id)
            const quantity = Math.floor(Math.random() * 3) + 1 // 1-3 items
            const unitPrice = product.price || 0
            const totalPrice = unitPrice * quantity
            
            selectedProducts.push({
              product_id: product.id,
              qte: quantity,
              unit_price: unitPrice,
              total_price: totalPrice,
              unit_cost_price: product.cost_price || null
            })
          }
        }
        
        if (selectedProducts.length === 0) continue
        
        const totalPrice = selectedProducts.reduce((sum, item) => sum + item.total_price, 0)
        const paymentMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)]
        
        // Create order
        const orderId = crypto.randomUUID()
        const order = {
          id: orderId,
          index: nextIndex++,
          date: saleTime.toISOString(),
          document_type: 3, // Voucher
          status: 1, // Confirmed
          payment_method: paymentMethod,
          type: 'sale',
          paid_price: totalPrice,
          total_price: totalPrice,
          tva: 0,
          ttc: totalPrice,
          reduction: 0,
          client_id: null,
          individual_id: null,
          delivery_id: null,
          doc_index: null,
          org_id: '', // Placeholder
          store_id: storeId,
          user_id: self.value.current_user?.id || null,
          updated_at: saleTime.toISOString(),
          synced: false,
          deleted: false
        }
        
        sales.push(order)
        
        // Create order lines
        selectedProducts.forEach((item) => {
          orderLines.push({
            id: crypto.randomUUID(),
            order_id: orderId,
            product_id: item.product_id,
            qte: item.qte,
            unit_price: item.unit_price,
            unit_cost_price: item.unit_cost_price,
            total_price: item.total_price,
            org_id: '', // Placeholder
            store_id: storeId,
            updated_at: saleTime.toISOString(),
            synced: false,
            deleted: false
          })
        })
      }
    }

    // Insert orders
    const { upsertDocs } = await import('@/pouchdb/queries')
    await upsertDocs('orders', sales)
    
    // Insert order lines
    await upsertDocs('order_lines', orderLines)

    productOperationResult.value = {
      success: true,
      message: `${t('successfully-generated')} ${sales.length} ${t('fake-sales')} ${orderLines.length} ${t('order-lines')}`
    }
  } catch (error) {
    console.error('Error generating fake sales:', error)
    productOperationResult.value = {
      success: false,
      message: `${t('failed-to-generate-sales')}: ${error instanceof Error ? error.message : t('unknown-error') || 'Unknown error'}`
    }
  } finally {
    isProcessing.value = false
  }
}

async function clearAllProducts() {
  if (!confirm(t('clear-all-confirm'))) return

  const warehouseId = adminWarehouse.value?.id
  if (!warehouseId) {
    productOperationResult.value = {
      success: false,
      message: t('no-warehouse-found')
    }
    return
  }

  isProcessing.value = true
  productOperationResult.value = null

  try {
    // Get all products for this warehouse
    const products = await queryDocs('products', {
      selector: {
        warehouse_id: warehouseId,
        deleted: { $ne: true }
      } as any
    })

    if (products.length === 0) {
      productOperationResult.value = {
        success: true,
        message: t('no-products-found')
      }
      isProcessing.value = false
      return
    }

    // Soft delete all products
    const productIds = products.map(p => p.id)
    await deleteDocs('products', productIds, false)

    productOperationResult.value = {
      success: true,
      message: `${t('successfully-deleted') || 'Successfully deleted'} ${products.length} ${t('products-deleted')}`
    }
  } catch (error) {
    console.error('Error clearing products:', error)
    productOperationResult.value = {
      success: false,
      message: `${t('failed-to-clear-products') || 'Failed to clear products'}: ${error instanceof Error ? error.message : t('unknown-error') || 'Unknown error'}`
    }
  } finally {
    isProcessing.value = false
  }
}

async function clearAndAddProducts() {
  if (!confirm(t('clear-add-confirm'))) return

  const warehouseId = adminWarehouse.value?.id
  if (!warehouseId) {
    productOperationResult.value = {
      success: false,
      message: t('no-warehouse-found')
    }
    return
  }

  isProcessing.value = true
  productOperationResult.value = null

  try {
    // Parse JSON
    let newProducts: any[]
    try {
      newProducts = JSON.parse(newProductsJson.value.trim())
      if (!Array.isArray(newProducts)) {
        throw new Error('Products must be an array')
      }
    } catch (parseError) {
      productOperationResult.value = {
        success: false,
        message: `${t('invalid-json')}: ${parseError instanceof Error ? parseError.message : t('unknown-error') || 'Unknown error'}`
      }
      isProcessing.value = false
      return
    }

    // Validate products
    for (const product of newProducts) {
      if (!product.code || !product.name || product.price === undefined || product.init_qty === undefined) {
        throw new Error(t('product-missing-fields'))
      }
    }

    // Get all existing products for this warehouse
    const existingProducts = await queryDocs('products', {
      selector: {
        warehouse_id: warehouseId,
        deleted: { $ne: true }
      } as any
    })

    // Delete existing products
    if (existingProducts.length > 0) {
      const productIds = existingProducts.map(p => p.id)
      await deleteDocs('products', productIds, false)
    }

    // Prepare new products with warehouse_id
    const productsToInsert: Record<string, any>[] = newProducts.map(product => ({
      code: product.code,
      name: product.name,
      price: Number(product.price),
      cost_price: product.cost_price ? Number(product.cost_price) : null,
      init_qty: Number(product.init_qty),
      bar_code: product.bar_code || null,
      category_id: product.category_id || null,
      warehouse_id: warehouseId,
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }))

    // Insert new products
    await upsertProductsDB(productsToInsert)

    // Ensure current_warehouse is set for product queries to work
    if (!self.value.current_warehouse || self.value.current_warehouse.id !== warehouseId) {
      const warehouse = warehouses.value.find((w: Record<string, any>) => w.id === warehouseId)
      if (warehouse) {
        self.value.current_warehouse = warehouse
      }
    }

    productOperationResult.value = {
      success: true,
      message: `${t('successfully-cleared')} ${existingProducts.length} ${t('old-products-cleared')} ${productsToInsert.length} ${t('new-products-added')}`
    }

    // Clear the JSON input
    newProductsJson.value = ''
  } catch (error) {
    console.error('Error clearing and adding products:', error)
    productOperationResult.value = {
      success: false,
      message: `${t('failed-to-process-products') || 'Failed to process products'}: ${error instanceof Error ? error.message : t('unknown-error') || 'Unknown error'}`
    }
  } finally {
    isProcessing.value = false
  }
}

// Allowed Phones Management Functions
async function addNewAllowedPhone() {
  if (!newAllowedPhone.value.trim()) {
    alert(t('please-enter-phone'))
    return
  }

  const phoneRegex = /^[0-9]{10,}$/
  if (!phoneRegex.test(newAllowedPhone.value.trim())) {
    alert(t('valid-phone-number'))
    return
  }

  try {
    const adminId = self.value.current_user?.id
    await addAllowedPhone(newAllowedPhone.value.trim(), adminId)
    newAllowedPhone.value = ''
    alert(t('phone-added-successfully'))
  } catch (error) {
    console.error('Error adding allowed phone:', error)
    alert(t('failed-to-add-phone'))
  }
}

async function removeAllowedPhoneNumber(phone: string) {
  if (!confirm(`${t('remove-phone-confirm')} ${phone} ${t('from-allowed-list')}?`)) {
    return
  }

  try {
    await removeAllowedPhone(phone)
    alert(t('phone-removed-successfully'))
  } catch (error) {
    console.error('Error removing allowed phone:', error)
    alert(t('failed-to-remove-phone'))
  }
}

function getAdminName(adminId: string): string {
  const admin = allUsers.value.find(u => u.id === adminId)
  return admin?.name || 'Unknown'
}

function formatDate(dateString: string): string {
  if (!dateString) return 'N/A'
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return dateString
  }
}

</script>

<style scoped>
.store-card {
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.store-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.modal.show {
  background-color: rgba(0, 0, 0, 0.5);
}
</style>
