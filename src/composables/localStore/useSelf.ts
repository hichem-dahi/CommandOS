import { useLocalStorage } from '@vueuse/core'
import type { User } from '@/pouchdb/auth/users'
import type { Tables } from '@/types/database.types'

interface ProfileUser {
  id?: string
  full_name?: string
  phone?: string
}

interface Profile {
  user?: ProfileUser
  current_user?: User
  subscription?: Subscription
  current_warehouse?: Tables<'warehouses'>
  current_store?: Tables<'stores'>
}

export enum Subscription {
  FREE = 0,
  PAID
}

const self = useLocalStorage<Profile>('self', {
  user: undefined,
  current_user: undefined,
  subscription: undefined
})

export function resetLocalAuth() {
  self.value = {
    user: undefined,
    current_user: undefined,
    subscription: undefined,
    current_warehouse: undefined,
    current_store: undefined
  }
}

export default self
