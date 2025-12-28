# Authentication System Refactoring - Analysis & Execution Plan

## Executive Summary

This document outlines the plan to refactor the authentication system to:
1. Use `pouchdb-authentication` plugin for admin authentication with CouchDB
2. Remove employee user logic - replace with local device-bound password
3. Remove warehouse entity - simplify data model to be admin-user bound

## Current Architecture Analysis

### Current System Structure

#### 1. Authentication System
- **Location**: `src/pouchdb/auth/users.ts`
- **Method**: Custom password hashing (SHA-256) stored in `users` table
- **Roles**: `admin` | `employee`
- **Storage**: 
  - Local PouchDB: `commandos-local`
  - Remote CouchDB: `commandos-shared` (metadata)
- **Flow**: 
  - Login checks CouchDB first, falls back to local PouchDB
  - Users stored with `phone`, `password_hash`, `role`

#### 2. Warehouse System
- **Tables**: `warehouses`, `stores`, `user_warehouses`, `user_stores`
- **Purpose**: Multi-warehouse support with user-warehouse relationships
- **Data Isolation**: Each warehouse has its own database (`commandos-{warehouseId}`)
- **Business Data**: Products, orders, sales linked to `warehouse_id` or `store_id`

#### 3. Employee System
- **Location**: `src/views/AdminSettingsView.vue` (lines 1144-1241)
- **Features**: 
  - Admin creates employees
  - Employees assigned to warehouses/stores
  - Employee login with phone/password
- **Tables**: `users` (with role='employee'), `user_warehouses`, `user_stores`

### Current Data Model

```
Users (admin/employee)
  ├── user_warehouses (many-to-many)
  │   └── Warehouses
  │       ├── Stores
  │       ├── Products (warehouse_id)
  │       ├── Orders (store_id, user_id)
  │       ├── Products_qty (store_id)
  │       └── Stock_movements (store_id)
  └── user_stores (many-to-many)
```

### Current Architecture Diagram

```mermaid
graph TB
    subgraph "Current System"
        subgraph "Users"
            ADMIN[Admin User]
            EMP1[Employee 1]
            EMP2[Employee 2]
        end
        
        subgraph "Relationships"
            UW[user_warehouses]
            US[user_stores]
        end
        
        subgraph "Warehouses"
            WH1[Warehouse 1]
            WH2[Warehouse 2]
        end
        
        subgraph "Stores"
            ST1[Store 1.1]
            ST2[Store 1.2]
            ST3[Store 2.1]
        end
        
        subgraph "Data"
            PROD[Products<br/>warehouse_id]
            ORD[Orders<br/>store_id, user_id]
            QTY[Products_qty<br/>store_id]
        end
        
        ADMIN --> UW
        EMP1 --> UW
        EMP2 --> UW
        UW --> WH1
        UW --> WH2
        
        ADMIN --> US
        EMP1 --> US
        EMP2 --> US
        US --> ST1
        US --> ST2
        US --> ST3
        
        WH1 --> ST1
        WH1 --> ST2
        WH2 --> ST3
        
        WH1 --> PROD
        WH2 --> PROD
        ST1 --> ORD
        ST2 --> ORD
        ST3 --> ORD
        ST1 --> QTY
        ST2 --> QTY
        ST3 --> QTY
    end
    
    style ADMIN fill:#FFD700
    style EMP1 fill:#87CEEB
    style EMP2 fill:#87CEEB
```

## Target Architecture

### Simplified System Structure

```
Admin User (CouchDB authenticated)
  ├── Local Device Password (browser/device bound)
  ├── Products (admin_id)
  ├── Orders (admin_id)
  ├── Products_qty (admin_id)
  └── Stock_movements (admin_id)
```

### Target Architecture Diagram

