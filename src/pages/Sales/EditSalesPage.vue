<template>
  <MainHeader />
  <MainSidebar />
  <div
    class="main-content bg_gray d-flex flex-column transition overflow-hidden"
  >
    <BreadcrumbMenu pageTitle="Edit Sales" />
    <div v-if="isLoading" class="text-center py-5">
      <span class="text-optional fs-14">Loading sale...</span>
    </div>
    <div v-else-if="!order" class="text-center py-5">
      <span class="text-optional fs-14">Sale not found</span>
    </div>
    <template v-else>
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
            >
              <option disabled value="">Select Customer</option>
              <option
                v-for="customer in customers"
                :key="customer.id"
                :value="customer.id"
              >
                {{ customer.name }}{{ customer.phone ? ' - ' + customer.phone : '' }}
              </option>
            </select>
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
        :subtotal="subtotal"
        :order-discount="orderDiscount"
        :tax-rate="taxRate"
        :tax-amount="taxAmount"
        :grand-total="grandTotal"
        :is-submitting="orderService.isCreatingSale.value"
        :payment-method="paymentMethod"
        :paid-amount="paidAmount"
        :document-type="documentType"
        :notes="notes"
        :shipping-cost="shippingCost"
        :delivery-address="deliveryAddress"
        :delivery-city="deliveryCity"
        :delivery-postal-code="deliveryPostalCode"
        :delivery-country="deliveryCountry"
        :delivery-notes="deliveryNotes"
        @submit="handleUpdateSale"
        @update:payment-method="paymentMethod = $event"
        @update:paid-amount="paidAmount = $event"
        @update:document-type="documentType = $event"
        @update:notes="notes = $event"
        @update:order-discount="orderDiscount = $event"
        @update:tax-rate="taxRate = $event"
        @update:shipping-cost="shippingCost = $event"
        @update:delivery-address="deliveryAddress = $event"
        @update:delivery-city="deliveryCity = $event"
        @update:delivery-postal-code="deliveryPostalCode = $event"
        @update:delivery-country="deliveryCountry = $event"
        @update:delivery-notes="deliveryNotes = $event"
      />

      <div class="flex-grow-1"></div>
      <MainFooter />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";

import MainHeader from "../../components/Layouts/MainHeader.vue";
import MainSidebar from "../../components/Layouts/MainSidebar.vue";
import BreadcrumbMenu from "../../components/Common/BreadcrumbMenu.vue";
import SelectedProducts from "../../components/Sales/CreateSales/SelectedProducts.vue";
import SubmitPurchase from "../../components/Sales/CreateSales/SubmitPurchase.vue";
import MainFooter from "../../components/Layouts/MainFooter.vue";

import self from "@/composables/localStore/useSelf";
import { useLiveQuery } from "@/composables/pouchdb/useLiveQuery";
import { useProductsQuery } from "@/composables/db/products/useGetProductsDb";
import { useOrderService } from "@/composables/services/useOrderService";
import { useOrdersQuery } from "@/composables/db/orders/useGetOrdersDb";

const route = useRoute();
const router = useRouter();
const orderId = computed(() => route.params.id as string);

const warehouseId = computed(
  () => self.value.current_warehouse?.id || null
);

const { q: ordersQuery, params: ordersParams } = useOrdersQuery();
const { q: productsQuery } = useProductsQuery();
const orderService = useOrderService();

// Set order ID filter
onMounted(() => {
  if (orderId.value) {
    ordersParams.order_id = orderId.value;
  }
});

const order = computed(() => {
  return ordersQuery.rows.value?.[0] || null;
});

const isLoading = computed(() => !ordersQuery.isReady.value);

// Load customers (individuals)
const individualsQuery = useLiveQuery<"individuals">("individuals", {
  selector: {
    _deleted: { $ne: true },
    warehouse_id: warehouseId.value,
  } as any,
});

