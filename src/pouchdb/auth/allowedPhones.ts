/**
 * Allowed phone numbers management
 * Tracks phone numbers that are allowed to register (added by admins)
 */

import { queryDocs, upsertDocs, getDoc } from '../queries'

export interface AllowedPhoneNumber {
  id: string
  phone: string
  added_by_admin_id?: string
  created_at: string
  updated_at: string
  _synced: boolean
  _deleted: boolean
}

/**
 * Check if a phone number is allowed to register
 */
export async function isPhoneAllowed(phone: string): Promise<boolean> {
  const results = await queryDocs('allowed_phone_numbers', {
    selector: {
      phone: phone.trim(),
      _deleted: { $ne: true }
    }
  })
  
  return results.length > 0
}

/**
 * Add a phone number to the allowed list
 */
export async function addAllowedPhone(phone: string, addedByAdminId?: string): Promise<AllowedPhoneNumber> {
  const now = new Date().toISOString()
  
  // Check if already exists
  const existing = await queryDocs('allowed_phone_numbers', {
    selector: {
      phone: phone.trim(),
      _deleted: { $ne: true }
    }
  })
  
  if (existing.length > 0) {
    // Already exists, return it
    return existing[0] as AllowedPhoneNumber
  }
  
  // Create new allowed phone number
  const allowedPhone: AllowedPhoneNumber = {
    id: crypto.randomUUID(),
    phone: phone.trim(),
    added_by_admin_id: addedByAdminId,
    created_at: now,
    updated_at: now,
    _synced: false,
    _deleted: false
  }
  
  const result = await upsertDocs('allowed_phone_numbers', [allowedPhone])
  return result[0] as AllowedPhoneNumber
}

/**
 * Remove a phone number from the allowed list (soft delete)
 */
export async function removeAllowedPhone(phone: string): Promise<void> {
  const existing = await queryDocs('allowed_phone_numbers', {
    selector: {
      phone: phone.trim(),
      _deleted: { $ne: true }
    }
  })
  
  if (existing.length > 0) {
    const allowedPhone = existing[0]
    await upsertDocs('allowed_phone_numbers', [{
      ...allowedPhone,
      _deleted: true,
      _synced: false,
      updated_at: new Date().toISOString()
    }])
  }
}

/**
 * Get all allowed phone numbers
 */
export async function getAllowedPhones(): Promise<AllowedPhoneNumber[]> {
  return await queryDocs('allowed_phone_numbers', {
    selector: {
      _deleted: { $ne: true }
    }
  }) as AllowedPhoneNumber[]
}

