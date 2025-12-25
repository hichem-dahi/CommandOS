<template>
  <div class="card border-0 shadow-none rounded-1 mb-30">
    <div class="card-body p-xl-40">
      <h6 class="fs-18 mb-35 text-title fw-semibold">
        Selected Products For Sales
      </h6>
      <div class="table-responsive">
        <table class="table text-nowrap align-middle mb-0">
          <thead>
            <tr>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ps-0 ls-1">
                PRODUCT
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
                CODE
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
                UNIT COST
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
                STOCK
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
                QUANTITY
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
                DISCOUNT
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
                TAX
              </th>
              <th scope="col" class="text-title fw-normal fs-14 pt-0 ls-1">
                SUBTOTAL
              </th>
              <th
                scope="col"
                class="text-title fw-normal fs-14 pt-0 ls-1 text-end pe-0"
              >
                DELETE
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="product in products" :key="product.id">
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph ps-0">
                {{ product.product }}
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ product.code }}
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ product.cost }} DA
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                <span class="badge badge-success fw-semibold fs-14">
                  {{ product.stock }}
                </span>
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                <QuantityCounter
                  :model-value="product.quantity"
                  @update:model-value="(val) => updateQuantity(product.id, val)"
                />
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                <input
                  type="number"
                  :value="product.discount"
                  @input="updateDiscount(product.id, ($event.target as HTMLInputElement).value)"
                  step="0.01"
                  min="0"
                  class="form-control form-control-sm"
                  style="width: 80px; display: inline-block;"
                  placeholder="0.00"
                />
                <span class="ms-1">DA</span>
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                <input
                  type="number"
                  :value="product.tax"
                  @input="updateTax(product.id, ($event.target as HTMLInputElement).value)"
                  step="0.01"
                  min="0"
                  class="form-control form-control-sm"
                  style="width: 80px; display: inline-block;"
                  placeholder="0.00"
                />
                <span class="ms-1">DA</span>
              </td>
              <td class="shadow-none lh-1 fs-14 fw-normal text-paragraph">
                {{ product.subTotal }} DA
              </td>
              <td class="shadow-none lh-1 text-end pe-0">
                <div
                  class="button-group style-two ms-auto d-flex flex-wrap align-items-center"
                >
                  <button
                    type="button"
                    class="delete-btn border-0 bg-transparent"
                    @click="removeProduct(product.id)"
                    style="cursor: pointer;"
                  >
                    <img
                      src="../../../assets/img/icons/close.svg"
                      alt="Delete"
                    />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import QuantityCounter from "./QuantityCounter.vue";

export interface SelectedProduct {
  id: string | number;
  product: string;
  code: string;
  stock: string;
  cost: string;
  discount: string;
  tax: string;
  quantity: number;
  subTotal: string;
}

export default defineComponent({
  name: "SelectedProducts",
  components: {
    QuantityCounter,
  },
  props: {
    products: {
      type: Array as () => SelectedProduct[],
      default: () => [],
    },
  },
  emits: ["remove-product", "update-quantity", "update-discount", "update-tax"],
  methods: {
    removeProduct(productId: number | string) {
      this.$emit("remove-product", productId);
    },
    updateQuantity(productId: number | string, quantity: number) {
      this.$emit("update-quantity", productId, quantity);
    },
    updateDiscount(productId: number | string, value: string) {
      const discount = parseFloat(value) || 0;
      this.$emit("update-discount", productId, discount);
    },
    updateTax(productId: number | string, value: string) {
      const tax = parseFloat(value) || 0;
      this.$emit("update-tax", productId, tax);
    },
  },
});
</script>