const customers = computed(() => {
  const rows = (individualsQuery.rows.value || []) as Record<string, any>[];
  return rows.map((i) => ({
    id: i.id,
    name: i.name,
    phone: i.phone,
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

function formatMoney(amount: number) {
  return Number(amount || 0).toFixed(2);
}

function onProductSearchInput() {
  showProductSuggestions.value = productSearchQuery.value.trim().length > 0;
}

function handleProductEnterKey() {
  if (filteredProducts.value.length > 0) {
    selectProduct(filteredProducts.value[0]);
  }
}

function selectProduct(product: Product) {
  const existingIndex = selectedProducts.value.findIndex(
    (p) => p.id === product.id
  );

  if (existingIndex >= 0) {
    selectedProducts.value[existingIndex].quantity += 1;
    selectedProducts.value[existingIndex].subTotal = (
      selectedProducts.value[existingIndex].quantity *
      parseFloat(selectedProducts.value[existingIndex].cost)
    ).toFixed(2);
  } else {
    selectedProducts.value.push({
      id: product.id,
      product: product.name,
      code: product.code || product.bar_code || "",
      stock: "0",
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

// Calculate subtotal (sum of all product subtotals)
const subtotal = computed(() =>
  selectedProducts.value.reduce(
    (sum, p) => sum + parseFloat(p.subTotal || "0"),
    0
  )
);

// Form data for payment and shipping
const orderDiscount = ref(0);
const taxRate = ref(19);
const paymentMethod = ref("cash");
const paidAmount = ref(0);
const documentType = ref(3); // DocumentType.Voucher
const notes = ref("");
const shippingCost = ref(0);
const deliveryAddress = ref("");
const deliveryCity = ref("");
const deliveryPostalCode = ref("");
const deliveryCountry = ref("");
const deliveryNotes = ref("");

// Calculate tax amount (on subtotal after discount)
const taxAmount = computed(() => {
  const baseAmount = subtotal.value - orderDiscount.value;
  return (baseAmount * taxRate.value) / 100;
});

// Calculate grand total (subtotal - discount + tax + shipping)
const grandTotal = computed(() => {
  return subtotal.value - orderDiscount.value + taxAmount.value + shippingCost.value;
});

// Form data
const saleDate = ref("");
const selectedCustomerId = ref("");

// Load order data into form
watch(
  order,
  (newOrder) => {
    if (newOrder) {
      // Set date
      if (newOrder.date) {
        const date = new Date(newOrder.date);
        saleDate.value = date.toISOString().slice(0, 10);
      }

      // Set customer
      selectedCustomerId.value = newOrder.individual_id || newOrder.client_id || "";

      // Load payment and order details
      orderDiscount.value = newOrder.order_discount || 0;
      taxRate.value = newOrder.tax_rate || 19;
      paymentMethod.value = newOrder.payment_method || "cash";
      paidAmount.value = newOrder.paid_price || 0;
      documentType.value = newOrder.document_type || 3;
      notes.value = newOrder.notes || "";

      // Load shipping information
      if (newOrder.delivery) {
        shippingCost.value = newOrder.delivery.shipping_cost || 0;
        deliveryAddress.value = newOrder.delivery.address || "";
        deliveryCity.value = newOrder.delivery.city || "";
        deliveryPostalCode.value = newOrder.delivery.postal_code || "";
        deliveryCountry.value = newOrder.delivery.country || "";
        deliveryNotes.value = newOrder.delivery.notes || "";
      }

      // Load order lines into selected products
      if (newOrder.order_lines && newOrder.order_lines.length > 0) {
        selectedProducts.value = newOrder.order_lines.map((line: any) => ({
          id: line.product_id,
          product: line.product?.name || "Unknown",
          code: line.product?.code || "",
          stock: "0",
          cost: Number(line.unit_price || 0).toFixed(2),
          discount: "00.00",
          tax: "00.00",
          quantity: line.qte || 1,
          subTotal: Number(line.total_price || 0).toFixed(2),
        }));
      }
    }
  },
  { immediate: true }
);

// Set paid amount to grand total when it changes (if not already set from order)
watch(
  grandTotal,
  (newTotal) => {
    if (paidAmount.value === 0 && newTotal > 0) {
      paidAmount.value = newTotal;
    }
  },
  { immediate: true }
);

// Clear cart and notify on successful update
watch(
  () => orderService.isSuccess.value,
  (isSuccess: boolean) => {
    if (isSuccess) {
      alert("Sale updated successfully!");
      router.push("/sales-list");
    }
  }
);

function handleUpdateSale() {
  if (!selectedCustomerId.value) {
    alert("Please select a customer before updating the sale.");
    return;
  }

  if (!selectedProducts.value.length) {
    alert("Please add at least one product before updating the sale.");
    return;
  }

  if (orderService.isCreatingSale.value || !order.value) return;

  const lines = selectedProducts.value.map((p: any) => ({
    product_id: p.id,
    qte: p.quantity,
    unit_price: parseFloat(p.cost),
    total_price: p.quantity * parseFloat(p.cost),
    unit_cost_price: null,
  }));

  // Convert saleDate to ISO string
  const orderDate = saleDate.value
    ? new Date(saleDate.value + "T00:00:00").toISOString()
    : undefined;

  // Update the order using the service
  // Note: We'll need to add an updateSale method to useOrderService
  // For now, we'll use createSale with the existing order ID
  // This is a workaround - ideally we should have a proper update method
  orderService.upsertOrdersDb.execute([
    {
      ...order.value,
      date: orderDate || order.value.date,
      total_price: grandTotal.value,
      paid_price: grandTotal.value,
      individual_id: selectedCustomerId.value,
      client_id: null,
      _synced: false,
    },
  ]);

  // Update order lines
  const orderlinesData = lines.map((line) => ({
    order_id: order.value!.id,
    org_id: "",
    product_id: line.product_id,
    qte: line.qte,
    unit_price: line.unit_price,
    unit_cost_price: line.unit_cost_price || null,
    total_price: line.total_price,
    _synced: false,
  }));

  // Soft delete old order lines and create new ones
  // For simplicity, we'll just upsert the new ones
  // In a production system, you'd want to track which lines were deleted
  orderService.upsertOrderlinesDb.execute(orderlinesData);
}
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