```mermaid
graph TB
    subgraph "New Simplified System"
        subgraph "Authentication"
            COUCH_AUTH[CouchDB Auth<br/>pouchdb-authentication]
            SESSION[Session Cookie<br/>Persists in Browser]
            LOCAL_PWD[Local Password<br/>Device-Specific]
        end
        
        subgraph "Admin"
            ADMIN[Single Admin User]
        end
        
        subgraph "Data - All Linked to Admin"
            PROD[Products<br/>admin_id]
            ORD[Orders<br/>admin_id]
            QTY[Products_qty<br/>admin_id]
            STOCK[Stock_movements<br/>admin_id]
            CAT[Categories<br/>admin_id]
            CUST[Customers<br/>admin_id]
        end
        
        subgraph "Storage"
            LOCAL_DB[(Local PouchDB)]
            REMOTE_DB[(CouchDB<br/>commandos-admin)]
        end
        
        ADMIN --> COUCH_AUTH
        COUCH_AUTH --> SESSION
        ADMIN --> LOCAL_PWD
        
        ADMIN --> PROD
        ADMIN --> ORD
        ADMIN --> QTY
        ADMIN --> STOCK
        ADMIN --> CAT
        ADMIN --> CUST
        
        PROD --> LOCAL_DB
        ORD --> LOCAL_DB
        QTY --> LOCAL_DB
        STOCK --> LOCAL_DB
        
        LOCAL_DB <-->|Sync with<br/>Session Cookie| REMOTE_DB
    end
    
    style ADMIN fill:#FFD700
    style SESSION fill:#90EE90
    style LOCAL_PWD fill:#FFA500
    style REMOTE_DB fill:#87CEEB
```

### Architecture Comparison

```mermaid
graph LR
    subgraph "BEFORE: Complex Multi-User Multi-Warehouse"
        B1[Admin/Employees]
        B2[Warehouses]
        B3[Stores]
        B4[user_warehouses]
        B5[user_stores]
        B6[Complex Relationships]
        
        B1 --> B4
        B1 --> B5
        B4 --> B2
        B5 --> B3
        B2 --> B3
        B3 --> B6
    end
    
    subgraph "AFTER: Simple Single Admin"
        A1[Single Admin]
        A2[CouchDB Auth]
        A3[Local Password]
        A4[Direct Data Link]
        
        A1 --> A2
        A1 --> A3
        A1 --> A4
    end
    
    B6 -.->|Simplified| A4
    
    style B6 fill:#FFB6C1
    style A4 fill:#90EE90
```

### Key Changes

1. **Single Admin User**: Only one admin user authenticated via CouchDB
2. **No Employees**: Removed employee system entirely
3. **No Warehouses**: All data directly linked to admin user
4. **Local Password**: Device-specific password for local app access (stored in localStorage/IndexedDB)

## Detailed Refactoring Plan

### Phase 1: Install and Setup pouchdb-authentication

#### 1.1 Install Dependencies
```bash
npm install pouchdb-authentication
```

#### 1.2 Update PouchDB Configuration
- **File**: `src/pouchdb/pouchdb.ts`
- **Changes**:
  - Import `pouchdb-authentication` plugin
  - Apply plugin to PouchDB instances
  - Configure CouchDB authentication endpoint

#### 1.3 Create New Auth Module
- **File**: `src/pouchdb/auth/couchdbAuth.ts` (new)
- **Purpose**: Wrapper around pouchdb-authentication
- **Functions**:
  - `loginAdmin(username, password)` - Authenticate admin with CouchDB
  - `logoutAdmin()` - Logout admin
  - `getCurrentSession()` - Get current session
  - `isAdminAuthenticated()` - Check if admin is logged in

### Phase 2: Remove Employee System

#### 2.1 Remove Employee Creation UI
- **File**: `src/views/AdminSettingsView.vue`
- **Changes**:
  - Remove employee creation form (lines ~1144-1241)
  - Remove employee list display
  - Remove employee management tabs/sections
  - Keep only admin settings (if any remain)

#### 2.2 Remove Employee Auth Logic
- **File**: `src/pouchdb/auth/users.ts`
- **Changes**:
  - Remove `createUser()` function (or keep only for admin creation)
  - Remove `authenticateUser()` function (replace with CouchDB auth)
  - Remove `UserRole` type or change to only 'admin'
  - Remove employee-related queries

#### 2.3 Remove Employee References
- **Files to Update**:
  - `src/views/AuthView.vue` - Remove employee signup/login
  - `src/composables/useAdminCheck.ts` - Simplify to check CouchDB session
  - `src/router/index.ts` - Remove employee-specific routes/guards
  - All files referencing `role === 'employee'`

#### 2.4 Database Cleanup
- **Tables to Remove/Deprecate**:
  - `user_warehouses` - No longer needed
  - `user_stores` - No longer needed
  - `users` table - Keep only for admin metadata (optional)
- **Migration**: Mark employee users as deleted or remove entirely

### Phase 3: Remove Warehouse System

#### 3.1 Remove Warehouse Selection
- **File**: `src/views/WarehouseSelectionView.vue`
- **Changes**:
  - Remove entire warehouse selection UI
  - Redirect directly to home/dashboard after login
  - Remove warehouse selection logic

