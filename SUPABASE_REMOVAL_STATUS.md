# Supabase Removal Status

## Current Status

Supabase is now **optional** - the app will run without it, but some features will be disabled.

## What Supabase is Still Used For

### 1. **Authentication** (Primary Use)
- User sign up (OTP-based)
- User login/verification
- OAuth (Google login)
- Session management
- User logout

**Files:**
- `src/composables/api/auth/useSignUpApi.ts`
- `src/composables/api/auth/useVerifyOtpApi.ts`
- `src/supabase/oauth.ts`
- `src/App.vue` (auth state listener)
- `src/components/Layouts/HeaderContent/ProfileDropdown.vue` (logout)

### 2. **User Profiles**
- Storing user profile data (name, email, phone)
- Linking users to organizations

**Files:**
- `src/composables/api/auth/useGetProfileApi.ts`
- `src/composables/api/auth/useUpdateProfileApi.ts`

### 3. **Organization API Calls** (Optional - can use PouchDB instead)
Some organization operations still call Supabase API:
- `useUpsertOrganizationsApi.ts`
- `useInsertOrganizationApi.ts`
- `useGetOrganizationApi.ts`
- `useDeleteOrganizationApi.ts`

**Note:** These are now optional - if Supabase isn't configured, they'll just log warnings.

### 4. **Push Notifications**
- Storing push subscription data

**Files:**
- `src/composables/api/pushSubscriptions/useInsertPushSubscriptionsApi.ts`

## How to Remove Supabase Completely

### Option 1: Keep Supabase for Auth Only (Recommended)
If you want to keep authentication but remove database usage:
1. ✅ Already done - database operations use PouchDB/CouchDB
2. Keep Supabase only for authentication
3. Store user profiles in CouchDB instead of Supabase

### Option 2: Replace Authentication Too
To completely remove Supabase, you need to:

1. **Replace Authentication System:**
   - Use CouchDB's built-in authentication
   - Or implement custom JWT-based auth
   - Or use another auth provider (Auth0, Firebase Auth, etc.)

2. **Migrate User Data:**
   - Export user profiles from Supabase
   - Import into CouchDB `users` or `profiles` database

3. **Update Auth Composables:**
   - Replace `useSignUpApi.ts` with CouchDB auth
   - Replace `useVerifyOtpApi.ts` with CouchDB auth
   - Update `App.vue` to use new auth system

4. **Remove Supabase Dependency:**
   ```bash
   npm uninstall @supabase/supabase-js
   ```

## Current Configuration

The app now checks if Supabase is configured before using it:

```typescript
// In src/supabase/supabase.ts
export const supabase = supabaseUrl && supabaseKey
  ? createClient<Database>(supabaseUrl, supabaseKey)
  : null
```

If Supabase is not configured:
- ✅ App will start without errors
- ⚠️ Authentication features will not work
- ⚠️ Some API calls will log warnings
- ✅ PouchDB/CouchDB operations will work normally

## Environment Variables

To use Supabase (for auth), add to `.env`:
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

To run without Supabase:
- Simply don't set these variables
- The app will run, but auth features will be disabled

## Next Steps

1. **If keeping Supabase for auth:** You're done! Just configure the env variables.

2. **If removing Supabase completely:**
   - Choose an authentication replacement
   - Migrate user data
   - Update auth composables
   - Test thoroughly
   - Remove Supabase dependency

