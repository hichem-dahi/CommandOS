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
    meta: { requiresAuth: true }
  },
  {
    path: '/create-product',
    name: 'CreateProductsPage',
    component: CreateProductsPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/product-list',
    name: 'ProductsListPage',
    component: ProductsListPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/edit-product/:id',
    name: 'EditProductsPage',
    component: EditProductsPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/product-details/:id',
    name: 'ProductDetailsPage',
    component: ProductDetailsPage,
    meta: { requiresAuth: true }
  },

  {
    path: '/create-sales',
    name: 'CreateSalesPage',
    component: CreateSalesPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/sales-list',
    name: 'SalesListPage',
    component: SalesListPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/edit-sales',
    name: 'EditSalesPage',
    component: EditSalesPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/pos',
    name: 'PosPage',
    component: PosPage,
    meta: { requiresAuth: true }
  },

  {
    path: '/customer-list',
    name: 'CustomerListPage',
    component: CustomerListPage,
    meta: { requiresAuth: true }
  },
  {
    path: '/admin-settings',
    name: 'AdminSettings',
    component: AdminSettingsPage,
    meta: { requiresAuth: true, requiresAdmin: true }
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
