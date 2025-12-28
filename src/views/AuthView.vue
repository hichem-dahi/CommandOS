<template>
  <div class="d-flex justify-center align-center" style="height: 100vh; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
    <div
      class="inner text-center pa-12"
      :class="{ 'w-50': $vuetify.display.lgAndUp, 'w-100': !$vuetify.display.lgAndUp }"
    >
      <div class="w-100 text-center py-12">
        <img class="mx-auto mb-4" src="/logo-aes-cropped.png" height="60" alt="logo" />
      </div>
      
      <v-card class="py-8 px-6 text-center mx-auto ma-4" elevation="8" max-width="400" width="100%">
        <v-tabs v-model="tab" bg-color="transparent" class="mb-4">
          <v-tab value="login">{{ $t('login') }}</v-tab>
          <v-tab value="signup">{{ $t('signup') }}</v-tab>
        </v-tabs>

        <v-window v-model="tab">
          <!-- Login Tab -->
          <v-window-item value="login" :key="'login'">
            <v-form @submit.prevent="handleLogin" ref="loginFormRef">
              <v-text-field
                v-model="loginForm.phone"
                :label="$t('phone')"
                type="tel"
                density="compact"
                variant="outlined"
                class="mb-4"
                :rules="[rules.required, rules.phone]"
                prepend-inner-icon="mdi-phone"
                autocomplete="tel"
              />
              <v-text-field
                v-model="loginForm.password"
                :label="$t('password')"
                type="password"
                density="compact"
                variant="outlined"
                class="mb-4"
                :rules="[rules.required, rules.minLength]"
                prepend-inner-icon="mdi-lock"
                autocomplete="current-password"
              />
              <v-alert
                v-if="loginError"
                type="error"
                density="compact"
                class="mb-4"
                closable
                @click:close="loginError = ''"
              >
                {{ loginError }}
              </v-alert>
              <v-btn
                type="submit"
                block
                color="primary"
                :loading="isLoggingIn"
                :disabled="isLoggingIn || !loginForm.phone || !loginForm.password"
              >
                {{ $t('login') }}
              </v-btn>
            </v-form>
          </v-window-item>

          <!-- Signup Tab -->
          <v-window-item value="signup" :key="'signup'">
            <v-form @submit.prevent="handleSignup" ref="signupFormRef">
              <v-text-field
                v-model="signupForm.name"
                :label="$t('name')"
                density="compact"
                variant="outlined"
                class="mb-4"
                :rules="[rules.required, rules.minLengthName]"
                prepend-inner-icon="mdi-account"
                autocomplete="name"
              />
              <v-text-field
                v-model="signupForm.phone"
                :label="$t('phone')"
                type="tel"
                density="compact"
                variant="outlined"
                class="mb-4"
                :rules="[rules.required, rules.phone]"
                prepend-inner-icon="mdi-phone"
                autocomplete="tel"
              />
              <v-text-field
                v-model="signupForm.password"
                :label="$t('password')"
                type="password"
                density="compact"
                variant="outlined"
                class="mb-4"
                :rules="[rules.required, rules.minLength]"
                prepend-inner-icon="mdi-lock"
                autocomplete="new-password"
              />
              <v-text-field
                v-model="signupForm.confirmPassword"
                :label="$t('confirm-password')"
                type="password"
                density="compact"
                variant="outlined"
                class="mb-4"
                :rules="[rules.required, rules.passwordMatch]"
                prepend-inner-icon="mdi-lock-check"
                autocomplete="new-password"
              />
              <v-checkbox
                v-model="signupForm.isAdmin"
                :label="$t('sign-up-as-admin')"
                density="compact"
                class="mb-2"
              />
              <v-text-field
                v-model="signupForm.adminCode"
                :label="$t('admin-code')"
                density="compact"
                variant="outlined"
                class="mb-4"
                prepend-inner-icon="mdi-key"
                hint="Optional: Anyone can sign up as employee. Provide admin code to register as admin."
                persistent-hint
                :rules="[rules.adminCode]"
                type="password"
              />
              <v-alert
                v-if="signupError"
                type="error"
                density="compact"
                class="mb-4"
                closable
                @click:close="signupError = ''"
              >
                {{ signupError }}
              </v-alert>
              <v-btn
                type="submit"
                block
                color="primary"
                :loading="isSigningUp"
                :disabled="isSigningUp || !signupForm.name || !signupForm.phone || !signupForm.password || !signupForm.confirmPassword"
              >
                {{ $t('signup') }}
              </v-btn>
            </v-form>
          </v-window-item>
        </v-window>
      </v-card>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { createUser, authenticateUser } from '@/pouchdb/auth/users'
import { isPhoneAllowed } from '@/pouchdb/auth/allowedPhones'
import self, { resetLocalAuth } from '@/composables/localStore/useSelf'

const router = useRouter()

const tab = ref('login')
const isLoggingIn = ref(false)
const isSigningUp = ref(false)
const loginError = ref('')
const signupError = ref('')
const loginFormRef = ref()
const signupFormRef = ref()

