/**
 * Quick test script to verify CouchDB connection
 * Run with: npm run test:couchdb
 * 
 * Make sure to set environment variables first:
 * - VITE_COUCHDB_URL
 * - VITE_COUCHDB_USER
 * - VITE_COUCHDB_PASS
 */

import PouchDB from 'pouchdb'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Try to load .env file
let envVars = {}
try {
  const envFile = readFileSync(join(__dirname, '..', '.env'), 'utf-8')
  envFile.split('\n').forEach(line => {
    const match = line.match(/^([^=]+)=(.*)$/)
    if (match) {
      const key = match[1].trim()
      const value = match[2].trim().replace(/^["']|["']$/g, '')
      envVars[key] = value
    }
  })
} catch (e) {
  console.log('No .env file found, using defaults or environment variables')
}

const couchdbUrl = envVars.VITE_COUCHDB_URL || process.env.VITE_COUCHDB_URL || 'http://localhost:5984'
const couchdbUser = envVars.VITE_COUCHDB_USER || process.env.VITE_COUCHDB_USER || 'admin'
const couchdbPass = envVars.VITE_COUCHDB_PASS || process.env.VITE_COUCHDB_PASS || 'password'

const testDbName = 'commandos-test-connection'

async function testConnection() {
  console.log('🧪 Testing CouchDB connection...\n')
  console.log(`📍 URL: ${couchdbUrl}`)
  console.log(`👤 User: ${couchdbUser}\n`)

  try {
    // Test 1: Basic connection
    console.log('1️⃣  Testing basic connection...')
    const response = await fetch(couchdbUrl)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }
    const data = await response.json()
    console.log('   ✅ CouchDB is running')
    console.log(`   📦 Version: ${data.version || 'Unknown'}`)

    // Test 2: Create test database
    console.log('\n2️⃣  Testing database creation...')
    const testDB = new PouchDB(`${couchdbUrl}/${testDbName}`, {
      auth: {
        username: couchdbUser,
        password: couchdbPass
      }
    })

    const dbInfo = await testDB.info()
    console.log('   ✅ Database connection successful')
    console.log(`   📊 Database: ${dbInfo.db_name}`)
    console.log(`   📄 Documents: ${dbInfo.doc_count}`)

    // Test 3: Write a test document
    console.log('\n3️⃣  Testing document write...')
    const testDoc = {
      _id: 'test-doc-' + Date.now(),
      message: 'Hello from PouchDB!',
      timestamp: new Date().toISOString(),
      test: true
    }
    const putResult = await testDB.put(testDoc)
    console.log('   ✅ Document written successfully')
    console.log(`   🆔 Document ID: ${putResult.id}`)

    // Test 4: Read the document
    console.log('\n4️⃣  Testing document read...')
    const readDoc = await testDB.get(putResult.id)
    console.log('   ✅ Document read successfully')
    console.log(`   📝 Message: ${readDoc.message}`)

    // Test 5: Cleanup
    console.log('\n5️⃣  Cleaning up test database...')
    await testDB.destroy()
    console.log('   ✅ Test database deleted')

    console.log('\n🎉 All tests passed! CouchDB is configured correctly.')
    console.log('\n✨ You can now use CouchDB with your application.')
    console.log('\n💡 Tip: Databases will be created automatically when you sync data.')
    process.exit(0)
  } catch (error) {
    console.error('\n❌ Connection test failed!')
    console.error(`\n🔴 Error: ${error.message || error}`)
    
    if (error.status === 401 || error.name === 'unauthorized') {
      console.error('\n💡 Fix: Check your username and password in .env')
      console.error('   Make sure VITE_COUCHDB_USER and VITE_COUCHDB_PASS are correct')
    } else if (error.message.includes('fetch') || error.message.includes('ECONNREFUSED')) {
      console.error('\n💡 Fix: Make sure CouchDB is running')
      console.error(`   Try: curl ${couchdbUrl}`)
      console.error('   Or check: http://localhost:5984/_utils')
    } else if (error.message.includes('CORS') || error.name === 'forbidden') {
      console.error('\n💡 Fix: Enable CORS in CouchDB')
      console.error('   1. Go to http://localhost:5984/_utils')
      console.error('   2. Configuration → httpd → enable_cors → true')
      console.error('   3. Configuration → cors → origins → *')
    } else if (error.status === 404) {
      console.error('\n💡 Fix: Database not found (this is normal for first run)')
      console.error('   Databases are created automatically on first sync')
    }
    
    console.error('\n📖 See COUCHDB_SETUP_GUIDE.md for detailed setup instructions.')
    process.exit(1)
  }
}

testConnection()

