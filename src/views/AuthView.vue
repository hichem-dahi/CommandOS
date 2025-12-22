<template>
  <div class="d-flex justify-content-center align-items-center vh-100">
    <div class="text-center p-4 col-12 col-lg-6">
      <div class="w-100 text-center py-4">
        <img src="/logo-aes-cropped.png" height="60" alt="logo" />
      </div>

      <button class="btn btn-outline-secondary mb-3" @click="setFreeMode">
        {{ $t('free-mode') }}
      </button>

      <div class="card shadow-sm mx-auto" style="max-width: 400px">
        <div class="card-body p-4">
          <!-- STEP 1: EMAIL -->
          <div v-if="step === Steps.SendEmail">
            <h3 class="h6 mb-3">{{ $t('Submit Your Email') }}</h3>

            <input
              type="email"
              class="form-control mb-2"
              :placeholder="$t('email')"
              v-model.trim="form.email"
            />

            <div v-if="isError" class="text-danger small mb-2">
              {{ signUpApi.state.value?.error?.message }}
            </div>

            <button
              class="btn btn-dark w-100"
              :disabled="signUpApi.isLoading.value"
              @click="submitEmail"
            >
              {{ $t('confirm') }}
            </button>
          </div>

          <!-- STEP 2: OTP -->
          <div v-else-if="step === Steps.SendCode">
            <h3 class="h6 mb-3">{{ $t('Verify Your Account') }}</h3>

            <p class="small">
              {{ $t('We sent a verification code to') }} <br />
              <strong>{{ form.email }}</strong>
            </p>

            <input
              type="text"
              class="form-control text-center mb-2"
              maxlength="6"
              v-model="form.code"
              placeholder="------"
            />

            <div v-if="isError" class="text-danger small mb-2">
              {{ veryifyOtpApi.state.value?.error?.message }}
            </div>

            <button
              class="btn btn-secondary w-100 my-3"
              :disabled="veryifyOtpApi.isLoading.value"
              @click="submitCode"
            >
              {{ $t('confirm') }}
            </button>

            <div class="small text-muted">
              <a v-if="codeTimer === 0" href="#" @click.prevent="submitEmail">
                {{ $t('Resend') }}
              </a>
              <span v-else>
                {{ $t('wait-to-resend').replace('xx', codeTimer.toString()) }}
              </span>
            </div>
          </div>

          <!-- STEP 3: PROFILE -->
          <div v-else-if="step === Steps.FillUserForm">
            <h3 class="h6 mb-3">{{ $t('Complete Your Profile') }}</h3>

            <input
              type="text"
              class="form-control mb-2"
              :placeholder="$t('name')"
              v-model="form.full_name"
            />

            <input
              type="tel"
              class="form-control mb-2"
              :placeholder="$t('phone')"
              v-model="form.phone"
            />

            <div v-if="isError" class="text-danger small mb-2">
              {{ updateProfileApi.state.value?.error?.message }}
            </div>

            <button
              class="btn btn-primary w-100"
              :disabled="updateProfileApi.isLoading.value"
              @click="submitProfile"
            >
              {{ $t('confirm') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import self, { Subscription } from '@/composables/localStore/useSelf'

import { useSignUpApi } from '@/composables/api/auth/useSignUpApi'
import { useVerifyCodeApi } from '@/composables/api/auth/useVerifyOtpApi'

import { useUpdateProfileApi } from '@/composables/api/auth/useUpdateProfileApi'
import { useGetProfileApi } from '@/composables/api/auth/useGetProfileApi'

enum Steps {
  SendEmail = 1,
  SendCode,
  FillUserForm
}

const router = useRouter()

const step = ref(Steps.SendEmail)
const isError = ref(false)

const signUpApi = useSignUpApi()
const veryifyOtpApi = useVerifyCodeApi()
const getProfileApi = useGetProfileApi()
const updateProfileApi = useUpdateProfileApi()

const form = reactive({
  email: '',
  code: '',
  full_name: '',
  phone: ''
})

const codeTimer = ref(30)
let interval: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  const session = self.value.session
  if (session?.user) {
    step.value = Steps.FillUserForm
    getProfileApi.userId.value = session.user.id
    getProfileApi.execute()
  }
})

onUnmounted(() => {
  if (interval) {
    clearInterval(interval)
    interval = null
  }
})

const errorMessage = computed(
  () =>
    signUpApi.state.value?.error?.message ||
    getProfileApi.state.value?.error?.message ||
    veryifyOtpApi.state.value?.error?.message ||
    updateProfileApi.state.value?.error?.message
)

function setFreeMode() {
  self.value.subscription = Subscription.FREE
  router.push({ name: 'organizations' })
}

function submitEmail() {
  signUpApi.params.email = form.email.toLowerCase()
  signUpApi.execute()
}

function submitCode() {
  veryifyOtpApi.params.email = form.email
  veryifyOtpApi.params.code = form.code
  veryifyOtpApi.execute()
}

function submitProfile() {
  self.value.subscription = Subscription.PAID
  updateProfileApi.form.value = {
    id: self.value.session?.user.id,
    full_name: form.full_name,
    phone: form.phone
  }
  updateProfileApi.execute()
}

const startTimer = () => {
  if (interval) clearInterval(interval) // Clear previous timer if exists
  codeTimer.value = 30
  interval = setInterval(() => {
    if (codeTimer.value > 0) {
      codeTimer.value--
    } else {
      clearInterval(interval!)
    }
  }, 1000)
}

const pasteOtpFromClipboard = async () => {
  try {
    const text = await navigator.clipboard.readText()
    if (/^\d{6}$/.test(text)) {
      // Assuming a 6-digit OTP
      form.code = text
      submitCode()
    }
  } catch (error) {
    console.error('Clipboard read failed:', error)
  }
}

watch(
  () => signUpApi.isSuccess.value,
  (isSuccess) => {
    if (isSuccess) {
      if (step.value == Steps.SendEmail) step.value = Steps.SendCode
      startTimer()
    }
  }
)

watch(
  () => veryifyOtpApi.isSuccess.value,
  (isSuccess) => {
    if (isSuccess && step.value == Steps.SendCode) {
      step.value = Steps.FillUserForm
      getProfileApi.userId.value = veryifyOtpApi.data.value?.user?.id
      getProfileApi.execute()
    }
  }
)

watch(
  () => getProfileApi.isSuccess.value,
  (isSuccess) => {
    const full_name = getProfileApi.data.value?.full_name
    if (isSuccess && !full_name) {
      step.value = Steps.FillUserForm
    } else if (isSuccess && full_name) {
      self.value.user = getProfileApi.data.value || undefined
      router.push({ name: 'organizations' })
    }
  }
)

watch(
  () => updateProfileApi.isSuccess.value,
  (isSuccess) => {
    const full_name = updateProfileApi.data.value?.full_name
    if (isSuccess && full_name) {
      router.push({ name: 'organizations' })
    }
  }
)

watch(errorMessage, (errorMessage) => {
  if (errorMessage) {
    isError.value = true
    setTimeout(() => (isError.value = false), 2000)
  }
})
</script>
