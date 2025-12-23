<template>
  <MainHeader />
  <MainSidebar />
  <div
    class="main-content bg_gray d-flex flex-column transition overflow-hidden"
  >
    <BreadcrumbMenu pageTitle="Create Sales" />
    <div class="row mb-40">
      <div class="col-lg-4">
        <div class="form-group mb-25">
          <label class="d-block fs-14 text-black mb-2">Date</label>
          <input
            type="date"
            v-model="saleDate"
            class="w-100 h-55 bg_ash border-0 rounded-1 fs-14 text-black bg-white"
          />
        </div>
      </div>
      <div class="col-lg-8">
        <div class="form-group mb-25">
          <label class="d-block fs-14 text-black mb-2">Customer</label>
          <select
            class="bg-white border-0 rounded-1 fs-14 text-optional w-100 h-55"
            v-model="selectedCustomerId"
            @change="onCustomerChange"
          >
            <option disabled value="">Select Customer</option>
            <option
              v-for="customer in customers"
              :key="customer.id"
              :value="customer.id"
            >
              {{ customer.name }}{{ customer.phone ? ' - ' + customer.phone : '' }}
            </option>
            <option value="__new__">+ Add New Customer</option>
          </select>
        </div>

        <div v-if="isAddingCustomer" class="row gx-2">
          <div class="col-md-4">
            <div class="form-group mb-15">
              <label class="d-block fs-14 text-black mb-2">Name</label>
              <input
                type="text"
                v-model="newCustomer.name"
                class="w-100 h-45 bg_ash border-0 rounded-1 fs-14 text-black bg-white"
                placeholder="Customer name"
              />
            </div>
          </div>
          <div class="col-md-4">
            <div class="form-group mb-15">
              <label class="d-block fs-14 text-black mb-2">Phone</label>
              <input
                type="tel"
                v-model="newCustomer.phone"
                class="w-100 h-45 bg_ash border-0 rounded-1 fs-14 text-black bg-white"
                placeholder="Phone"
              />
            </div>
          </div>
          <div class="col-md-4">
            <div class="form-group mb-15">
              <label class="d-block fs-14 text-black mb-2">Address</label>
              <input
                type="text"
                v-model="newCustomer.address"
                class="w-100 h-45 bg_ash border-0 rounded-1 fs-14 text-black bg-white"
                placeholder="Address"
              />
            </div>
          </div>
          <div class="col-12">
            <button
              type="button"
              class="btn style-one me-2"
              @click="addNewCustomer"
              :disabled="!newCustomer.name"
            >
              Save Customer
            </button>
            <button
              type="button"
              class="btn btn-light border"
              @click="cancelNewCustomer"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
      <div class="col-12">
        <div class="form-group">
          <label class="d-block fs-14 text-black mb-2">Choose Product</label>
          <div class="search-area style-two position-relative w-100">
            <input
              v-model="productSearchQuery"
              type="text"
              placeholder="Scan barcode or search product by name/code..."
              @input="onProductSearchInput"
              @keydown.enter.prevent="handleProductEnterKey"
              class="w-100 h-55 bg_ash border-0 rounded-1 fs-14 text-black bg-white"
            />
            <button
              type="button"
              class="bg-transparent border-0 position-absolute top-0 end-0 h-100 pt-0 py-0 px-2"
              style="pointer-events: none;"
            >
              <img src="../../assets/img/icons/search.svg" alt="Image" />
            </button>

            <!-- Product Suggestions Dropdown -->
            <div
              v-if="showProductSuggestions && filteredProducts.length > 0"
              class="product-suggestions-dropdown"
            >
              <div
                v-for="product in filteredProducts"
                :key="product.id"
                class="suggestion-item"
                @click="selectProduct(product)"
              >
                <div class="d-flex justify-content-between align-items-center">
                  <div>
                    <div class="fw-semibold">{{ product.name }}</div>
                    <div class="text-muted small">
                      <span v-if="product.bar_code">{{ product.bar_code }}</span>
                      <span v-else-if="product.code">{{ product.code }}</span>
                    </div>
                  </div>
                  <div class="fw-bold text-success">
                    {{ formatMoney(product.price) }} DA
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="row mb-40">
      <div class="col-12">
        <SelectedProducts
          :products="selectedProducts"
          @remove-product="removeProduct"
          @update-quantity="updateProductQuantity"
        />
      </div>
    </div>
    <SubmitPurchase
      :grand-total="grandTotal"
      :is-submitting="orderService.isCreatingSale.value"
      @submit="handleSubmitSale"
    />

    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { computed, ref, watch } from "vue";