#### 3.2 Update Data Model
- **Change all `warehouse_id` references to `admin_id`**:
  - `products` table: `warehouse_id` → `admin_id`
  - `products_categories`: `warehouse_id` → `admin_id`
  - `individuals`: `warehouse_id` → `admin_id`
  - `organizations`: `warehouse_id` → `admin_id`
  
- **Change all `store_id` references to `admin_id`**:
  - `orders` table: `store_id` → `admin_id` (keep `user_id` if needed for tracking)
  - `order_lines`: `store_id` → `admin_id`
  - `products_qty`: `store_id` → `admin_id`
  - `stock_movements`: `store_id` → `admin_id`
  - `deliveries`: `store_id` → `admin_id`

#### 3.3 Update Database Queries
- **Files to Update**:
  - `src/pouchdb/queries.ts` - Remove warehouse/store filtering
  - `src/composables/db/products/useGetProductsDb.ts` - Remove warehouse filtering
  - `src/composables/services/useProductService.ts` - Remove warehouse context
  - All composables using `current_warehouse` or `current_store`

#### 3.4 Remove Warehouse UI Components
- **Files to Remove/Update**:
  - `src/pages/Settings/WarehousePage.vue` - Remove or repurpose
  - `src/components/Settings/Warehouse/*` - Remove warehouse management
  - `src/views/AdminSettingsView.vue` - Remove warehouse management tabs

#### 3.5 Update Sync Logic
- **File**: `src/pouchdb/sync.ts`
- **Changes**:
  - Remove warehouse-specific database logic
  - Use single database per admin: `commandos-{adminId}` or `commandos-admin`
  - Remove `syncMetadataOnce()` calls
  - Simplify to single database sync

#### 3.6 Update Database Structure
- **File**: `src/pouchdb/pouchdb.ts`
- **Changes**:
  - Remove `createSharedMetadataDB()` function
  - Remove `ensureSharedMetadataDB()` function
  - Simplify `createRemoteDB()` to use admin ID
  - Remove warehouse selection logic

### Phase 4: Implement Local Device Password

#### 4.1 Device Identification
- **Options**:
  1. **Browser Fingerprint**: Use browser fingerprinting library
  2. **LocalStorage Key**: Simple device ID stored in localStorage
  3. **IndexedDB Key**: Device ID in IndexedDB
  4. **MAC Address**: Not accessible in browser (Node.js only)
  
- **Recommendation**: Use localStorage with a generated device ID

#### 4.2 Local Password Storage
- **File**: `src/pouchdb/auth/localAuth.ts` (new)
- **Purpose**: Manage local device-bound password
- **Functions**:
  - `setLocalPassword(password)` - Set password for current device
  - `verifyLocalPassword(password)` - Verify local password
  - `hasLocalPassword()` - Check if password is set
  - `getDeviceId()` - Get or generate device ID
  - `clearLocalAuth()` - Clear local password

#### 4.3 Local Password UI
- **File**: `src/views/LocalPasswordView.vue` (new)
- **Purpose**: 
  - Show after CouchDB login
  - Allow admin to set/change local password
  - Verify password on app unlock

#### 4.4 Integration
- **Flow**:
  1. Admin logs in with CouchDB (pouchdb-authentication)
  2. If no local password set → Show password setup screen
  3. If local password exists → Verify on app access
  4. Store password hash in localStorage/IndexedDB (device-bound)

### Phase 5: Update Data Access Patterns

#### 5.1 Remove Warehouse Context
- **File**: `src/composables/localStore/useSelf.ts`
- **Changes**:
  - Remove `current_warehouse`
  - Remove `current_store`
  - Keep only `current_user` (admin from CouchDB)

#### 5.2 Update All Data Queries
- **Pattern**: Replace `warehouse_id`/`store_id` filters with `admin_id`
- **Files**:
  - All product queries
  - All order queries
  - All stock queries
  - All customer queries

#### 5.3 Update Forms and Components
- **Remove warehouse/store selectors** from:
  - Product creation/editing
  - Order creation
  - Stock management
  - All forms that reference warehouse/store

### Phase 6: Database Migration Strategy

