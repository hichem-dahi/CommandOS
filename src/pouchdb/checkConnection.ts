/**
 * Helper function to check CouchDB connection
 * Can be called from browser console to diagnose connection issues
 */

export async function checkCouchDBConnection(): Promise<{
  configured: boolean
  accessible: boolean
  authenticated: boolean
  error?: string
  details?: any
}> {
  const couchdbUrl = import.meta.env.VITE_COUCHDB_URL
  const couchdbUser = import.meta.env.VITE_COUCHDB_USER
  const couchdbPass = import.meta.env.VITE_COUCHDB_PASS

  const result = {
    configured: false,
    accessible: false,
    authenticated: false,
    error: undefined as string | undefined,
    details: undefined as any
  }

  // Check if configured
  if (!couchdbUrl) {
    result.error = 'VITE_COUCHDB_URL is not set in .env file'
    return result
  }

  result.configured = true

  // Try to connect to CouchDB
  try {
    const response = await fetch(couchdbUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    })

    if (!response.ok) {
      result.error = `CouchDB returned status ${response.status}: ${response.statusText}`
      return result
    }

    const data = await response.json()
    result.accessible = true
    result.details = data

    // Try to authenticate if credentials are provided
    if (couchdbUser && couchdbPass) {
      try {
        const authResponse = await fetch(`${couchdbUrl}/_session`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            name: couchdbUser,
            password: couchdbPass
          })
        })

        if (authResponse.ok) {
          result.authenticated = true
        } else {
          result.error = `Authentication failed: ${authResponse.status} ${authResponse.statusText}`
        }
      } catch (authError: any) {
        result.error = `Authentication error: ${authError.message}`
      }
    } else {
      result.error = 'VITE_COUCHDB_USER or VITE_COUCHDB_PASS not set'
    }
  } catch (error: any) {
    result.error = `Cannot connect to CouchDB: ${error.message}`
    result.details = {
      url: couchdbUrl,
      message: error.message,
      name: error.name
    }
  }

  return result
}

/**
 * Print connection status to console
 */
export async function printConnectionStatus() {
  console.log('🔍 Checking CouchDB connection...\n')
  const status = await checkCouchDBConnection()

  console.log('📊 Connection Status:')
  console.log(`   Configured: ${status.configured ? '✅' : '❌'}`)
  console.log(`   Accessible: ${status.accessible ? '✅' : '❌'}`)
  console.log(`   Authenticated: ${status.authenticated ? '✅' : '❌'}`)

  if (status.error) {
    console.error(`\n❌ Error: ${status.error}`)
  }

  if (status.details) {
    console.log('\n📋 Details:', status.details)
  }

  if (!status.configured) {
    console.log('\n💡 Solution: Create a .env file with:')
    console.log('   VITE_COUCHDB_URL=http://localhost:5984')
    console.log('   VITE_COUCHDB_USER=admin')
    console.log('   VITE_COUCHDB_PASS=password')
  } else if (!status.accessible) {
    console.log('\n💡 Solutions:')
    console.log('   1. Make sure CouchDB is running')
    console.log('   2. Check if the URL is correct:', import.meta.env.VITE_COUCHDB_URL)
    console.log('   3. Check CORS settings in CouchDB')
  } else if (!status.authenticated) {
    console.log('\n💡 Solutions:')
    console.log('   1. Check VITE_COUCHDB_USER and VITE_COUCHDB_PASS in .env')
    console.log('   2. Verify credentials in CouchDB Fauxton: http://localhost:5984/_utils')
  } else {
    console.log('\n✅ CouchDB is properly configured and accessible!')
  }

  return status
}

