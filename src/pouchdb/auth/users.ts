/**
 * User authentication and management
 * Users are authenticated with name, phone, and password
 */

import { localDB, getDocId, docToRow } from '../pouchdb'
import { upsertDocs, queryDocs, getDoc } from '../queries'

export type UserRole = 'admin' | 'employee'

export interface User {
  id: string
  name: string
  phone: string
  password_hash: string // bcrypt hash
  role: UserRole // User role: admin or employee
  created_at: string
  updated_at: string
  synced: boolean
  deleted: boolean
}

export interface UserInsert {
  id?: string
  name: string
  phone: string
  password_hash: string
  role?: UserRole // Default to 'employee' if not provided
  created_at?: string
  updated_at?: string
  synced?: boolean
  deleted?: boolean
}

// Simple password hashing (in production, use bcrypt or similar)
async function hashPassword(password: string): Promise<string> {
  // For now, using a simple approach. In production, use proper bcrypt
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

// Verify password
async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const passwordHash = await hashPassword(password)
  return passwordHash === hash
}

/**
 * Create a new user
 */
export async function createUser(userData: {
  name: string
  phone: string
  password: string
  role?: UserRole
}): Promise<User> {
  const now = new Date().toISOString()
  const password_hash = await hashPassword(userData.password)

  const user: UserInsert = {
    id: crypto.randomUUID(),
    name: userData.name,
    phone: userData.phone,
    password_hash,
    role: userData.role || 'employee', // Use provided role or default to employee
    created_at: now,
    updated_at: now,
    synced: false,
    deleted: false
  }

  // For now, we'll use a custom table name since 'users' doesn't exist in types yet
  // We'll add it to the types later
  const result = await upsertDocs('users' as any, [user as any])
  return result[0] as User
}

/**
 * Authenticate user with phone and password
 */
export async function authenticateUser(phone: string, password: string): Promise<User | null> {
  const users = await queryDocs('users' as any, {
    selector: {
      phone: phone,
      deleted: { $ne: true }
    } as any
  })

  if (users.length === 0) {
    return null
  }

  const user = users[0] as any as User
  const isValid = await verifyPassword(password, user.password_hash)

  if (!isValid) {
    return null
  }

  return user
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string): Promise<User | null> {
  const user = await getDoc('users' as any, userId)
  if (!user) return null
  
  const userData = user as any
  if (userData.deleted) return null
  
  return userData as User
}

/**
 * Get user by phone
 */
export async function getUserByPhone(phone: string): Promise<User | null> {
  const users = await queryDocs('users' as any, {
    selector: {
      phone: phone,
      deleted: { $ne: true }
    } as any
  })

  if (users.length === 0) {
    return null
  }

  return users[0] as any as User
}

/**
 * Update user password
 */
export async function updateUserPassword(userId: string, newPassword: string): Promise<void> {
  const user = await getUserById(userId)
  if (!user) {
    throw new Error('User not found')
  }

  const password_hash = await hashPassword(newPassword)
  const now = new Date().toISOString()

  await upsertDocs('users' as any, [{
    ...user,
    password_hash,
    updated_at: now,
    synced: false
  } as any])
}

/**
 * Delete a user (soft delete)
 * Only allows deleting employee users, not admins
 */
export async function deleteUser(userId: string): Promise<void> {
  const user = await getUserById(userId)
  if (!user) {
    throw new Error('User not found')
  }

  // Prevent deleting admin users
  if (user.role === 'admin') {
    throw new Error('Cannot delete admin users')
  }

  const now = new Date().toISOString()

  // Soft delete the user
  await upsertDocs('users' as any, [{
    ...user,
    deleted: true,
    updated_at: now,
    synced: false
  } as any])
}