// Use reactive to preserve form state when switching tabs
// The :key on v-window-item will preserve the component state
const loginForm = reactive({
  phone: '',
  password: ''
})
const signupForm = reactive({
  name: '',
  phone: '',
  password: '',
  confirmPassword: '',
  adminCode: '', // Required admin code - only admins can sign up
  isAdmin: false
})

const rules = {
  required: (value: string) => !!value || 'This field is required',
  phone: (value: string) => {
    if (!value) return 'This field is required'
    const phoneRegex = /^[0-9]{10,}$/
    return phoneRegex.test(value) || 'Please enter a valid phone number'
  },
  minLength: (value: string) => {
    if (!value) return 'This field is required'
    return value.length >= 6 || 'Password must be at least 6 characters'
  },
  minLengthName: (value: string) => {
    if (!value) return 'This field is required'
    return value.length >= 3 || 'Name must be at least 3 characters'
  },
  passwordMatch: (value: string) => {
    if (!value) return 'This field is required'
    return value === signupForm.password || 'Passwords do not match'
  },
  adminCode: (value: string) => {
    if (!value) return true // Admin code is optional
    return value === 'ADMIN2024' || 'Invalid admin code' // Change this to a secure code
  }
}

async function handleLogin() {
  loginError.value = ''
  
  // Validate form before submitting
  if (!loginForm.phone || !loginForm.password) {
    loginError.value = 'Please fill in all fields'
    return
  }

  // Validate password is not empty
  if (loginForm.password.trim().length === 0) {
    loginError.value = 'Password is required'
    return
  }

  isLoggingIn.value = true

  try {
    const user = await authenticateUser(loginForm.phone.trim(), loginForm.password)
    
    if (!user) {
      loginError.value = 'Invalid phone number or password'
      return
    }

    // Set user in self
    self.value = {
      user: {
        id: user.id,
        full_name: user.name,
        phone: user.phone
      },
      current_user: user,
      subscription: undefined
    }

    // Redirect to warehouse selection (user needs to select warehouse before accessing app)
    router.push({ name: 'WarehouseSelection' })
  } catch (error: any) {
    loginError.value = error.message || 'Login failed. Please try again.'
    console.error('Login error:', error)
  } finally {
    isLoggingIn.value = false
  }
}

async function handleSignup() {
  signupError.value = ''
  
  // Validate form before submitting
  if (!signupForm.name || !signupForm.phone || !signupForm.password || !signupForm.confirmPassword) {
    signupError.value = 'Please fill in all fields'
    return
  }

  // Validate password match
  if (signupForm.password !== signupForm.confirmPassword) {
    signupError.value = 'Passwords do not match'
    return
  }

  // Validate password length
  if (signupForm.password.length < 6) {
    signupError.value = 'Password must be at least 6 characters'
    return
  }

  isSigningUp.value = true

  try {
    // Check if phone already exists
    const { getUserByPhone } = await import('@/pouchdb/auth/users')
    const existingUser = await getUserByPhone(signupForm.phone.trim())
    
    if (existingUser) {
      signupError.value = 'Phone number already registered. Please login instead.'
      return
    }

    // Check if this is the first user (no users exist yet)
    const { queryDocs } = await import('@/pouchdb/queries')
    const allUsers = await queryDocs('users' as any, {
      selector: { deleted: { $ne: true } }
    })
    const isFirstUser = allUsers.length === 0

    // Check admin code
    const isAdminCode = signupForm.adminCode === 'ADMIN2024' // Change this to a secure code
    
    // Determine user role: admin if admin code provided or first user, otherwise employee
    const userRole = (isAdminCode || isFirstUser) ? 'admin' : 'employee'
    
    // If trying to become admin without code or first user status, require phone to be allowed
    if (userRole === 'admin' && !isAdminCode && !isFirstUser) {
      const phoneIsAllowed = await isPhoneAllowed(signupForm.phone.trim())
      if (!phoneIsAllowed) {
        signupError.value = 'To sign up as admin, you need to provide a valid admin code, or have your phone number added by an existing admin.'
        isSigningUp.value = false
        return
      }
    }
    
    // Employees can always sign up (no restrictions)
    // Admins need code, first user status, or phone in allowed list

    // Create user with appropriate role
    const user = await createUser({
      name: signupForm.name.trim(),
      phone: signupForm.phone.trim(),
      password: signupForm.password,
      role: userRole
    })

    // Set user in self
    self.value = {
      user: {
        id: user.id,
        full_name: user.name,
        phone: user.phone
      },
      current_user: user,
      subscription: undefined
    }

    // Redirect to warehouse selection (user needs to select warehouse before accessing app)
    router.push({ name: 'WarehouseSelection' })
  } catch (error: any) {
    signupError.value = error.message || 'Signup failed. Please try again.'
    console.error('Signup error:', error)
  } finally {
    isSigningUp.value = false
  }
}
</script>
