<template>
  <div class="card border-0 shadow-none rounded-1 mb-40">
    <div class="card-body p-xl-40">
      <h6 class="fs-18 mb-35 text-title fw-semibold">{{ $t('settings') }}</h6>
      <div class="row">
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">Company Name</label>
            <input
              type="text"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 text-title"
              placeholder="Pyle Corporation"
              required
            />
          </div>
        </div>
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">
              Company Phone Number
            </label>
            <input
              type="text"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 text-title"
              placeholder="990 321 52 36 21"
              required
            />
          </div>
        </div>
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">Default Email</label>
            <input
              type="text"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 text-title"
              placeholder="hello@pyle.com"
              required
            />
          </div>
        </div>
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">
              Default Currency
            </label>
            <select class="bg_ash border-0 rounded-1 fs-14 text-optional">
              <option value="0">USD Dollar</option>
              <option value="1">USD Dollar</option>
              <option value="2">USD Dollar</option>
            </select>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">
              {{ $t('default-language') }}
            </label>
            <select class="bg_ash border-0 rounded-1 fs-14 text-optional">
              <option value="0">{{ $t('us-english') }}</option>
              <option value="1">{{ $t('uk-english') }}</option>
              <option value="2">{{ $t('chinese') }}</option>
            </select>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">
              {{ $t('default-customer') }}
            </label>
            <select class="bg_ash border-0 rounded-1 fs-14 text-optional">
              <option value="0">{{ $t('walk-in-customer') }}</option>
              <option value="1">{{ $t('walk-in-customer') }}</option>
            </select>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">
              {{ $t('default-warehouse') }}
            </label>
            <select class="bg_ash border-0 rounded-1 fs-14 text-optional">
              <option value="0">{{ $t('walk-in-customer') }}</option>
              <option value="1">{{ $t('walk-in-customer') }}</option>
            </select>
          </div>
        </div>
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">{{ $t('footer') }}</label>
            <input
              type="text"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 text-title"
              placeholder="PYLE - Inventory Management With POS"
            />
          </div>
        </div>
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">{{ $t('developed-by') }}</label>
            <input
              type="text"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 text-title"
              placeholder="Pyle Corporation"
            />
          </div>
        </div>
        <div class="col-lg-8">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">{{ $t('address') }}</label>
            <input
              type="text"
              class="w-100 d-block shadow-none fs-14 bg_ash rounded-1 text-title"
              placeholder="413 North Las Vegas, NV 89032"
            />
          </div>
        </div>
        <div class="col-lg-4">
          <div class="form-group mb-30">
            <label class="d-block fs-14 text-black mb-2">{{ $t('company-logo') }}</label>
            <input
              type="file"
              class="w-100 d-block shadow-none fs-14 bg-transparent rounded-1 text-title ps-0"
            />
          </div>
        </div>
        <div class="col-lg-6">
          <button type="button" class="btn style-five">{{ $t('change-settings') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: "SystemSettings",
};
</script>