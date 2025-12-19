<template>
  <MainHeader />
  <MainSidebar />
  <div class="main-content bg_gray d-flex flex-column transition overflow-hidden">
    <BreadcrumbMenu pageTitle="Product Details" />
    <div class="row gx-0 mb-30 align-items-lg-end align-items-start">
      <div class="col-md-6 col-7"></div>
      <div class="col-md-6 col-5">
        <div class="filter-right d-flex align-items-center justify-content-end flex-wrap">
          <button
            type="button"
            class="btn style-five upload-btn px-xxl-6"
            data-bs-toggle="modal"
            data-bs-target="#barcodeModal"
          >
            <i class="ri-barcode-line me-2"></i>
            View Barcode
          </button>
        </div>
      </div>
    </div>
    <ProductDetails :product="product" />

    <!-- Barcode Modal -->
    <div
      class="modal fade"
      id="barcodeModal"
      tabindex="-1"
      aria-labelledby="barcodeModalLabel"
      aria-hidden="true"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="barcodeModalLabel">Product Barcode</h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
            ></button>
          </div>
          <div class="modal-body">
            <div class="d-flex justify-content-center p-4">
              <BarcodeView v-if="product" :product="product" density="compact" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <MainFooter />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { isString } from 'lodash'

import { useProductsQuery, type ProductData } from '@/composables/db/products/useGetProductsDb'

import MainHeader from '../../components/Layouts/MainHeader.vue'
import MainSidebar from '../../components/Layouts/MainSidebar.vue'
import BreadcrumbMenu from '../../components/Common/BreadcrumbMenu.vue'
import ProductDetails from '../../components/Products/ProductDetails/ProductDetails.vue'
import MainFooter from '../../components/Layouts/MainFooter.vue'
import BarcodeView from '@/views/WarehouseView/modals/BarcodeView.vue'

const route = useRoute()
const productQuery = useProductsQuery()

if (isString(route.params.id)) productQuery.product_id.value = route.params.id

const product = computed<ProductData | undefined>(() => productQuery.q.rows.value?.[0])

// Print barcode
const printBarcode = () => {
  window.print()
}
</script>

<style lang="scss" scoped>
.filter-left {
  button {
    margin-right: 10px;
  }
  .search-area {
    input {
      padding-left: 20px;
      &::placeholder {
        opacity: 0.8;
      }
    }
  }
}
.filter-right {
  a {
    margin-right: 10px;
    &:last-child {
      margin-right: 0;
    }
  }
  div,
  button {
    margin-right: 10px;
  }
}

@media only screen and (max-width: 767px) {
  .filter-left {
    .btn {
      margin-bottom: 15px;
    }
  }
  .filter-right {
    a,
    div,
    button {
      margin-bottom: 10px;
    }
  }
}

@media only screen and (min-width: 768px) and (max-width: 991px) {
  .filter-right {
    width: calc(100% + 20px);
    margin-left: -20px;
  }
}

@media only screen and (max-width: 991px) {
  .filter-left {
    margin-bottom: 20px;
  }
}

@media only screen and (min-width: 992px) {
  .filter-left {
    .search-area {
      width: 320px;
    }
  }
}

@media only screen and (min-width: 1400px) {
  .filter-left {
    button {
      margin-right: 15px;
    }
    .search-area {
      width: 320px;
    }
  }
  .filter-right {
    a,
    div,
    button {
      margin-right: 15px;
    }
  }
}
</style>
