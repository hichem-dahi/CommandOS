<template>
  <div class="container-fluid">
    <!-- Tabs Navigation -->
    <ul class="nav nav-tabs mb-4" role="tablist">
      <li class="nav-item" role="presentation">
        <button
          class="nav-link"
          :class="{ active: activeTab === 'warehouses' }"
          @click="activeTab = 'warehouses'"
        >
          Warehouses
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button
          class="nav-link"
          :class="{ active: activeTab === 'stores' }"
          @click="activeTab = 'stores'"
        >
          Stores
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button
          class="nav-link"
          :class="{ active: activeTab === 'users' }"
          @click="activeTab = 'users'"
        >
          Users
        </button>
      </li>
    </ul>

    <!-- Warehouses Tab -->
    <div v-show="activeTab === 'warehouses'" class="tab-content">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h4 class="mb-0">Warehouses</h4>
        <button class="btn btn-primary" @click="openCreateWarehouseDialog()">
          <i class="ri-add-line me-2"></i>Create Warehouse
        </button>
      </div>

      <div class="row">
        <div
          v-for="warehouse in warehouses"
          :key="warehouse.id"
          class="col-md-6 col-lg-4 mb-4"
        >
          <div
            class="card warehouse-card h-100"
            :class="{ 'border-primary': selectedWarehouseId === warehouse.id }"
            @click="selectWarehouse(warehouse)"
            style="cursor: pointer;"
          >
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-start mb-3">
                <h5 class="card-title mb-0">{{ warehouse.name }}</h5>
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
                      <a class="dropdown-item" @click.stop="editWarehouse(warehouse)">
                        <i class="ri-edit-line me-2"></i>Edit
                      </a>
                    </li>
                    <li>
                      <a class="dropdown-item" @click.stop="openWarehouseUsersDialog(warehouse)">
                        <i class="ri-user-line me-2"></i>Manage Users
                      </a>
                    </li>
                    <li><hr class="dropdown-divider" /></li>
                    <li>
                      <a class="dropdown-item text-danger" @click.stop="deleteWarehouse(warehouse)">
                        <i class="ri-delete-bin-line me-2"></i>Delete
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
              <p class="text-muted mb-2">
                <i class="ri-map-pin-line me-1"></i>{{ warehouse.address || 'No address' }}
              </p>
              <div class="d-flex gap-2 flex-wrap">
                <span class="badge bg-primary">
                  {{ getWarehouseUserCount(warehouse.id) }} Users
                </span>
                <span class="badge bg-info">
                  {{ getStoreCount(warehouse.id) }} Stores
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="warehouses.length === 0" class="text-center py-5">
        <div class="card border-2 border-dashed p-5">
          <i class="ri-warehouse-line" style="font-size: 48px; color: #ccc;"></i>
          <h5 class="mt-3">No Warehouse Yet</h5>
          <p class="text-muted">Create your warehouse to get started. A default "Main Store" will be created automatically.</p>
          <button class="btn btn-primary mt-3" @click="openCreateWarehouseDialog()">
            <i class="ri-add-line me-2"></i>Create Warehouse
          </button>
        </div>
      </div>
    </div>

    <!-- Stores Tab -->
    <div v-show="activeTab === 'stores'" class="tab-content">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <h4 class="mb-0">Stores</h4>
        <button class="btn btn-primary" @click="openCreateStoreDialog()">
          <i class="ri-add-line me-2"></i>Create Store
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
                        <i class="ri-edit-line me-2"></i>Edit
                      </a>
                    </li>
                    <li><hr class="dropdown-divider" /></li>
                    <li>
                      <a class="dropdown-item text-danger" @click.stop="deleteStore(store)">
                        <i class="ri-delete-bin-line me-2"></i>Delete
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
              <p class="text-muted mb-2">
                <i class="ri-community-line me-1"></i>{{ getWarehouseName(store.warehouse_id) }}
              </p>
              <p class="text-muted mb-2" v-if="store.address">
                <i class="ri-map-pin-line me-1"></i>{{ store.address }}
              </p>
              <div class="d-flex gap-2">
                <span class="badge bg-primary">
                  {{ getStoreUserCount(store.id) }} Users
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="filteredStores.length === 0" class="text-center py-5">
        <p class="text-muted">No stores yet. Create your first store!</p>
      </div>
    </div>

    <!-- Users Tab -->
    <div v-show="activeTab === 'users'" class="tab-content">
      <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 class="mb-0">All Users</h4>
          <p class="text-muted mb-0 small">Employee users can only be created here by admins. Admins sign up with admin code.</p>
        </div>
        <button class="btn btn-primary" @click="openCreateEmployeeDialog()">
          <i class="ri-user-add-line me-2"></i>Create Employee
        </button>
      </div>

      <div class="card">
        <div class="card-body">
          <div class="table-responsive">
            <table class="table table-hover">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Warehouses</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="user in allUsers" :key="user.id">
                  <td>{{ user.name }}</td>
                  <td>{{ user.phone }}</td>
                  <td>
                    <span class="badge" :class="user.role === 'admin' ? 'bg-danger' : 'bg-secondary'">
                      {{ user.role || 'employee' }}
                    </span>
                  </td>
                  <td>
                    <span class="badge bg-primary">
                      {{ getUserWarehouseCount(user.id) }}
                    </span>
                  </td>
                  <td>
                    <button
                      class="btn btn-sm btn-outline-primary"
                      @click="openUserAssignDialog(user)"
                    >
                      <i class="ri-user-settings-line me-1"></i>Assign
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Create/Edit Warehouse Dialog -->
    <div
      class="modal fade"
      :class="{ show: warehouseDialog, 'd-block': warehouseDialog }"
      tabindex="-1"
      @click.self="closeWarehouseDialog"
    >
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">
              {{ editingWarehouse ? 'Edit Warehouse' : 'Create Warehouse' }}
            </h5>
            <button type="button" class="btn-close" @click="closeWarehouseDialog"></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="saveWarehouse">
              <div class="mb-3">
                <label class="form-label">Name *</label>
                <input
                  v-model="warehouseForm.name"
                  type="text"
                  class="form-control"
                  required
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Address</label>
                <textarea
                  v-model="warehouseForm.address"
                  class="form-control"
                  rows="2"
                ></textarea>
              </div>
              <div class="mb-3">
                <label class="form-label">Phone</label>
                <input
                  v-model="warehouseForm.phone"
                  type="tel"
                  class="form-control"
                />
              </div>
              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-secondary" @click="closeWarehouseDialog">
                  Cancel
                </button>
                <button type="submit" class="btn btn-primary">Save</button>
              </div>
            </form>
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
              {{ editingStore ? 'Edit Store' : 'Create Store' }}
            </h5>
            <button type="button" class="btn-close" @click="closeStoreDialog"></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="saveStore">
              <div class="mb-3">
                <label class="form-label">Warehouse *</label>
                <select
                  v-model="storeForm.warehouse_id"
                  class="form-select"
                  required
                  :disabled="true"
                >
                  <option :value="storeForm.warehouse_id">
                    {{ getWarehouseName(storeForm.warehouse_id) || 'Your Warehouse' }}
                  </option>
                </select>
                <small class="text-muted">Stores are automatically assigned to your warehouse</small>
              </div>
              <div class="mb-3">
                <label class="form-label">Name *</label>
                <input
                  v-model="storeForm.name"
                  type="text"
                  class="form-control"
                  required
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Address</label>
                <textarea
                  v-model="storeForm.address"
                  class="form-control"
                  rows="2"
                ></textarea>
              </div>
              <div class="mb-3">
                <label class="form-label">Phone</label>
                <input
                  v-model="storeForm.phone"
                  type="tel"
                  class="form-control"
                />
              </div>
              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-secondary" @click="closeStoreDialog">
                  Cancel
                </button>
                <button type="submit" class="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Warehouse Users Dialog -->
    <div
      class="modal fade"
      :class="{ show: warehouseUsersDialog, 'd-block': warehouseUsersDialog }"
      tabindex="-1"
      @click.self="warehouseUsersDialog = false"
    >
      <div class="modal-dialog modal-lg">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Manage Users - {{ selectedWarehouse?.name }}</h5>
            <button type="button" class="btn-close" @click="warehouseUsersDialog = false"></button>
          </div>
          <div class="modal-body">
            <div class="mb-3">
              <h6>Assigned Users</h6>
              <div class="list-group">
                <div
                  v-for="userWarehouse in warehouseUsers"
                  :key="userWarehouse.id"
                  class="list-group-item d-flex justify-content-between align-items-center"
                >
                  <div>
                    <strong>{{ getUserName(userWarehouse.user_id) }}</strong>
                    <span class="badge bg-secondary ms-2">{{ userWarehouse.role || 'employee' }}</span>
                  </div>
                  <button
                    class="btn btn-sm btn-outline-danger"
                    @click="removeUserFromWarehouse(userWarehouse.id)"
                  >
                    Remove
                  </button>
                </div>
                <div v-if="warehouseUsers.length === 0" class="list-group-item text-muted">
                  No users assigned
                </div>
              </div>
            </div>

            <hr />

            <form @submit.prevent="addUserToWarehouse">
              <h6 class="mb-3">Add User</h6>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label">Phone Number *</label>
                  <input
                    v-model="newUserPhone"
                    type="tel"
                    class="form-control"
                    placeholder="Enter user phone number"
                    required
                  />
                </div>
                <div class="col-md-4">
                  <label class="form-label">Role *</label>
                  <select v-model="newUserRole" class="form-select" required>
                    <option value="employee">Employee</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div class="col-md-2 d-flex align-items-end">
                  <button type="submit" class="btn btn-primary w-100">Add</button>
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
            <h5 class="modal-title">Create Employee User</h5>
            <button type="button" class="btn-close" @click="createEmployeeDialog = false"></button>
          </div>
          <div class="modal-body">
            <form @submit.prevent="createEmployee">
              <div class="mb-3">
                <label class="form-label">Name *</label>
                <input
                  v-model="employeeForm.name"
                  type="text"
                  class="form-control"
                  required
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Phone Number *</label>
                <input
                  v-model="employeeForm.phone"
                  type="tel"
                  class="form-control"
                  required
                  placeholder="10+ digits"
                />
              </div>
              <div class="mb-3">
                <label class="form-label">Password *</label>
                <input
                  v-model="employeeForm.password"
                  type="password"
                  class="form-control"
                  required
                  minlength="6"
                />
                <small class="text-muted">Minimum 6 characters</small>
              </div>
              <div class="mb-3">
                <label class="form-label">Assign to Warehouse *</label>
                <select
                  v-model="employeeForm.warehouse_id"
                  class="form-select"
                  required
                >
                  <option value="">Select Warehouse</option>
                  <option v-for="wh in warehouses" :key="wh.id" :value="wh.id">
                    {{ wh.name }}
                  </option>
                </select>
              </div>
              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-secondary" @click="createEmployeeDialog = false">
                  Cancel
                </button>
                <button type="submit" class="btn btn-primary">Create Employee</button>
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
            <h5 class="modal-title">Assign User - {{ selectedUser?.name }}</h5>
            <button type="button" class="btn-close" @click="userAssignDialog = false"></button>
          </div>
          <div class="modal-body">
            <div class="alert alert-info">
              <i class="ri-information-line me-2"></i>
              <strong>Note:</strong> Users assigned to a warehouse automatically have access to all stores in that warehouse. 
              Stores are used only to track where sales were made.
            </div>
            <h6 class="mt-3">Assign to Warehouse</h6>
            <div class="list-group">
              <div
                v-for="warehouse in warehouses"
                :key="warehouse.id"
                class="list-group-item d-flex justify-content-between align-items-center"
              >
                <div>
                  <strong>{{ warehouse.name }}</strong>
                  <div class="small text-muted">
                    {{ getStoreCount(warehouse.id) }} stores • {{ getWarehouseUserCount(warehouse.id) }} users
                  </div>
                </div>
                <button
                  v-if="!isUserInWarehouse(selectedUser?.id, warehouse.id)"
                  class="btn btn-sm btn-primary"
                  @click="assignUserToWarehouse(warehouse.id)"
                >
                  Assign
                </button>
                <span v-else class="badge bg-success">Assigned</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useLiveQueryCustom } from '@/composables/pouchdb/useLiveQuery'
