/**
 * Test function to debug PouchDB issues
 * Run this in browser console: 
 * import { testPouchDB } from '@/pouchdb/test-pouchdb'
 * testPouchDB()
 */

import { localDB } from './pouchdb'
import { printConnectionStatus } from './checkConnection'

export async function testPouchDB() {
  console.log('🧪 Testing PouchDB...')
  
  try {
    // Test 1: Check if PouchDB is accessible
    console.log('1. Testing PouchDB info...')
    const info = await localDB.info()
    console.log('✅ PouchDB info:', info)
    
    // Test 2: Try to create a simple document
    console.log('2. Testing document creation...')
    const testDoc = {
      _id: 'test-org:test-123',
      id: 'test-123',
      name: 'Test Organization',
      phone: '1234567890',
      org_id: null,
      user_id: null,
      activity: null,
      address: null,
      rc: null,
      nif: null,
      nis: null,
      art: null,
      updated_at: new Date().toISOString(),
      _synced: false,
      _deleted: false
    }
    
    console.log('Test document:', JSON.stringify(testDoc, null, 2))
    
    const result = await localDB.put(testDoc)
    console.log('✅ Document created:', result)
    
    // Test 3: Try to read it back
    console.log('3. Testing document read...')
    const readDoc = await localDB.get('test-org:test-123')
    console.log('✅ Document read:', readDoc)
    
    // Test 4: Try to delete it
    console.log('4. Testing document delete...')
    await localDB.remove(readDoc)
    console.log('✅ Document deleted')
    
    console.log('🎉 All PouchDB tests passed!')
    
    // Also check CouchDB connection
    console.log('\n' + '='.repeat(50))
    await printConnectionStatus()
    
    return { success: true }
  } catch (error: any) {
    console.error('❌ PouchDB test failed:', error)
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      error: error.error,
      reason: error.reason,
      status: error.status,
      stack: error.stack,
      fullError: error
    })
    return { success: false, error }
  }
}

