# Quick Fix: CouchDB Connection Issues

## ✅ Your CouchDB is Running!

CouchDB is accessible at `http://localhost:5984`, but the browser can't connect. This is almost always a **CORS** issue.

## 🔧 Quick Fix: Enable CORS

### Option 1: Using Fauxton (Web UI) - Easiest

1. **Open Fauxton**: http://localhost:5984/_utils
2. **Login** with your admin credentials (username: `admin`, password: `password`)
3. **Go to Configuration** (left sidebar)
4. **Find `httpd` section** and set:
   - `enable_cors` → `true`
5. **Find `cors` section** and set:
   - `origins` → `*` (or specific: `http://localhost:5173`)
   - `credentials` → `true`
6. **Click "Save"** (top right)

### Option 2: Using curl (Command Line)

Open PowerShell and run:

```powershell
# Enable CORS
curl -X PUT http://admin:password@localhost:5984/_node/couchdb@localhost/_config/httpd/enable_cors -d '"true"'

# Set CORS origins (allow all)
curl -X PUT http://admin:password@localhost:5984/_node/couchdb@localhost/_config/cors/origins -d '"*"'

# Enable credentials
curl -X PUT http://admin:password@localhost:5984/_node/couchdb@localhost/_config/cors/credentials -d '"true"'
```

**Note**: Replace `admin:password` with your actual CouchDB credentials if different.

## 🔄 After Enabling CORS

1. **Restart your dev server** (if running):
   ```powershell
   # Stop the server (Ctrl+C) and restart
   npm run dev
   ```

2. **Refresh your browser** (hard refresh: Ctrl+Shift+R)

3. **Check the connection** in browser console:
   ```javascript
   import { printConnectionStatus } from '@/pouchdb/checkConnection'
   await printConnectionStatus()
   ```

## ✅ Verify It's Working

After enabling CORS, you should see:
- ✅ No "Failed to fetch" errors
- ✅ Sync button shows green (synced)
- ✅ Data appears in CouchDB Fauxton

## 🧪 Test Connection Script

Run this PowerShell script to check everything:

```powershell
.\scripts\check-couchdb-connection.ps1
```

## 📋 Your Current Configuration

From your `.env` file:
- **URL**: `http://localhost:5984` ✅
- **User**: `admin`
- **Pass**: `password`

Make sure these match your actual CouchDB setup!

## 🆘 Still Not Working?

1. **Check CouchDB is running**:
   ```powershell
   curl http://localhost:5984
   ```

2. **Verify credentials**:
   - Open http://localhost:5984/_utils
   - Try logging in with your credentials

3. **Check browser console** for specific error messages

4. **Verify CORS is enabled**:
   ```powershell
   curl http://localhost:5984/_node/couchdb@localhost/_config/httpd/enable_cors
   ```
   Should return `"true"`