import { queryDocs, getDoc, upsertDocs } from '@/pouchdb/queries'
import { getUserByPhone } from '@/pouchdb/auth/users'
import self from '@/composables/localStore/useSelf'
import type { Tables, TablesInsert } from '@/types/database.types'
import type { UserRole } from '@/pouchdb/auth/users'

const activeTab = ref<'warehouses' | 'stores' | 'users'>('warehouses')
const warehouses = ref<Tables<'warehouses'>[]>([])
const stores = ref<Tables<'stores'>[]>([])
const allUsers = ref<any[]>([])
const userWarehouses = ref<Tables<'user_warehouses'>[]>([])

const selectedWarehouseId = ref<string | null>(null)
const warehouseUsersDialog = ref(false)
const userAssignDialog = ref(false)
const warehouseDialog = ref(false)
const storeDialog = ref(false)
const createEmployeeDialog = ref(false)

const selectedWarehouse = ref<Tables<'warehouses'> | null>(null)
const selectedUser = ref<any | null>(null)
const editingWarehouse = ref<Tables<'warehouses'> | null>(null)
const editingStore = ref<Tables<'stores'> | null>(null)

const warehouseUsers = ref<Tables<'user_warehouses'>[]>([])

const newUserPhone = ref('')
const newUserRole = ref<UserRole>('employee')

