# CouchDB and PouchDB Setup Guide

This guide will help you set up CouchDB (remote database) and configure PouchDB (local database) for your application.

## Table of Contents
1. [Installing CouchDB](#installing-couchdb)
2. [Configuring CouchDB](#configuring-couchdb)
3. [Setting Up Environment Variables](#setting-up-environment-variables)
4. [Creating Databases](#creating-databases)
5. [Testing the Connection](#testing-the-connection)
6. [How It Works](#how-it-works)

## Installing CouchDB

### Windows (Using Chocolatey)
```powershell
# Install Chocolatey if you don't have it
# Then install CouchDB
choco install couchdb
```

### Windows (Manual Installation)
1. Download CouchDB from: https://couchdb.apache.org/#download
2. Run the installer
3. Follow the installation wizard
4. CouchDB will be installed as a Windows service

### Using Docker (Recommended)
```bash
docker run -d \
  --name couchdb \
  -p 5984:5984 \
  -e COUCHDB_USER=admin \
  -e COUCHDB_PASSWORD=password \
  couchdb:latest
```

### macOS
```bash
brew install couchdb
```

### Linux (Ubuntu/Debian)
```bash
sudo apt-get update
sudo apt-get install -y couchdb
```

## Configuring CouchDB

### 1. Access CouchDB Fauxton (Web UI)

After installation, open your browser and go to:
```
http://localhost:5984/_utils
```

**Important**: Note the **underscore** before `utils` - it's `_utils`, not `utils`.

If you see `{"error":"not_found","reason":"Database does not exist."}`:
- Make sure you're using `http://localhost:5984/_utils` (with underscore)
- This error is normal if you haven't created any databases yet
- The Fauxton UI should still load - you can create databases from there

### 2. Create Admin User

1. Click "Create Admin Account"
2. Enter:
   - **Username**: `admin` (or your preferred username)
   - **Password**: `password` (use a strong password in production)
3. Click "Create"

### 3. Configure CORS (For Browser Access)

CouchDB needs CORS enabled to work with PouchDB from the browser.

#### Option A: Using Fauxton
1. Go to http://localhost:5984/_utils
2. Click "Configuration" in the left menu
3. Find `httpd` section
4. Set `enable_cors` to `true`
5. Add to `cors.origins`: `*` (or specific origins like `http://localhost:5173`)
6. Add to `cors.credentials`: `true`
7. Click "Save"

#### Option B: Using curl (Command Line)
```bash
curl -X PUT http://localhost:5984/_node/couchdb@localhost/_config/httpd/enable_cors -d '"true"'
curl -X PUT http://localhost:5984/_node/couchdb@localhost/_config/cors/origins -d '"*"'
curl -X PUT http://localhost:5984/_node/couchdb@localhost/_config/cors/credentials -d '"true"'
```

### 4. Verify Installation

Test the connection:
```bash
curl http://localhost:5984
```

You should see:
```json
{"couchdb":"Welcome","version":"3.x.x","git_sha":"...","uuid":"...","features":[...],"vendor":{"name":"The Apache Software Foundation"}}
```

## Setting Up Environment Variables

Create or update your `.env` file in the project root:

```env
# CouchDB Configuration
VITE_COUCHDB_URL=http://localhost:5984
VITE_COUCHDB_USER=admin
VITE_COUCHDB_PASS=password
```

**Important**: 
- Use your actual CouchDB username and password
- Never commit `.env` to version control
- Add `.env` to your `.gitignore`

## Creating Databases

CouchDB databases are created automatically when PouchDB tries to sync. However, you can create them manually:

### Using Fauxton
1. Go to http://localhost:5984/_utils
2. Click "Create Database"
3. Enter database name: `commandos-{orgId}`
   - Example: `commandos-123e4567-e89b-12d3-a456-426614174000`
4. Click "Create"

### Using curl
```bash
curl -X PUT http://admin:password@localhost:5984/commandos-{orgId}
```

### Automatic Creation
PouchDB will automatically create the database when you first sync. The database name format is:
```
commandos-{organizationId}
```

## Testing the Connection

### 1. Test from Browser Console

Open your browser's developer console and run:

```javascript
// Test PouchDB local database
import { localDB } from '@/pouchdb/pouchdb'
const info = await localDB.info()
console.log('Local PouchDB:', info)

// Test remote CouchDB connection
import { createRemoteDB } from '@/pouchdb/pouchdb'
const remoteDB = createRemoteDB('test-org-id')
const remoteInfo = await remoteDB.info()
console.log('Remote CouchDB:', remoteInfo)
```

### 2. Test Sync

```javascript
import { syncOnce } from '@/pouchdb/sync'
try {
  const result = await syncOnce()
  console.log('Sync successful:', result)
} catch (error) {
  console.error('Sync failed:', error)
}
```

## How It Works

### Architecture

```
┌─────────────────┐         ┌─────────────────┐
│   PouchDB       │ ◄─────► │   CouchDB       │
│  (Local/Browser)│  Sync   │  (Remote/Server) │
└─────────────────┘         └─────────────────┘
```

### Data Flow

1. **Local Operations**: All CRUD operations happen on PouchDB first (instant, offline)
2. **Automatic Sync**: PouchDB automatically syncs with CouchDB when:
   - Connection is available
   - `startSync()` is called
   - Data changes occur
3. **Conflict Resolution**: PouchDB handles conflicts automatically using document revisions

### Document Structure

Documents in CouchDB are stored with this structure:
```json
{
  "_id": "organizations:123e4567-e89b-12d3-a456-426614174000",
  "_rev": "1-abc123...",
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "name": "My Organization",
  "phone": "1234567890",
  "org_id": null,
  "user_id": "user-id",
  "updated_at": "2024-01-01T00:00:00.000Z",
  "_synced": false,
  "_deleted": false
}
```

### Database Naming

- **Local PouchDB**: `commandos-local` (single database for all data)
- **Remote CouchDB**: `commandos-{orgId}` (one database per organization)

## Troubleshooting

### Error: "Failed to fetch"
- **Cause**: CORS not enabled or wrong URL
- **Fix**: Enable CORS in CouchDB configuration

### Error: "Unauthorized"
- **Cause**: Wrong username/password
- **Fix**: Check your `.env` file credentials

### Error: "Database not found" or "Database does not exist"
- **Cause**: Database doesn't exist yet
- **Fix**: 
  - **For Fauxton UI**: This is normal if accessing `/_utils` before creating databases. The UI should still load.
  - **For Sync**: Databases are created automatically when PouchDB syncs for the first time. No manual creation needed.
  - **Manual creation** (optional): Use Fauxton UI or curl command (see Creating Databases section)

### Sync Not Working
1. Check CouchDB is running: `curl http://localhost:5984`
2. Verify credentials in `.env`
3. Check browser console for errors
4. Ensure CORS is enabled

### PouchDB Errors
- Clear browser storage if needed:
  ```javascript
  // In browser console
  indexedDB.deleteDatabase('_pouch_commandos-local')
  ```

## Security Best Practices

1. **Production Setup**:
   - Use HTTPS for CouchDB
   - Use strong passwords
   - Restrict CORS origins (don't use `*`)
   - Enable authentication
   - Use reverse proxy (nginx) for additional security

2. **Environment Variables**:
   - Never commit `.env` to git
   - Use different credentials for dev/prod
   - Rotate passwords regularly

## Next Steps

1. ✅ Install CouchDB
2. ✅ Configure CORS
3. ✅ Set environment variables
4. ✅ Test connection
5. ✅ Start using the app - databases will be created automatically

## Additional Resources

- [CouchDB Documentation](https://docs.couchdb.org/)
- [PouchDB Documentation](https://pouchdb.com/)
- [PouchDB Sync Guide](https://pouchdb.com/guides/replication.html)

