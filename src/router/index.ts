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

import InvoiceView from '../pages/Sales/DocumentTemplates/Organization/InvoiceView.vue'
import VoucherView from '../pages/Sales/DocumentTemplates/Individual/VoucherView.vue'
import ProformaView from '../pages/Sales/DocumentTemplates/Organization/ProformaView.vue'
import PaymentVoucher from '../pages/Sales/DocumentTemplates/PaymentVoucher.vue'

import ContactPage from '../pages/BestElectronicsShop/ContactPage.vue'
import OrganizationsView from '@/views/OrganizationsView.vue'
import AuthView from '@/views/AuthView.vue'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/auth',
    name: 'auth',
    component: AuthView
  },
  {
    path: '/organizations',
    name: 'organizations',
    component: OrganizationsView
  },
  {
    path: '/',
    name: 'DashboardPage',
    component: DashboardPage
  },
  {
    path: '/create-product',
    name: 'CreateProductsPage',
    component: CreateProductsPage
  },
  {
    path: '/product-list',
    name: 'ProductsListPage',
    component: ProductsListPage
  },
  {
    path: '/edit-product/:id',
    name: 'EditProductsPage',
    component: EditProductsPage
  },
  {
    path: '/product-details/:id',
    name: 'ProductDetailsPage',
    component: ProductDetailsPage
  },

  {
    path: '/create-sales',
    name: 'CreateSalesPage',
    component: CreateSalesPage
  },
  {
    path: '/sales-list',
    name: 'SalesListPage',
    component: SalesListPage
  },
  {
    path: '/edit-sales/:id',
    name: 'EditSalesPage',
    component: EditSalesPage
  },
  {
    path: '/pos',
    name: 'PosPage',
    component: PosPage
  },

  {
    path: '/customer-list',
    name: 'CustomerListPage',
    component: CustomerListPage
  },
  {
    path: '/invoice/:order_id',
    name: 'invoice',
    component: InvoiceView
  },
  {
    path: '/voucher/:order_id',
    name: 'voucher',
    component: VoucherView
  },
  {
    path: '/proforma/:proforma_id',
    name: 'proforma',
    component: ProformaView
  },
  {
    path: '/payment/:payment_id',
    name: 'payment',
    component: PaymentVoucher
  },
  { path: '/contact', name: 'ContactPage', component: ContactPage }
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
