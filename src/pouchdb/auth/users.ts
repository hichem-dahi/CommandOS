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
 * 
 * This function handles authentication on new devices by:
 * 1. First trying local PouchDB (fast, works offline)
 * 2. If not found, syncing metadata from CouchDB (for new devices)
 * 3. Retrying local PouchDB after sync
 * 4. If still not found and CouchDB is available, querying CouchDB directly as fallback
 */
export async function authenticateUser(phone: string, password: string): Promise<User | null> {
  // Step 1: Try local PouchDB first (fast, works offline)
  let users = await queryDocs('users' as any, {
    selector: {
      phone: phone,
      deleted: { $ne: true }
    } as any
  })

  // Step 2: If not found locally, sync metadata from CouchDB (for new devices)
  if (users.length === 0) {
    const couchdbUrl = import.meta.env.VITE_COUCHDB_URL
    if (couchdbUrl) {
      try {
        // Import syncMetadataOnce to sync metadata before retrying
        const { syncMetadataOnce } = await import('../syncMetadata')
        console.log('User not found locally, syncing metadata from CouchDB...')
        await syncMetadataOnce()
        
        // Step 3: Retry local PouchDB after sync
        users = await queryDocs('users' as any, {
          selector: {
            phone: phone,
            deleted: { $ne: true }
          } as any
        })
      } catch (error) {
        console.warn('Failed to sync metadata during authentication:', error)
        // Continue to fallback: try querying CouchDB directly
      }
    }
  }

  // Step 4: If still not found and CouchDB is available, try querying CouchDB directly
  if (users.length === 0) {
    const couchdbUrl = import.meta.env.VITE_COUCHDB_URL
    if (couchdbUrl) {
      try {
        const { createSharedMetadataDB, ensureSharedMetadataDB } = await import('../pouchdb')
        const sharedDB = await ensureSharedMetadataDB(true) // Silent mode
        
        if (sharedDB) {
          console.log('Querying CouchDB directly for user authentication...')
          // Query CouchDB directly using allDocs with a filter
          // We need to get all user documents and filter by phone
          const { getDocId } = await import('../pouchdb')
          const startKey = getDocId('users', '')
          const endKey = getDocId('users', '\uffff')
          
          const result = await sharedDB.allDocs({
            startkey: startKey,
            endkey: endKey,
            include_docs: true
          })
          
          // Filter by phone and not deleted
          const userDocs = result.rows
            .map(row => row.doc)
            .filter(doc => {
              if (!doc) return false
              const docData = doc as any
              return !docData._deleted && 
                     !docData.deleted && 
                     docData.phone === phone
            })
          
          if (userDocs.length > 0) {
            // Convert CouchDB doc to user format
            const { docToRow } = await import('../pouchdb')
            const userDoc = userDocs[0] as any
            const user = docToRow(userDoc) as any as User
            
            // Verify password
            const isValid = await verifyPassword(password, user.password_hash)
            if (isValid) {
              // Save user to local PouchDB for future logins
              const { upsertDocs } = await import('../queries')
              await upsertDocs('users' as any, [user as any])
              return user
            }
          }
        }
      } catch (error) {
        console.warn('Failed to query CouchDB directly during authentication:', error)
        // Authentication fails if all methods fail
      }
    }
    
    // User not found after all attempts
    return null
  }

  // User found in local PouchDB, verify password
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

