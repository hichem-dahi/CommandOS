import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertOrganizationDB(organization: TablesInsert<'organizations'>) {
  try {
    const now = new Date().toISOString()
    
    // Ensure we have required fields and convert undefined to null for optional fields
    // For top-level organizations, org_id should be null
    const orgWithDefaults: TablesInsert<'organizations'> = {
      ...organization,
      id: organization.id || crypto.randomUUID(),
      name: organization.name || '', // Required field
      phone: organization.phone || '', // Required field
      org_id: organization.org_id ?? null, // Top-level orgs have null org_id
      user_id: organization.user_id ?? null, // Convert undefined to null
      activity: organization.activity ?? null,
      address: organization.address ?? null,
      rc: organization.rc ?? null,
      nif: organization.nif ?? null,
      nis: organization.nis ?? null,
      art: organization.art ?? null,
      updated_at: organization.updated_at || now,
      _synced: organization._synced ?? false,
      _deleted: organization._deleted ?? false
    }

    // Validate required fields
    if (!orgWithDefaults.name || !orgWithDefaults.phone) {
      throw new Error('Organization name and phone are required')
    }

    // Log the data being sent
    console.log('📝 Upserting organization with data:', JSON.stringify(orgWithDefaults, null, 2))
    
    let result
    try {
      result = await upsertDocs('organizations', [orgWithDefaults])
      console.log('✅ Upsert successful, result:', result)
    } catch (upsertError: any) {
      // Create a detailed error message string
      const errorDetails = `Type: ${upsertError?.error || upsertError?.name || 'N/A'} | Reason: ${upsertError?.reason || upsertError?.message || 'N/A'} | Status: ${upsertError?.status || 'N/A'}`
      
      console.error('='.repeat(100))
      console.error('❌❌❌ POUCHDB ERROR IN upsertDocs ❌❌❌')
      console.error('Error Details:', errorDetails)
      console.error('Error object:', upsertError)
      console.error('Error.name:', upsertError?.name)
      console.error('Error.message:', upsertError?.message)
      console.error('Error.error:', upsertError?.error)
      console.error('Error.reason:', upsertError?.reason)
      console.error('Error.status:', upsertError?.status)
      console.error('='.repeat(100))
      
      // Enhance the error message
      if (upsertError instanceof Error) {
        upsertError.message = `${upsertError.message} | ${errorDetails}`
      }
      
      throw upsertError
    }

    // Return the first result (since we only upsert one)
    return result.length > 0 ? result[0] : null
  } catch (error: any) {
    // Extract all possible error properties
    const errorInfo: any = {}
    try {
      // Try to get all properties
      Object.getOwnPropertyNames(error).forEach(key => {
        try {
          errorInfo[key] = error[key]
        } catch (e) {
          errorInfo[key] = '[Could not access]'
        }
      })
    } catch (e) {
      // If that fails, try basic properties
      errorInfo.name = error?.name
      errorInfo.message = error?.message
      errorInfo.stack = error?.stack
    }
    
    // Log in multiple ways to ensure visibility
    console.group('❌ POUCHDB ERROR - Organization Upsert Failed')
    console.error('Error object:', error)
    console.error('Error name:', error?.name || 'N/A')
    console.error('Error message:', error?.message || 'N/A')
    console.error('Error type (error.error):', error?.error || 'N/A')
    console.error('Error reason:', error?.reason || 'N/A')
    console.error('Error status:', error?.status || 'N/A')
    console.error('Full error info:', errorInfo)
    
    // Try to stringify
    try {
      const errorStr = JSON.stringify(errorInfo, null, 2)
      console.error('Error as JSON:', errorStr)
      // Also log as a single string for easy copying
      const errorSummary = `ERROR SUMMARY: Name="${error?.name || 'N/A'}" | Message="${error?.message || 'N/A'}" | Type="${error?.error || 'N/A'}" | Reason="${error?.reason || 'N/A'}" | Status="${error?.status || 'N/A'}"`
      console.error(errorSummary)
      console.error('='.repeat(100))
    } catch (e) {
      console.error('Could not stringify error:', e)
    }
    
    // Log the data that was being sent
    try {
      console.error('Organization data that failed:', JSON.stringify(organization, null, 2))
    } catch (e) {
      console.error('Could not stringify organization data')
    }
    console.groupEnd()
    
    // Enhance the error message to include all details
    const enhancedMessage = `${error?.message || 'Unknown error'} | Type: ${error?.error || error?.name || 'N/A'} | Reason: ${error?.reason || 'N/A'} | Status: ${error?.status || 'N/A'}`
    if (error instanceof Error) {
      error.message = enhancedMessage
    }
    
    throw error
  }
}

