<template>
  <div class="container ptb-100">
    <h2 class="section-title mb-40 text-center text-dark">Browse All Products</h2>
    <div class="product-card-wrap d-flex flex-wrap">
      <div class="product-card" v-for="product in productsLoaded" :key="product.id">
        <router-link to="/shop-details">
          <img :src="product.image" alt="Image" />
        </router-link>
        <div class="d-flex justify-content-between align-items-center">
          <div class="product-info">
            <h3 class="fs-18 lh-1">
              <router-link to="/shop-details">
                {{ product.title }}
              </router-link>
            </h3>
            <span>${{ product.price }}</span>
          </div>
          <router-link
            to="/cart"
            class="add-to-cart d-flex flex-column justify-content-center align-items-center transition bg-white"
          >
            <img src="../../../assets/img/icons/shopping-cart.svg" alt="Image" />
          </router-link>
        </div>
      </div>
    </div>
    <div class="text-center mt-2">
      <button @click="loadMore" class="btn style-one px-xxl-5">Load More Products</button>
      <div v-if="showAlert" class="alert alert-success mt-3">
        {{ alertMessage }}
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export interface Product {
  id: number
  image: string
  title: string
  price: string
}

export interface ProductsContent {
  products: Product[]
  length: number
  showAlert: boolean
  alertMessage: string
}

// load all product images at once
const productImages = import.meta.glob('@/assets/img/products/*.webp', {
  eager: true,
  import: 'default'
}) as Record<string, string>

export default defineComponent({
  name: 'BrowseAllProducts',

  data(): ProductsContent {
    return {
      products: [
        {
          id: 1,
          image: productImages['/src/assets/img/products/product-2.webp'],
          title: 'Gaming Laptop',
          price: '540'
        },
        {
          id: 2,
          image: productImages['/src/assets/img/products/product-1.webp'],
          title: 'VR Box',
          price: '234'
        },
        {
          id: 3,
          image: productImages['/src/assets/img/products/product-3.webp'],
          title: 'Gaming VR',
          price: '123'
        },
        {
          id: 4,
          image: productImages['/src/assets/img/products/product-4.webp'],
          title: 'Gaming Headphone',
          price: '240'
        },
        {
          id: 5,
          image: productImages['/src/assets/img/products/product-5.webp'],
          title: 'Joy Stick',
          price: '125'
        }
        // ...continue same mapping
      ],

      length: 20,
      showAlert: false,
      alertMessage: 'All Products Loaded'
    }
  },

  methods: {
    loadMore() {
      if (this.length >= this.products.length) {
        this.showAlert = true
        this.alertMessage = 'All products have been loaded!'
        return
      }

      this.length += 5
    }
  },

  computed: {
    productsLoaded(): Product[] {
      return this.products.slice(0, this.length)
    }
  }
})
</script>

<style lang="scss" scoped>
.product-card-wrap {
  margin: 0 -7.5px;
  .product-card {
    margin: 0 7.5px 25px;
  }
}
.product-card {
  margin: 0 7.5px 30px;
  & > a {
    img {
      border-radius: 5px;
      margin: 0 0 24px;
    }
  }
  .add-to-cart {
    width: 46px;
    height: 46px;
    border-radius: 50%;
    background-color: var(--whiteColor);
    transition: var(--transition);
    img {
      display: block;
      margin: 0 auto;
      transition: var(--transition);
    }
    &:hover {
      background-color: var(--secondaryColor) !important;
      img {
        filter: brightness(0) invert(1);
      }
    }
  }
  .product-info {
    h3 {
      font-size: 18px;
      line-height: 26px;
      font-weight: 800;
      margin-bottom: 13px;
      a {
        color: var(--primaryColor);
        &:hover {
          color: var(--secondaryColor);
        }
      }
    }
    span {
      color: #5855eb;
      font-weight: 500;
    }
  }
}

@media only screen and (max-width: 767px) {
  .product-card-wrap {
    margin: 0;
    .product-card {
      width: 100%;
      margin: 0 0 25px;
    }
  }
}

@media only screen and (min-width: 768px) and (max-width: 991px) {
  .product-card-wrap {
    .product-card {
      width: calc(50% - 15px);
    }
  }
}

@media only screen and (min-width: 992px) and (max-width: 1199px) {
  .product-card-wrap {
    .product-card {
      width: calc(33.33% - 15px);
    }
  }
}

@media only screen and (min-width: 1200px) {
  .product-card-wrap {
    .product-card {
      width: calc(25% - 15px);
    }
  }
}

@media only screen and (min-width: 1400px) {
  .product-card-wrap {
    .product-card {
      width: calc(20% - 15px);
      margin: 0 7.5px 40px;
    }
  }
}
</style>