import MainHeader from "../../components/Layouts/MainHeader.vue";
import MainSidebar from "../../components/Layouts/MainSidebar.vue";
import BreadcrumbMenu from "../../components/Common/BreadcrumbMenu.vue";
import SelectedProducts from "../../components/Sales/CreateSales/SelectedProducts.vue";
import SubmitPurchase from "../../components/Sales/CreateSales/SubmitPurchase.vue";
import MainFooter from "../../components/Layouts/MainFooter.vue";

import self from "@/composables/localStore/useSelf";
import { useLiveQuery } from "@/composables/pouchdb/useLiveQuery";
import { useUpsertIndividualsDb } from "@/composables/db/individuals/useUpsertIndividualsDb";
import { useProductsQuery } from "@/composables/db/products/useGetProductsDb";
import { useOrderService } from "@/composables/services/useOrderService";
import type { Tables } from "@/types/database.types";

export default defineComponent({
  name: "CreateSalesPage",
  components: {
    MainHeader,
    MainSidebar,
    BreadcrumbMenu,
    SelectedProducts,
    SubmitPurchase,
    MainFooter,
  },
  setup() {
    const warehouseId = computed(
      () => self.value.current_warehouse?.id || null
    );

    const individualsQuery = useLiveQuery<"individuals">("individuals", {
      selector: {
        _deleted: { $ne: true },
        warehouse_id: warehouseId.value,
      } as any,
    });

    const upsertIndividualsDb = useUpsertIndividualsDb();
    const { q: productsQuery } = useProductsQuery();
    const orderService = useOrderService();

    const customers = computed(() => {
      const rows = (individualsQuery.rows.value ||
        []) as Tables<"individuals">[];
      // Map DB individuals to the shape used by the template
      return rows.map((i) => ({
        id: i.id,
        name: i.name,
        phone: i.phone,
        address: "", // address is not stored on individuals table
      }));
    });

    // Product search functionality
    const productSearchQuery = ref("");
    const showProductSuggestions = ref(false);
    const selectedProducts = ref<any[]>([]);

    type Product = {
      id: string;
      name: string;
      code: string;
      bar_code: string | null;
      price: number;
      cost_price?: number | null;
    };

    const products = computed<Product[]>(() => {
      if (!productsQuery.rows.value) return [];

      return productsQuery.rows.value.map((p: any) => ({
        id: p.id,
        name: p.name || "",
        code: p.code || "",
        bar_code: p.bar_code || null,
        price: Number(p.price || 0),
      }));
    });

    const filteredProducts = computed(() => {
      if (!productSearchQuery.value.trim()) return [];

      const query = productSearchQuery.value.toLowerCase().trim();
      return products.value
        .filter((p) => {
          return (
            p.name.toLowerCase().includes(query) ||
            p.code.toLowerCase().includes(query) ||
            (p.bar_code && p.bar_code.toLowerCase().includes(query))
          );
        })
        .slice(0, 10);
    });

    async function saveIndividual(name: string, phone: string, warehouseId: string) {
      upsertIndividualsDb.form.value = [
        {
          name,
          phone: phone || "",
          warehouse_id: warehouseId,
          _deleted: false,
          _synced: false,
          updated_at: new Date().toISOString(),
        },
      ];

      await upsertIndividualsDb.execute();
      const created = upsertIndividualsDb.data.value?.[0];

      return created;
    }

    function formatMoney(amount: number) {
      return Number(amount || 0).toFixed(2);
    }

    function onProductSearchInput() {
      showProductSuggestions.value =
        productSearchQuery.value.trim().length > 0;
    }

    function handleProductEnterKey() {
      if (filteredProducts.value.length > 0) {
        selectProduct(filteredProducts.value[0]);
      }
    }

    function selectProduct(product: Product) {
      // Check if product already exists in selected products
      const existingIndex = selectedProducts.value.findIndex(
        (p) => p.id === product.id
      );

      if (existingIndex >= 0) {
        // Increment quantity if product already exists
        selectedProducts.value[existingIndex].quantity += 1;
        selectedProducts.value[existingIndex].subTotal =
          selectedProducts.value[existingIndex].quantity *
          selectedProducts.value[existingIndex].cost;
      } else {
        // Add new product to selected products
        selectedProducts.value.push({
          id: product.id,
          product: product.name,
          code: product.code || product.bar_code || "",
          stock: "0", // TODO: Get actual stock from product_qty
          cost: product.price.toFixed(2),
          discount: "00.00",
          tax: "00.00",
          quantity: 1,
          subTotal: product.price.toFixed(2),
        });
      }

      productSearchQuery.value = "";
      showProductSuggestions.value = false;
    }

    function removeProduct(productId: number | string) {
      selectedProducts.value = selectedProducts.value.filter(
        (p) => p.id !== productId
      );
    }

    function updateProductQuantity(productId: number | string, quantity: number) {
      const product = selectedProducts.value.find((p) => p.id === productId);
      if (product) {
        product.quantity = Math.max(1, quantity);
        product.subTotal = (product.quantity * parseFloat(product.cost)).toFixed(2);
      }
    }

    const grandTotal = computed(() =>
      selectedProducts.value.reduce(
        (sum, p) => sum + parseFloat(p.subTotal || "0"),
        0
      )
    );

    // Clear cart and notify on successful sale
    watch(
      () => orderService.upsertOrderlinesDb.isSuccess.value,
      (isSuccess: boolean) => {
        if (isSuccess) {
          selectedProducts.value = [];
          alert("Sale completed successfully!");
        }
      }
    );

    return {
      warehouseId,
      customers,
      saveIndividual,
      productSearchQuery,
      showProductSuggestions,
      filteredProducts,
      selectedProducts,
      grandTotal,
      orderService,
      formatMoney,
      onProductSearchInput,
      handleProductEnterKey,
      selectProduct,
      removeProduct,
      updateProductQuantity,
    };
  },
  data() {
    return {
      saleDate: new Date().toISOString().slice(0, 10),
      selectedCustomerId: "",
      isAddingCustomer: false,
      newCustomer: {
        name: "",
        phone: "",
        address: "",
      },
    };
  },
  methods: {
    handleSubmitSale() {
      if (!this.selectedCustomerId) {
        alert("Please select a customer before submitting the sale.");
        return;
      }

      if (!this.selectedProducts.length) {
        alert("Please add at least one product before submitting the sale.");
        return;
      }

      if (this.orderService.isCreatingSale.value) return;

      const lines = this.selectedProducts.map((p: any) => ({
        product_id: p.id,
        qte: p.quantity,
        unit_price: parseFloat(p.cost),
        total_price: p.quantity * parseFloat(p.cost),
        unit_cost_price: null,
      }));

      this.orderService.createSale({
        lines,
        total: this.grandTotal,
        paid: this.grandTotal,
        reduction: 0,
        payment_method: "cash",
        individual_id: this.selectedCustomerId,
      });
    },
    onCustomerChange() {
      if (this.selectedCustomerId === "__new__") {
        this.isAddingCustomer = true;
      } else {
        this.isAddingCustomer = false;
      }
    },
    async addNewCustomer() {
      if (!this.newCustomer.name || !this.warehouseId) return;

      const created = await this.saveIndividual(
        this.newCustomer.name,
        this.newCustomer.phone,
        this.warehouseId as string
      );

      if (created && created.id) {
        this.selectedCustomerId = created.id;
      }

      this.newCustomer = { name: "", phone: "", address: "" };
      this.isAddingCustomer = false;
    },
    cancelNewCustomer() {
      this.isAddingCustomer = false;
      if (this.selectedCustomerId === "__new__") {
        this.selectedCustomerId = "";
      }
      this.newCustomer = { name: "", phone: "", address: "" };
    },
  },
});
</script>

<style scoped>
.product-suggestions-dropdown {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  z-index: 1000;
  max-height: 400px;
  overflow-y: auto;
  background: white;
  border: 1px solid #dee2e6;
  border-radius: 4px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.suggestion-item {
  padding: 12px 16px;
  cursor: pointer;
  border-bottom: 1px solid #f0f0f0;
}

.suggestion-item:last-child {
  border-bottom: none;
}

.suggestion-item:hover {
  background-color: #f8f9fa;
}
</style>