const employeeForm = ref({
  name: '',
  phone: '',
  password: '',
  warehouse_id: ''
})

const warehouseForm = ref({
  name: '',
  address: '',
  phone: ''
})

const storeForm = ref({
  warehouse_id: '',
  name: '',
  address: '',
  phone: ''
})

// Load warehouses
const warehousesQuery = useLiveQueryCustom<Tables<'warehouses'>>(async () => {
  const results = await queryDocs('warehouses', {
    selector: { _deleted: { $ne: true } }
  })
  warehouses.value = results
  return results
})

// Load stores
const storesQuery = useLiveQueryCustom<Tables<'stores'>>(async () => {
  const results = await queryDocs('stores', {
    selector: { _deleted: { $ne: true } }
  })
  stores.value = results
  return results
})

// Load user-warehouse relationships
const userWarehousesQuery = useLiveQueryCustom<Tables<'user_warehouses'>>(async () => {
  const results = await queryDocs('user_warehouses', {
    selector: { _deleted: { $ne: true } }
  })
  userWarehouses.value = results
  return results
})

// Note: We don't load user_stores anymore since users are only assigned to warehouses
// Stores are just location markers for sales tracking

// Load all users
onMounted(async () => {
  const users = await queryDocs('users' as any, {
    selector: { deleted: { $ne: true } }
  })
  allUsers.value = users as any[]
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

const selectedWarehouseStores = computed(() => {
  if (!selectedWarehouseId.value) return []
  return stores.value.filter(s => s.warehouse_id === selectedWarehouseId.value)
})

function getSelectedWarehouseName(): string {
  const warehouse = warehouses.value.find(w => w.id === selectedWarehouseId.value)
  return warehouse?.name || ''
}

function getWarehouseName(warehouseId: string): string {
  const warehouse = warehouses.value.find(w => w.id === warehouseId)
  return warehouse?.name || 'Unknown'
}

function getWarehouseUserCount(warehouseId: string): number {
  return userWarehouses.value.filter(uw => uw.warehouse_id === warehouseId).length
}

function getStoreCount(warehouseId: string): number {
  return stores.value.filter(s => s.warehouse_id === warehouseId).length
}

function getStoreUserCount(storeId: string): number {
  // Users with warehouse access can work at all stores
  // This is just for display - actual access is via warehouse
  const store = stores.value.find(s => s.id === storeId)
  if (!store) return 0
  return getWarehouseUserCount(store.warehouse_id)
}

function getUserWarehouseCount(userId: string): number {
  return userWarehouses.value.filter(uw => uw.user_id === userId).length
}

function getUserStoreCount(userId: string): number {
  // Count stores in warehouses the user has access to
  const userWarehouseIds = userWarehouses.value
    .filter(uw => uw.user_id === userId)
    .map(uw => uw.warehouse_id)
  return stores.value.filter(s => userWarehouseIds.includes(s.warehouse_id)).length
}

function getUserName(userId: string): string {
  const user = allUsers.value.find(u => u.id === userId)
  return user?.name || 'Unknown User'
}

function isUserInWarehouse(userId: string | undefined, warehouseId: string): boolean {
  if (!userId) return false
  return userWarehouses.value.some(uw => uw.user_id === userId && uw.warehouse_id === warehouseId)
}


function selectWarehouse(warehouse: Tables<'warehouses'>) {
  selectedWarehouseId.value = warehouse.id
}

// Warehouse CRUD
function openCreateWarehouseDialog() {
  editingWarehouse.value = null
  warehouseForm.value = { name: '', address: '', phone: '' }
  warehouseDialog.value = true
}

function editWarehouse(warehouse: Tables<'warehouses'>) {
  editingWarehouse.value = warehouse
  warehouseForm.value = {
    name: warehouse.name,
    address: warehouse.address || '',
    phone: warehouse.phone || ''
  }
  warehouseDialog.value = true
}

function closeWarehouseDialog() {
  warehouseDialog.value = false
  editingWarehouse.value = null
  warehouseForm.value = { name: '', address: '', phone: '' }
}

async function saveWarehouse() {
  try {
    const warehouseData: TablesInsert<'warehouses'> = {
      name: warehouseForm.value.name,
      address: warehouseForm.value.address || null,
      phone: warehouseForm.value.phone || null,
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }

    if (editingWarehouse.value) {
      warehouseData.id = editingWarehouse.value.id
    }

    const savedWarehouses = await upsertDocs('warehouses', [warehouseData])
    const savedWarehouse = savedWarehouses[0]

    // If creating new warehouse (not editing)
    if (!editingWarehouse.value && self.value.current_user) {
      // Automatically assign current admin user to the warehouse
      const existingAssignment = await queryDocs('user_warehouses', {
        selector: {
          user_id: self.value.current_user.id,
          warehouse_id: savedWarehouse.id,
          _deleted: { $ne: true }
        }
      })

      if (existingAssignment.length === 0) {
        await upsertDocs('user_warehouses', [{
          user_id: self.value.current_user.id,
          warehouse_id: savedWarehouse.id,
          role: 'admin',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          _synced: false,
          _deleted: false
        }])
      }

      // Automatically create default "main-store"
      const existingStore = await queryDocs('stores', {
        selector: {
          warehouse_id: savedWarehouse.id,
          name: 'Main Store',
          _deleted: { $ne: true }
        }
      })

      if (existingStore.length === 0) {
        const defaultStore = await upsertDocs('stores', [{
          warehouse_id: savedWarehouse.id,
          name: 'Main Store',
          address: savedWarehouse.address || null,
          phone: savedWarehouse.phone || null,
          updated_at: new Date().toISOString(),
          _synced: false,
          _deleted: false
        }])

        // Note: Users are not assigned to stores - they get access via warehouse assignment
      }
    }

    closeWarehouseDialog()
  } catch (error) {
    console.error('Error saving warehouse:', error)
    alert('Failed to save warehouse')
  }
}

async function deleteWarehouse(warehouse: Tables<'warehouses'>) {
  if (!confirm(`Are you sure you want to delete "${warehouse.name}"?`)) return

  try {
    await upsertDocs('warehouses', [{
      ...warehouse,
      _deleted: true,
      _synced: false
    }])
  } catch (error) {
    console.error('Error deleting warehouse:', error)
    alert('Failed to delete warehouse')
  }
}

// Store CRUD
function openCreateStoreDialog() {
  editingStore.value = null
  // Auto-select admin's warehouse if only one exists
  const adminWarehouse = warehouses.value.find(wh => 
    userWarehouses.value.some(uw => 
      uw.warehouse_id === wh.id && 
      uw.user_id === self.value.current_user?.id &&
      uw.role === 'admin'
    )
  )
  storeForm.value = { 
    warehouse_id: adminWarehouse?.id || '', 
    name: '', 
    address: '', 
    phone: '' 
  }
  storeDialog.value = true
}

function editStore(store: Tables<'stores'>) {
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
    const storeData: TablesInsert<'stores'> = {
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
    alert('Failed to save store')
  }
}

async function deleteStore(store: Tables<'stores'>) {
  if (!confirm(`Are you sure you want to delete "${store.name}"?`)) return

  try {
    await upsertDocs('stores', [{
      ...store,
      _deleted: true,
      _synced: false
    }])
  } catch (error) {
    console.error('Error deleting store:', error)
    alert('Failed to delete store')
  }
}

// User Management
async function openWarehouseUsersDialog(warehouse: Tables<'warehouses'>) {
  selectedWarehouse.value = warehouse
  const users = await queryDocs('user_warehouses', {
    selector: {
      warehouse_id: warehouse.id,
      _deleted: { $ne: true }
    }
  })
  warehouseUsers.value = users
  warehouseUsersDialog.value = true
}


function openUserAssignDialog(user: any) {
  selectedUser.value = user
  userAssignDialog.value = true
}

async function assignUserToWarehouse(warehouseId: string) {
  if (!selectedUser.value) return

  try {
    const existing = await queryDocs('user_warehouses', {
      selector: {
        user_id: selectedUser.value.id,
        warehouse_id: warehouseId,
        _deleted: { $ne: true }
      }
    })

    if (existing.length > 0) {
      alert('User already assigned to this warehouse')
      return
    }

    await upsertDocs('user_warehouses', [{
      user_id: selectedUser.value.id,
      warehouse_id: warehouseId,
      role: 'employee',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }])
  } catch (error) {
    console.error('Error assigning user:', error)
    alert('Failed to assign user')
  }
}


async function addUserToWarehouse() {
  if (!selectedWarehouse.value || !newUserPhone.value) return

  try {
    const user = await getUserByPhone(newUserPhone.value)
    if (!user) {
      alert('User not found. Please create the employee user first using "Create Employee" button in Users tab.')
      return
    }

    const existing = await queryDocs('user_warehouses', {
      selector: {
        user_id: user.id,
        warehouse_id: selectedWarehouse.value.id,
        _deleted: { $ne: true }
      }
    })

    if (existing.length > 0) {
      alert('User already has access to this warehouse')
      return
    }

    await upsertDocs('user_warehouses', [{
      user_id: user.id,
      warehouse_id: selectedWarehouse.value.id,
      role: newUserRole.value,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }])

    await openWarehouseUsersDialog(selectedWarehouse.value)
    newUserPhone.value = ''
    newUserRole.value = 'employee'
  } catch (error) {
    console.error('Error adding user to warehouse:', error)
    alert('Failed to add user')
  }
}

// Employee Creation
function openCreateEmployeeDialog() {
  employeeForm.value = {
    name: '',
    phone: '',
    password: '',
    warehouse_id: warehouses.value.find(wh => 
      userWarehouses.value.some(uw => 
        uw.warehouse_id === wh.id && 
        uw.user_id === self.value.current_user?.id &&
        uw.role === 'admin'
      )
    )?.id || ''
  }
  createEmployeeDialog.value = true
}

async function createEmployee() {
  if (!employeeForm.value.name || !employeeForm.value.phone || !employeeForm.value.password || !employeeForm.value.warehouse_id) {
    alert('Please fill in all fields')
    return
  }

  if (employeeForm.value.password.length < 6) {
    alert('Password must be at least 6 characters')
    return
  }

  try {
    // Check if phone already exists
    const existingUser = await getUserByPhone(employeeForm.value.phone)
    if (existingUser) {
      alert('Phone number already registered. Please use "Assign" to add existing user to warehouse.')
      return
    }

    // Import createUser
    const { createUser } = await import('@/pouchdb/auth/users')

    // Create employee user
    const user = await createUser({
      name: employeeForm.value.name.trim(),
      phone: employeeForm.value.phone.trim(),
      password: employeeForm.value.password,
      role: 'employee'
    })

    // Automatically assign to warehouse
    await upsertDocs('user_warehouses', [{
      user_id: user.id,
      warehouse_id: employeeForm.value.warehouse_id,
      role: 'employee',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }])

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
      warehouse_id: ''
    }

    alert('Employee created and assigned to warehouse successfully!')
  } catch (error) {
    console.error('Error creating employee:', error)
    alert('Failed to create employee')
  }
}


async function removeUserFromWarehouse(relationshipId: string) {
  if (!confirm('Are you sure you want to remove this user?')) return

  try {
    const relationship = await getDoc('user_warehouses', relationshipId)
    if (relationship) {
      await upsertDocs('user_warehouses', [{
        ...relationship,
        _deleted: true,
        _synced: false
      }])
    }
    if (selectedWarehouse.value) {
      await openWarehouseUsersDialog(selectedWarehouse.value)
    }
  } catch (error) {
    console.error('Error removing user:', error)
    alert('Failed to remove user')
  }
}

</script>

<style scoped>
.warehouse-card,
.store-card {
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.warehouse-card:hover,
.store-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.warehouse-card.border-primary {
  border-color: #0d6efd !important;
}

.modal.show {
  background-color: rgba(0, 0, 0, 0.5);
}
</style>
