# Troubleshooting CouchDB & PouchDB

## Common Issues and Solutions

### 1. "Database does not exist" Error

**When accessing `http://localhost:5984/_utils`:**
- ✅ **This is normal!** The Fauxton UI should still load even with this message
- Make sure you're using `http://localhost:5984/_utils` (with underscore `_`)
- The error appears because no databases exist yet - they'll be created automatically

**When syncing:**
- Databases are created automatically when PouchDB syncs for the first time
- No manual creation needed
- If sync fails, check:
  - CouchDB is running: `curl http://localhost:5984`
  - Credentials are correct in `.env`
  - CORS is enabled

### 2. Cannot Access Fauxton UI

**Symptom**: Can't open `http://localhost:5984/_utils`

**Solutions**:
1. Check CouchDB is running:
   ```bash
   curl http://localhost:5984
   ```
   Should return: `{"couchdb":"Welcome",...}`

2. Check if CouchDB service is running:
   - Windows: Check Services app for "Apache CouchDB"
   - Linux: `sudo systemctl status couchdb`
   - Docker: `docker ps | grep couchdb`

3. Try restarting CouchDB:
   - Windows: Restart the service
   - Linux: `sudo systemctl restart couchdb`
   - Docker: `docker restart couchdb`

### 3. CORS Errors

**Symptom**: `Failed to fetch` or CORS errors in browser console

**Solution**:
1. Open Fauxton: `http://localhost:5984/_utils`
2. Go to **Configuration** → `httpd` section
3. Set `enable_cors` to `true`
4. Go to `cors` section:
   - Set `origins` to `*` (or specific origins like `http://localhost:5173`)
   - Set `credentials` to `true`
5. Click **Save**

### 4. Authentication Errors

**Symptom**: `401 Unauthorized` or `unauthorized` errors

**Solutions**:
1. Check `.env` file has correct credentials:
   ```env
   VITE_COUCHDB_USER=admin
   VITE_COUCHDB_PASS=your_password
   ```

2. Verify credentials work:
   ```bash
   curl http://admin:password@localhost:5984
   ```

3. Reset admin password (if needed):
   - Access Fauxton: `http://localhost:5984/_utils`
   - Go to **Configuration** → `admins` section
   - Or use curl to set password:
     ```bash
     curl -X PUT http://localhost:5984/_node/couchdb@localhost/_config/admins/admin -d '"newpassword"'
     ```

### 5. Sync Not Working

**Symptom**: Data doesn't sync between local and remote

**Checklist**:
1. ✅ CouchDB is running
2. ✅ `.env` file is configured correctly
3. ✅ CORS is enabled
4. ✅ Credentials are correct
5. ✅ Organization is selected in the app
6. ✅ Check browser console for errors

**Debug steps**:
```javascript
// In browser console
import { getSyncStatus } from '@/pouchdb/sync'
console.log(getSyncStatus())

// Test connection
import { createRemoteDB } from '@/pouchdb/pouchdb'
const db = createRemoteDB('test-org-id')
const info = await db.info()
console.log('Remote DB info:', info)
```

### 6. "not_found" Error in App

**Symptom**: App shows database not found errors

**Solution**:
- This is handled automatically - databases are created on first sync
- If error persists:
  1. Check CouchDB is accessible
  2. Verify credentials
  3. Check browser console for detailed error

### 7. PouchDB Local Storage Issues

**Symptom**: Local data not persisting or corrupted

**Solution**:
Clear browser storage:
```javascript
// In browser console
indexedDB.deleteDatabase('_pouch_commandos-local')
localStorage.clear()
// Then refresh the page
```

### 8. Port Already in Use

**Symptom**: CouchDB won't start, port 5984 in use

**Solutions**:
1. Find what's using the port:
   ```bash
   # Windows
   netstat -ano | findstr :5984
   
   # Linux/Mac
   lsof -i :5984
   ```

2. Change CouchDB port (in CouchDB config) or stop the conflicting service

### 9. Docker Container Issues

**Symptom**: CouchDB Docker container not working

**Solutions**:
```bash
# Check container status
docker ps -a | grep couchdb

# View logs
docker logs couchdb

# Restart container
docker restart couchdb

# Remove and recreate
docker rm -f couchdb
docker run -d --name couchdb -p 5984:5984 \
  -e COUCHDB_USER=admin \
  -e COUCHDB_PASSWORD=password \
  couchdb:latest
```

### 10. Environment Variables Not Loading

**Symptom**: App can't read CouchDB config from `.env`

**Solutions**:
1. Make sure `.env` is in project root (same level as `package.json`)
2. Restart dev server after changing `.env`
3. Check variable names start with `VITE_`:
   ```env
   VITE_COUCHDB_URL=...
   VITE_COUCHDB_USER=...
   VITE_COUCHDB_PASS=...
   ```
4. Verify in browser console:
   ```javascript
   console.log(import.meta.env.VITE_COUCHDB_URL)
   ```

## Getting Help

If you're still having issues:

1. **Check logs**:
   - Browser console (F12)
   - CouchDB logs (varies by installation method)
   - Docker logs: `docker logs couchdb`

2. **Test connection**:
   ```bash
   npm run test:couchdb
   ```

3. **Verify setup**:
   - See `QUICK_START.md` for setup steps
   - See `COUCHDB_SETUP_GUIDE.md` for detailed guide

4. **Common mistakes**:
   - Wrong URL (missing `_` in `_utils`)
   - Wrong credentials
   - CORS not enabled
   - `.env` file not in correct location
   - Dev server not restarted after `.env` changes

