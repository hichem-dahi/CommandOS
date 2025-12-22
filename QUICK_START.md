# Quick Start Guide - CouchDB & PouchDB Setup

## 🚀 Quick Setup (5 minutes)

### Step 1: Install CouchDB

**Option A: Using Docker (Easiest)**
```bash
docker run -d \
  --name couchdb \
  -p 5984:5984 \
  -e COUCHDB_USER=admin \
  -e COUCHDB_PASSWORD=password \
  couchdb:latest
```

**Option B: Using Chocolatey (Windows)**
```powershell
choco install couchdb
```

**Option C: Download Installer**
- Visit: https://couchdb.apache.org/#download
- Download and install for your OS

### Step 2: Configure CouchDB

1. Open browser: http://localhost:5984/_utils
2. Create admin account:
   - Username: `admin`
   - Password: `password`
3. Enable CORS:
   - Go to Configuration → `httpd` → `enable_cors` → Set to `true`
   - Go to Configuration → `cors` → `origins` → Add `*`
   - Go to Configuration → `cors` → `credentials` → Set to `true`

### Step 3: Configure Your App

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` with your CouchDB credentials:
   ```env
   VITE_COUCHDB_URL=http://localhost:5984
   VITE_COUCHDB_USER=admin
   VITE_COUCHDB_PASS=password
   ```

### Step 4: Test the Setup

1. Start your app:
   ```bash
   npm run dev
   ```

2. Open browser console and check for:
   - ✅ No CouchDB connection errors
   - ✅ PouchDB initialized successfully

3. Create an organization in the app - it should save to PouchDB

### Step 5: Verify Sync

1. Open CouchDB Fauxton: http://localhost:5984/_utils
2. You should see a database named `commandos-{orgId}` appear
3. Click on it to see your data

## ✅ That's It!

Your app is now set up with:
- ✅ **PouchDB**: Local database (works offline)
- ✅ **CouchDB**: Remote database (for sync)
- ✅ **Automatic Sync**: Data syncs between local and remote automatically

## 🔧 Troubleshooting

### CouchDB not starting?
```bash
# Check if it's running
curl http://localhost:5984

# If using Docker
docker ps | grep couchdb
docker logs couchdb
```

### Connection errors?
1. Check CouchDB is running: http://localhost:5984
2. Verify credentials in `.env`
3. Check CORS is enabled in CouchDB

### Still having issues?
See the detailed guide: `COUCHDB_SETUP_GUIDE.md`

