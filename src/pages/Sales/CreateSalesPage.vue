<template>
  <MainHeader />
  <MainSidebar />
  <div
    class="main-content bg_gray d-flex flex-column transition overflow-hidden"
  >
    <BreadcrumbMenu :pageTitle="$t('create-sales')" />
    <div class="row mb-40">
      <div class="col-lg-4">
        <div class="form-group mb-25">
          <label class="d-block fs-14 text-black mb-2">{{ $t('date-time') }}</label>
          <input
            type="datetime-local"
            v-model="saleDate"
            class="w-100 h-55 bg_ash border-0 rounded-1 fs-14 text-black bg-white"
          />
        </div>
      </div>
      <div class="col-lg-8">
        <div class="form-group mb-25">
          <label class="d-block fs-14 text-black mb-2">{{ $t('customer') }}</label>
          <select
            class="bg-white border-0 rounded-1 fs-14 text-optional w-100 h-55"
            v-model="selectedCustomerId"
            @change="onCustomerChange"
          >
            <option disabled value="">{{ $t('select-customer') }}</option>
            <option
              v-for="customer in customers"
              :key="customer.id"
              :value="customer.id"
            >
              {{ customer.name }}{{ customer.phone ? ' - ' + customer.phone : '' }}
            </option>
            <option value="__new__">{{ $t('add-new-customer') }}</option>
          </select>
        </div>

        <div v-if="isAddingCustomer" class="row gx-2">
          <div class="col-md-4">
            <div class="form-group mb-15">
              <label class="d-block fs-14 text-black mb-2">{{ $t('name') }}</label>
              <input
                type="text"
                v-model="newCustomer.name"
                class="w-100 h-45 bg_ash border-0 rounded-1 fs-14 text-black bg-white"
                :placeholder="$t('customer-name')"
              />
            </div>
          </div>
          <div class="col-md-4">
            <div class="form-group mb-15">
              <label class="d-block fs-14 text-black mb-2">{{ $t('phone') }}</label>
              <input
                type="tel"
                v-model="newCustomer.phone"
                class="w-100 h-45 bg_ash border-0 rounded-1 fs-14 text-black bg-white"
                :placeholder="$t('phone')"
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
              {{ $t('save-customer') }}
            </button>
            <button
              type="button"
              class="btn btn-light border"
              @click="cancelNewCustomer"
            >
              {{ $t('cancel') }}
            </button>
          </div>
        </div>
      </div>
      <div class="col-12">
        <div class="form-group">
          <label class="d-block fs-14 text-black mb-2">{{ $t('choose-product') }}</label>
          <div class="search-area style-two position-relative w-100">
            <input
              v-model="productSearchQuery"
              type="text"
              :placeholder="$t('scan-barcode-placeholder')"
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
          @update-discount="updateProductDiscount"
          @update-tax="updateProductTax"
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
      @submit="handleSubmitSale"
      @save-draft="handleSaveDraft"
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

    <!-- Success Message Modal -->
    <div v-if="showSuccessMessage" class="success-modal-overlay" @click.self="closeSuccessMessage">
      <div class="success-modal">
        <div class="success-icon">✓</div>
        <h2 class="success-title">{{ $t('sale-completed') }}</h2>
        <div class="success-info">
          <p><strong>{{ $t('order-number') }}:</strong> {{ createdOrderNumber }}</p>
          <p><strong>{{ $t('document-type') }}:</strong> {{ createdDocumentType }}</p>
          <p><strong>{{ $t('total') }}:</strong> {{ formatMoney(createdOrderTotal) }} {{ $t('DA') }}</p>
          <p><strong>{{ $t('paid') }}:</strong> {{ formatMoney(createdOrderPaid) }} {{ $t('DA') }}</p>
          <p v-if="createdOrderRemaining > 0" class="remaining-amount">
            <strong>{{ $t('remaining') }}:</strong> {{ formatMoney(createdOrderRemaining) }} {{ $t('DA') }}
          </p>
        </div>
        <div class="success-actions">
          <button @click="printDocument" class="btn-print">
            {{ $t('print-document') }} {{ createdDocumentType }}
          </button>
          <button @click="closeSuccessMessage" class="btn-close">
            {{ $t('close') }}
          </button>
        </div>
      </div>
    </div>

    <div class="flex-grow-1"></div>
    <MainFooter />
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";
import { useI18n } from 'vue-i18n';
import { printDocument } from "@/utils/printDocument";
import { DocumentType, OrderStatus } from "@/models/models";
import { getDoc } from "@/pouchdb/queries";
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
    const { t } = useI18n();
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
        []) as Record<string, any>[];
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
        const existing = selectedProducts.value[existingIndex];
        existing.quantity += 1;
        recalculateProductSubtotal(existing);
      } else {
        // Add new product to selected products
        selectedProducts.value.push({
          id: product.id,
          product: product.name,
          code: product.code || product.bar_code || "",
          stock: "0", // TODO: Get actual stock from product_qty
          cost: product.price.toFixed(2),
          discount: "0.00",
          tax: "0.00",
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
        recalculateProductSubtotal(product);
      }
    }

    function updateProductDiscount(productId: number | string, discount: number) {
      const product = selectedProducts.value.find((p) => p.id === productId);
      if (product) {
        product.discount = Math.max(0, discount).toFixed(2);
        recalculateProductSubtotal(product);
      }
    }

    function updateProductTax(productId: number | string, tax: number) {
      const product = selectedProducts.value.find((p) => p.id === productId);
      if (product) {
        product.tax = Math.max(0, tax).toFixed(2);
        recalculateProductSubtotal(product);
      }
    }

    function recalculateProductSubtotal(product: any) {
      const cost = parseFloat(product.cost) || 0;
      const discount = parseFloat(product.discount) || 0;
      const tax = parseFloat(product.tax) || 0;
      // Calculate subtotal: (cost * quantity) - discount + tax
      product.subTotal = ((cost * product.quantity) - discount + tax).toFixed(2);
    }

    // Calculate subtotal (sum of all product subtotals)
    const subtotal = computed(() =>
      selectedProducts.value.reduce(
        (sum, p) => sum + parseFloat(p.subTotal || "0"),
        0
      )
    );

    // Order-level discount (will be added as prop)
    const orderDiscount = ref(0);
    
    // Tax rate (percentage, e.g., 19 for 19%)
    const taxRate = ref(19); // Default 19% VAT

    // Shipping information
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

    // Store created order data for printing
    const createdOrderData = ref<{
      orderId?: string
      orderDate?: string
      documentType?: DocumentType
      total: number
      paid: number
      lines: Array<{
        name: string
        qte: number
        unit_price: number
        total_price: number
      }>
      customerName?: string
      customerPhone?: string
      paymentMethod?: string
      notes?: string
    } | null>(null);

    const showSuccessMessage = ref(false);
    const createdOrderNumber = ref("");
    const createdDocumentType = ref("");
    const createdOrderTotal = ref(0);
    const createdOrderPaid = ref(0);
    const createdOrderRemaining = computed(() => createdOrderTotal.value - createdOrderPaid.value);

    // Watch for successful sale creation
    watch(
      () => orderService.upsertOrderlinesDb.isSuccess.value,
      async (isSuccess: boolean) => {
        if (isSuccess) {
          // Get the created order information
          const order = orderService.upsertOrdersDb.data.value?.[0];
          const orderId = order?.id;
          const orderDate = order?.date;
          const documentType = order?.document_type || DocumentType.Voucher;
          const total = order?.total_price || 0;
          const paid = order?.paid_price || 0;
          const paymentMethod = order?.payment_method || "cash";
          const notes = order?.notes || undefined;

          // Get customer info if individual_id exists
          let customerName: string | undefined;
          let customerPhone: string | undefined;
          if (order?.individual_id) {
            try {
              const customer = await getDoc("individuals", order.individual_id);
              if (customer) {
                customerName = customer.name;
                customerPhone = customer.phone;
              }
            } catch (error) {
              console.error("Error fetching customer:", error);
            }
          }

          // Get order lines from the original selected products (we have product names already)
          // Use the order lines data if available, otherwise fall back to selectedProducts
          const orderLines = orderService.upsertOrderlinesDb.data.value || [];
          const lines = orderLines.length > 0
            ? await Promise.all(
                orderLines.map(async (line: any) => {
                  let productName = "Unknown Product";
                  // Try to find in selectedProducts first (faster)
                  const selectedProduct = selectedProducts.value.find((p: any) => p.id === line.product_id);
                  if (selectedProduct) {
                    productName = selectedProduct.product || selectedProduct.name || productName;
                  } else if (line.product_id) {
                    // Fallback to database lookup
                    try {
                      const product = await getDoc("products", line.product_id);
                      if (product) {
                        productName = product.name || productName;
                      }
                    } catch (error) {
                      console.error("Error fetching product:", error);
                    }
                  }
                  return {
                    name: productName,
                    qte: line.qte || 0,
                    unit_price: line.unit_price || 0,
                    total_price: line.total_price || 0,
                  };
                })
              )
            : selectedProducts.value.map((p: any) => ({
                name: p.product || p.name || "Unknown Product",
                qte: p.quantity || 0,
                unit_price: parseFloat(p.cost) || 0,
                total_price: parseFloat(p.subTotal) || 0,
              }));

          // Store order data for printing
          createdOrderData.value = {
            orderId,
            orderDate,
            documentType,
            total,
            paid,
            lines,
            customerName,
            customerPhone,
            paymentMethod,
            notes,
          };

          // Set display values
          createdOrderNumber.value = orderId
            ? `#${orderId.substring(0, 8).toUpperCase()}`
            : `#${Date.now().toString().substring(5)}`;
          
          const docTypeNames: Record<number, string> = {
            [DocumentType.Invoice]: t('invoice-doc'),
            [DocumentType.Voucher]: t('receipt-doc'),
            [DocumentType.Proforma]: t('proforma-invoice'),
            [DocumentType.DeliveryNote]: t('delivery-note-doc'),
          };
          createdDocumentType.value = docTypeNames[documentType] || t('document');
          createdOrderTotal.value = total;
          createdOrderPaid.value = paid;

          // Clear form - only clear products (other fields are in data() and can't be accessed from setup())
          selectedProducts.value = [];

          // Show success message only for confirmed orders
          if (order.status === OrderStatus.Confirmed) {
            showSuccessMessage.value = true;
          } else {
            // For draft orders, show different message
            alert(`${t('draft-order-saved')}\n${t('order-number')}: ${createdOrderNumber.value}\n${t('status')}: ${t('pending')}\n\n${t('you-can-confirm-later')}`);
            showSuccessMessage.value = false;
          }
        }
      },
      { immediate: false }
    );

    // Watch for errors
    watch(
      () => orderService.error.value,
      (error) => {
        if (error && orderService.isCreatingSale.value) {
          console.error('Sale creation error:', error);
          // Error is already handled in useOrderService, but we can add additional handling here if needed
        }
      }
    );

    async function handlePrintDocument() {
      if (!createdOrderData.value) return;
      
      await printDocument(createdOrderData.value);
    }

    function closeSuccessMessage() {
      showSuccessMessage.value = false;
      createdOrderData.value = null;
      // Reset form fields when closing success message
      // These will be accessed via the component instance
    }

    // Function to reset form (will be called from methods)
    function resetFormFields() {
      // This will be called from handleSubmitSale and handleSaveDraft after success
      // We'll use a different approach - reset in the methods themselves
    }

    return {
      warehouseId,
      customers,
      saveIndividual,
      productSearchQuery,
      showProductSuggestions,
      filteredProducts,
      selectedProducts,
      subtotal,
      orderDiscount,
      taxRate,
      taxAmount,
      grandTotal,
      shippingCost,
      deliveryAddress,
      deliveryCity,
      deliveryPostalCode,
      deliveryCountry,
      deliveryNotes,
      orderService,
      formatMoney,
      onProductSearchInput,
      handleProductEnterKey,
      selectProduct,
      removeProduct,
      updateProductQuantity,
      updateProductDiscount,
      updateProductTax,
      showSuccessMessage,
      createdOrderNumber,
      createdDocumentType,
      createdOrderTotal,
      createdOrderPaid,
      createdOrderRemaining,
          printDocument: handlePrintDocument,
          closeSuccessMessage,
    };
  },
  data() {
    return {
      saleDate: (() => {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
      })(),
      selectedCustomerId: "",
      isAddingCustomer: false,
      newCustomer: {
        name: "",
        phone: "",
      },
      // Payment fields
      paymentMethod: "cash",
      paidAmount: 0, // Will be set to grandTotal via watch
      documentType: 3, // DocumentType.Voucher
      notes: "",
    };
  },
  watch: {
    grandTotal(newTotal: number) {
      // Auto-set paid amount to total when total changes (if not already set or if it exceeds new total)
      if (this.paidAmount === 0 || this.paidAmount > newTotal) {
        this.paidAmount = newTotal;
      }
    },
  },
  methods: {
    // Helper method to get current datetime in local format (YYYY-MM-DDTHH:mm)
    getCurrentDateTimeLocal() {
      const now = new Date();
      // Get local datetime string in format YYYY-MM-DDTHH:mm
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      return `${year}-${month}-${day}T${hours}:${minutes}`;
    },
    handleSubmitSale() {
      const { t } = useI18n();
      if (!this.selectedCustomerId) {
        alert(t('please-select-customer'));
        return;
      }

      if (!this.selectedProducts.length) {
        alert(t('please-add-product'));
        return;
      }

      if (this.orderService.isCreatingSale.value) return;

      // Validate payment method
      if (!this.paymentMethod) {
        alert(t('please-select-payment'));
        return;
      }

      // Validate payment amount
      if (this.paidAmount < 0) {
        alert(t('payment-cannot-negative'));
        return;
      }

      if (this.paidAmount > this.grandTotal) {
        alert(t('payment-cannot-exceed'));
        return;
      }

      // Warn if partial payment and document type is Voucher
      if (this.paidAmount < this.grandTotal && this.documentType === 3) {
        const remaining = (this.grandTotal - this.paidAmount).toFixed(2);
        if (!confirm(`${t('partial-payment-warning')} ${remaining} ${t('DA')}. ${t('continue-with-voucher')}`)) {
          return;
        }
      }

      const lines = this.selectedProducts.map((p: any) => {
        const cost = parseFloat(p.cost) || 0;
        const discount = parseFloat(p.discount) || 0;
        const tax = parseFloat(p.tax) || 0;
        const lineTotal = (cost * p.quantity) - discount + tax;
        
        return {
          product_id: p.id,
          qte: p.quantity,
          unit_price: cost,
          total_price: Math.max(0, lineTotal), // Ensure non-negative
          unit_cost_price: null,
        };
      });

      // Convert datetime-local format to ISO string for the order
      const orderDate = this.saleDate 
        ? new Date(this.saleDate).toISOString()
        : new Date().toISOString();

      // Calculate total tax from all product taxes + order tax
      const totalProductTax = this.selectedProducts.reduce(
        (sum, p) => sum + (parseFloat(p.tax) || 0),
        0
      );
      const totalTax = totalProductTax + this.taxAmount;

      this.orderService.createSale({
        lines,
        total: this.grandTotal,
        paid: this.paidAmount,
        reduction: this.orderDiscount, // Order-level discount
        payment_method: this.paymentMethod,
        date: orderDate,
        individual_id: this.selectedCustomerId,
        document_type: this.documentType,
        notes: this.notes || undefined,
        tva: totalTax, // Total tax amount
        status: OrderStatus.Confirmed, // Regular sale is confirmed
        shipping_cost: this.shippingCost || 0,
        delivery_address: this.deliveryAddress || undefined,
        delivery_city: this.deliveryCity || undefined,
        delivery_postal_code: this.deliveryPostalCode || undefined,
        delivery_country: this.deliveryCountry || undefined,
        delivery_notes: this.deliveryNotes || undefined,
      });
    },
    handleSaveDraft() {
      const { t } = useI18n();
      if (!this.selectedCustomerId) {
        alert(t('please-select-customer-draft'));
        return;
      }

      if (!this.selectedProducts.length) {
        alert(t('please-add-product-draft'));
        return;
      }

      if (this.orderService.isCreatingSale.value) return;

      const lines = this.selectedProducts.map((p: any) => {
        const cost = parseFloat(p.cost) || 0;
        const discount = parseFloat(p.discount) || 0;
        const tax = parseFloat(p.tax) || 0;
        const lineTotal = (cost * p.quantity) - discount + tax;
        
        return {
          product_id: p.id,
          qte: p.quantity,
          unit_price: cost,
          total_price: Math.max(0, lineTotal),
          unit_cost_price: null,
        };
      });

      // Convert datetime-local format to ISO string for the order
      const orderDate = this.saleDate 
        ? new Date(this.saleDate).toISOString()
        : new Date().toISOString();

      // Calculate total tax from all product taxes + order tax
      const totalProductTax = this.selectedProducts.reduce(
        (sum, p) => sum + (parseFloat(p.tax) || 0),
        0
      );
      const totalTax = totalProductTax + this.taxAmount;

      this.orderService.createSale({
        lines,
        total: this.grandTotal,
        paid: 0, // Draft orders have no payment yet
        reduction: this.orderDiscount,
        payment_method: this.paymentMethod,
        date: orderDate,
        individual_id: this.selectedCustomerId,
        document_type: this.documentType,
        notes: this.notes || undefined,
        tva: totalTax,
        status: OrderStatus.Pending, // Draft order is pending
        shipping_cost: this.shippingCost || 0,
        delivery_address: this.deliveryAddress || undefined,
        delivery_city: this.deliveryCity || undefined,
        delivery_postal_code: this.deliveryPostalCode || undefined,
        delivery_country: this.deliveryCountry || undefined,
        delivery_notes: this.deliveryNotes || undefined,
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

      this.newCustomer = { name: "", phone: "" };
      this.isAddingCustomer = false;
    },
    cancelNewCustomer() {
      this.isAddingCustomer = false;
      if (this.selectedCustomerId === "__new__") {
        this.selectedCustomerId = "";
      }
      this.newCustomer = { name: "", phone: "" };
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

/* Success Modal Styles */
.success-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.success-modal {
  background: white;
  border-radius: 12px;
  padding: 30px;
  max-width: 500px;
  width: 90%;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  animation: slideIn 0.3s ease-out;
}

@keyframes slideIn {
  from {
    transform: translateY(-20px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.success-icon {
  width: 60px;
  height: 60px;
  background-color: #4caf50;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 36px;
  font-weight: bold;
  margin: 0 auto 20px;
}

.success-title {
  text-align: center;
  font-size: 24px;
  font-weight: bold;
  color: #333;
  margin-bottom: 20px;
}

.success-info {
  margin: 20px 0;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 8px;
}

.success-info p {
  margin: 8px 0;
  font-size: 14px;
  color: #555;
}

.success-info strong {
  color: #333;
}

.remaining-amount {
  color: #d32f2f !important;
  font-weight: bold;
}

.success-actions {
  display: flex;
  gap: 10px;
  margin-top: 20px;
  justify-content: center;
}

.btn-print {
  background-color: #2196f3;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-print:hover {
  background-color: #1976d2;
}

.btn-close {
  background-color: #6c757d;
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-close:hover {
  background-color: #5a6268;
}
</style>