#### 6.1 Data Migration Script
- **File**: `scripts/migrate-to-single-admin.ts` (new)
- **Purpose**: Migrate existing data
- **Steps**:
  1. Identify admin user(s)
  2. For each warehouse:
     - Migrate products: `warehouse_id` → `admin_id`
     - Migrate orders: `store_id` → `admin_id`
     - Migrate stock: `store_id` → `admin_id`
     - Migrate customers: `warehouse_id` → `admin_id`
  3. Consolidate all data under admin user
  4. Remove warehouse/store tables

#### 6.2 Backup Strategy
- Create backup before migration
- Test migration on copy of production data
- Rollback plan if issues occur

### Phase 7: Testing & Validation

#### 7.1 Authentication Tests
- Test CouchDB admin login
- Test local password setup
- Test local password verification
- Test logout functionality

#### 7.2 Data Access Tests
- Verify all data is accessible after migration
- Verify no warehouse/store references remain
- Verify admin_id is set correctly on all records

#### 7.3 UI Tests
- Verify warehouse selection is removed
- Verify employee management is removed
- Verify all forms work without warehouse context

## Implementation Order

### Step 1: Setup (Low Risk)
1. Install pouchdb-authentication
2. Create new auth module
3. Test CouchDB authentication

### Step 2: Local Password (Low Risk)
1. Implement device ID generation
2. Implement local password storage
3. Create local password UI
4. Test local password flow

### Step 3: Remove Employees (Medium Risk)
1. Remove employee creation UI
2. Remove employee auth logic
3. Clean up employee references
4. Test admin-only access

### Step 4: Remove Warehouses (High Risk)
1. Update data model (warehouse_id → admin_id)
2. Update all queries
3. Remove warehouse UI
4. Update sync logic
5. Test data access

### Step 5: Migration (High Risk)
1. Create migration script
2. Test on copy of data
3. Run migration on production
4. Verify data integrity

### Step 6: Cleanup (Low Risk)
1. Remove unused code
2. Remove unused tables
3. Update documentation
4. Final testing

## Risk Assessment

### High Risk Areas
1. **Data Migration**: Risk of data loss during warehouse removal
2. **Breaking Changes**: Many components depend on warehouse context
3. **Sync Logic**: Complex sync system needs simplification

### Mitigation Strategies
1. **Backup First**: Always backup before migration
2. **Incremental Changes**: Make changes in phases
3. **Feature Flags**: Use feature flags to toggle new/old behavior
4. **Testing**: Comprehensive testing at each phase

## Files to Modify/Create

### New Files
- `src/pouchdb/auth/couchdbAuth.ts` - CouchDB authentication wrapper
- `src/pouchdb/auth/localAuth.ts` - Local device password management
- `src/views/LocalPasswordView.vue` - Local password setup UI
- `scripts/migrate-to-single-admin.ts` - Data migration script

### Files to Modify
- `package.json` - Add pouchdb-authentication
- `src/pouchdb/pouchdb.ts` - Add auth plugin, simplify DB structure
- `src/pouchdb/auth/users.ts` - Remove employee logic, simplify
- `src/views/AuthView.vue` - Use CouchDB auth, remove employee signup
- `src/views/WarehouseSelectionView.vue` - Remove or redirect
- `src/views/AdminSettingsView.vue` - Remove employee/warehouse management
- `src/composables/localStore/useSelf.ts` - Remove warehouse/store
- `src/pouchdb/sync.ts` - Simplify sync logic
- `src/pouchdb/queries.ts` - Remove warehouse filtering
- All product/order/stock composables - Remove warehouse context

### Files to Remove (Optional)
- `src/pages/Settings/WarehousePage.vue`
- `src/components/Settings/Warehouse/*`
- Employee-related components

## Estimated Effort

- **Phase 1 (Setup)**: 2-4 hours
- **Phase 2 (Local Password)**: 4-6 hours
- **Phase 3 (Remove Employees)**: 6-8 hours
- **Phase 4 (Remove Warehouses)**: 12-16 hours
- **Phase 5 (Data Migration)**: 8-12 hours
- **Phase 6 (Testing)**: 8-10 hours

**Total**: ~40-56 hours

## Dependencies

- `pouchdb-authentication` package
- CouchDB server with authentication enabled
- Browser localStorage/IndexedDB for device password

## Notes

1. **CouchDB Setup**: Ensure CouchDB has authentication enabled and admin user created
2. **Backward Compatibility**: Consider if any existing integrations depend on warehouse structure
3. **Multi-Device**: Local password is device-specific, admin needs to set it on each device
4. **Data Consolidation**: If multiple warehouses exist, data will be merged under single admin

