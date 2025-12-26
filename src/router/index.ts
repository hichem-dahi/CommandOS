import { createWebHistory, createRouter, type RouteRecordRaw } from 'vue-router'
import DashboardPage from '../pages/Dashboard/DashboardPage.vue'
import CreateProductsPage from '../pages/Products/CreateProductsPage.vue'
import ProductsListPage from '../pages/Products/ProductsListPage.vue'
import EditProductsPage from '../pages/Products/EditProductsPage.vue'
import ProductDetailsPage from '../pages/Products/ProductDetailsPage.vue'

import CreateSalesPage from '../pages/Sales/CreateSalesPage.vue'
import SalesListPage from '../pages/Sales/SalesListPage.vue'
import EditSalesPage from '../pages/Sales/EditSalesPage.vue'
import PosPage from '../pages/Sales/PosPage.vue'

import CustomerListPage from '../pages/People/CustomerListPage.vue'

import ContactPage from '../pages/BestElectronicsShop/ContactPage.vue'
import AuthView from '@/views/AuthView.vue'
import WarehouseSelectionView from '@/views/WarehouseSelectionView.vue'
import AdminSettingsPage from '@/pages/Settings/AdminSettingsPage.vue'
import { PERMISSIONS } from '@/composables/permissions/permissionConfig'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/',
    name: 'auth',
    component: AuthView,
    meta: { requiresAuth: false }
  },
  {
    path: '/auth',
    name: 'auth-alt',
    component: AuthView,
    meta: { requiresAuth: false }
  },
  {
    path: '/select-warehouse',
    name: 'WarehouseSelection',
    component: WarehouseSelectionView,
    meta: { requiresAuth: true, requiresWarehouse: false }
  },
  {
    path: '/dashboard',
    name: 'DashboardPage',
    component: DashboardPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.VIEW_DASHBOARD }
  },
  {
    path: '/create-product',
    name: 'CreateProductsPage',
    component: CreateProductsPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.CREATE_PRODUCT }
  },
  {
    path: '/product-list',
    name: 'ProductsListPage',
    component: ProductsListPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.VIEW_PRODUCTS }
  },
  {
    path: '/edit-product/:id',
    name: 'EditProductsPage',
    component: EditProductsPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.EDIT_PRODUCT }
  },
  {
    path: '/product-details/:id',
    name: 'ProductDetailsPage',
    component: ProductDetailsPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.VIEW_PRODUCT_DETAILS }
  },

  {
    path: '/create-sales',
    name: 'CreateSalesPage',
    component: CreateSalesPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.CREATE_SALE }
  },
  {
    path: '/sales-list',
    name: 'SalesListPage',
    component: SalesListPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.VIEW_SALES }
  },
  {
    path: '/edit-sales',
    name: 'EditSalesPage',
    component: EditSalesPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.EDIT_SALE }
  },
  {
    path: '/pos',
    name: 'PosPage',
    component: PosPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.VIEW_POS }
  },

  {
    path: '/customer-list',
    name: 'CustomerListPage',
    component: CustomerListPage,
    meta: { requiresAuth: true, permission: PERMISSIONS.VIEW_CUSTOMERS }
  },
  {
    path: '/admin-settings',
    name: 'AdminSettings',
    component: AdminSettingsPage,
    meta: { requiresAuth: true, requiresAdmin: true, permission: PERMISSIONS.VIEW_SETTINGS }
  },

  { path: '/contact', name: 'ContactPage', component: ContactPage, meta: { requiresAuth: true } }
]

const router = createRouter({
  history: createWebHistory(),
  linkExactActiveClass: 'active',
  routes,
  scrollBehavior() {
    return { top: 0, behavior: 'smooth' }
  }
})

export default router
