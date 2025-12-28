<template>
  <div class="row mb-40">
    <div class="col-12">
      <div class="card border-0 rounded-1 pt-12 pb-12 mb-md-25">
        <table class="table style-two">
          <tbody>
            <tr>
              <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-normal">
                {{ $t('subtotal') }} :
              </th>
              <td class="fs-14 fw-semibold lh-1 text-optional text-end">
                {{ subtotal.toFixed(2) }} {{ $t('DA') }}
              </td>
            </tr>
            <tr>
              <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-normal">
                {{ $t('discount') }} :
              </th>
              <td class="fs-14 fw-semibold lh-1 text-optional text-end">
                <input
                  type="number"
                  :value="orderDiscount"
                  @input="$emit('update:orderDiscount', parseFloat(($event.target as HTMLInputElement).value) || 0)"
                  step="0.01"
                  min="0"
                  :max="subtotal"
                  class="form-control form-control-sm d-inline-block"
                  style="width: 100px; text-align: right;"
                />
                <span class="ms-1">{{ $t('DA') }}</span>
              </td>
            </tr>
            <tr>
              <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-normal">
                {{ $t('tax-rate') }} :
              </th>
              <td class="fs-14 fw-semibold lh-1 text-optional text-end">
                <input
                  type="number"
                  :value="taxRate"
                  @input="$emit('update:taxRate', parseFloat(($event.target as HTMLInputElement).value) || 0)"
                  step="0.1"
                  min="0"
                  max="100"
                  class="form-control form-control-sm d-inline-block"
                  style="width: 80px; text-align: right;"
                />
                <span class="ms-1">%</span>
              </td>
            </tr>
            <tr>
              <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-normal">
                {{ $t('tax-amount') }} :
              </th>
              <td class="fs-14 fw-semibold lh-1 text-optional text-end">
                {{ taxAmount.toFixed(2) }} {{ $t('DA') }}
              </td>
            </tr>
            <tr>
              <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-normal">
                {{ $t('shipping') }} :
              </th>
              <td class="fs-14 fw-semibold lh-1 text-optional text-end">
                0.00 {{ $t('DA') }}
              </td>
            </tr>
            <tr>
              <th scope="row" class="fs-14 text-title lh-1 ls-1 fw-semibold">
                {{ $t('grand-total') }} :
              </th>
              <td class="fs-14 fw-bold lh-1 text-purple text-end">
                {{ grandTotal.toFixed(2) }} {{ $t('DA') }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Payment Section -->
    <div class="col-12">
      <div class="row mb-25">
        <div class="col-md-6">
          <div class="form-group mb-25">
            <label class="d-block fs-14 text-black mb-2">{{ $t('payment-method') }}</label>
            <select
              :value="paymentMethod"
              @change="$emit('update:paymentMethod', ($event.target as HTMLSelectElement).value)"
              class="w-100 h-55 bg-white border-0 rounded-1 fs-14 text-optional"
            >
              <option value="cash">{{ $t('cash') }}</option>
              <option value="card">{{ $t('credit-card') }}</option>
              <option value="transfer">{{ $t('bank-transfer') }}</option>
              <option value="check">{{ $t('check') }}</option>
              <option value="mobile">{{ $t('mobile-payment') }}</option>
              <option value="credit">{{ $t('credit') }}</option>
            </select>
          </div>
        </div>
        <div class="col-md-6">
          <div class="form-group mb-25">
            <label class="d-block fs-14 text-black mb-2">{{ $t('amount-paid') }}</label>
            <input
              type="number"
              :value="paidAmount"
              @input="$emit('update:paidAmount', parseFloat(($event.target as HTMLInputElement).value) || 0)"
              :max="grandTotal"
              step="0.01"
              min="0"
              class="w-100 h-55 bg-white border-0 rounded-1 fs-14 text-black"
              :placeholder="`${$t('max')}: ${grandTotal.toFixed(2)} ${$t('DA')}`"
            />
            <small v-if="paidAmount < grandTotal" class="text-warning fs-12 d-block mt-1">
              {{ $t('remaining') }}: {{ (grandTotal - paidAmount).toFixed(2) }} {{ $t('DA') }}
            </small>
          </div>
        </div>
      </div>
    </div>

    <!-- Document Type -->
    <div class="col-12">
      <div class="row mb-25">
        <div class="col-md-6">
          <div class="form-group mb-25">
            <label class="d-block fs-14 text-black mb-2">Document Type</label>
            <select
              :value="documentType"
              @change="$emit('update:documentType', parseInt(($event.target as HTMLSelectElement).value))"
              class="w-100 h-55 bg-white border-0 rounded-1 fs-14 text-optional"
            >
              <option :value="3">Voucher (Receipt)</option>
              <option :value="1">Invoice</option>
              <option :value="4">Proforma Invoice</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <!-- Shipping Information -->
    <div class="col-12">
      <h6 class="fs-16 fw-bold text-title mb-20">Shipping Information (Optional)</h6>
      <div class="row mb-25">
        <div class="col-md-6">
          <div class="form-group mb-25">
            <label class="d-block fs-14 text-black mb-2">Shipping Cost</label>
            <input
              type="number"
              :value="shippingCost"
              @input="$emit('update:shippingCost', parseFloat(($event.target as HTMLInputElement).value) || 0)"
              step="0.01"
              min="0"
              class="w-100 h-55 bg-white border-0 rounded-1 fs-14 text-black"
              :placeholder="`0.00 ${$t('DA')}`"
            />
          </div>
        </div>
      </div>
      <div class="row mb-25">
        <div class="col-md-12">
          <div class="form-group mb-25">
            <label class="d-block fs-14 text-black mb-2">{{ $t('delivery-address') || 'Delivery Address' }}</label>
            <input
              type="text"
              :value="deliveryAddress"
              @input="$emit('update:deliveryAddress', ($event.target as HTMLInputElement).value)"
              class="w-100 h-55 bg-white border-0 rounded-1 fs-14 text-black"
              :placeholder="$t('street-address')"
            />
          </div>
        </div>
      </div>
      <div class="row mb-25">
        <div class="col-md-4">
          <div class="form-group mb-25">
            <label class="d-block fs-14 text-black mb-2">{{ $t('city') }}</label>
            <input
              type="text"
              :value="deliveryCity"
              @input="$emit('update:deliveryCity', ($event.target as HTMLInputElement).value)"
              class="w-100 h-55 bg-white border-0 rounded-1 fs-14 text-black"
              :placeholder="$t('city')"
            />
          </div>
        </div>
        <div class="col-md-4">
          <div class="form-group mb-25">
            <label class="d-block fs-14 text-black mb-2">{{ $t('postal-code') || 'Postal Code' }}</label>
            <input
              type="text"
              :value="deliveryPostalCode"
              @input="$emit('update:deliveryPostalCode', ($event.target as HTMLInputElement).value)"
              class="w-100 h-55 bg-white border-0 rounded-1 fs-14 text-black"
              :placeholder="$t('postal-code')"
            />
          </div>
        </div>
        <div class="col-md-4">
          <div class="form-group mb-25">
            <label class="d-block fs-14 text-black mb-2">{{ $t('country') }}</label>
            <input
              type="text"
              :value="deliveryCountry"
              @input="$emit('update:deliveryCountry', ($event.target as HTMLInputElement).value)"
              class="w-100 h-55 bg-white border-0 rounded-1 fs-14 text-black"
              :placeholder="$t('country')"
            />
          </div>
        </div>
      </div>
      <div class="row mb-25">
        <div class="col-md-12">
          <div class="form-group mb-25">
            <label class="d-block fs-14 text-black mb-2">{{ $t('delivery-notes') || 'Delivery Notes' }}</label>
            <textarea
              :value="deliveryNotes"
              @input="$emit('update:deliveryNotes', ($event.target as HTMLTextAreaElement).value)"
              cols="30"
              rows="3"
              :placeholder="$t('delivery-instructions')"
              class="d-block w-100 bg-white border-0 rounded-1 resize-none fs-14 text-title"
            ></textarea>
          </div>
        </div>
      </div>
    </div>

    <!-- Notes -->
    <div class="col-12">
      <div class="form-group mb-25">
        <label class="d-block fs-14 text-black mb-2">{{ $t('notes') }}</label>
        <textarea
          :value="notes"
          @input="$emit('update:notes', ($event.target as HTMLTextAreaElement).value)"
          cols="30"
          rows="10"
          :placeholder="$t('add-note')"
          class="d-block w-100 bg-white border-0 rounded-1 resize-none fs-14 text-title"
        ></textarea>
      </div>
    </div>

    <div class="col-xl-12">
      <div class="d-flex gap-3 flex-wrap">
        <button
          class="btn style-one d-inline-block transition border-0 fw-medium text-white rounded-1 fs-md-15 fs-lg-16 mb-20"
          type="button"
          :disabled="isSubmitting"
          @click="$emit('submit')"
        >
          Submit Sales
        </button>
        <button
          class="btn btn-secondary d-inline-block transition border-0 fw-medium text-white rounded-1 fs-md-15 fs-lg-16 mb-20"
          type="button"
          :disabled="isSubmitting"
          @click="$emit('save-draft')"
        >
          Save as Draft
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "SubmitPurchase",
  props: {
    subtotal: {
      type: Number,
      required: true,
    },
    orderDiscount: {
      type: Number,
      default: 0,
    },
    taxRate: {
      type: Number,
      default: 19,
    },
    taxAmount: {
      type: Number,
      required: true,
    },
    grandTotal: {
      type: Number,
      required: true,
    },
    isSubmitting: {
      type: Boolean,
      default: false,
    },
    paymentMethod: {
      type: String,
      default: "cash",
    },
    paidAmount: {
      type: Number,
      required: true,
    },
    documentType: {
      type: Number,
      default: 3, // DocumentType.Voucher
    },
    notes: {
      type: String,
      default: "",
    },
    shippingCost: {
      type: Number,
      default: 0,
    },
    deliveryAddress: {
      type: String,
      default: "",
    },
    deliveryCity: {
      type: String,
      default: "",
    },
    deliveryPostalCode: {
      type: String,
      default: "",
    },
    deliveryCountry: {
      type: String,
      default: "",
    },
    deliveryNotes: {
      type: String,
      default: "",
    },
  },
  emits: [
    "submit",
    "save-draft",
    "update:paymentMethod",
    "update:paidAmount",
    "update:documentType",
    "update:notes",
    "update:orderDiscount",
    "update:taxRate",
    "update:shippingCost",
    "update:deliveryAddress",
    "update:deliveryCity",
    "update:deliveryPostalCode",
    "update:deliveryCountry",
    "update:deliveryNotes",
  ],
});
</script>