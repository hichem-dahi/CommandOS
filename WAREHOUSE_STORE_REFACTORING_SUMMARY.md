# Warehouse-Store Refactoring Summary

## Overview
This document explains the refactoring from organization-based to warehouse-store-based architecture.

## Data Model Architecture

### Hierarchy
```
Warehouse (Top-level entity)
  ├── Stores (Multiple stores per warehouse)
  │   ├── Orders (Sales linked to store + user)
  │   ├── Order Lines (Linked to store)
  │   ├── Products Quantity (Store-specific inventory)
  │   ├── Stock Movements (Store-level tracking)
  │   └── Deliveries (Store-specific)
  ├── Products (Shared across all stores in warehouse)
  ├── Products Categories (Shared across warehouse)
  ├── Individuals (Customers - warehouse-level)
  └── Organizations (B2B Clients - warehouse-level)
```

### Key Relationships

1. **Warehouse** → Contains company information (name, address, phone, RC, NIF, NIS, ART, activity)
2. **Store** → Belongs to warehouse, represents physical location
3. **Orders** → Linked to:
   - `store_id` (where the sale happened)
   - `user_id` (who made the sale)
4. **Order Lines** → Linked to `store_id` (inherited from order)
5. **Products** → Linked to `warehouse_id` (shared catalog)
6. **Products Quantity** → Linked to `store_id` (store-specific inventory)
7. **Stock Movements** → Linked to `store_id` (store-level tracking)
8. **Deliveries** → Linked to `store_id` (store-specific)
9. **Individuals** → Linked to `warehouse_id` (customers can shop at any store)
10. **Organizations (Clients)** → Linked to `warehouse_id` via `org_id` field (B2B clients)

## Current Flow Logic

### 1. User Authentication & Selection
- User logs in → `current_user` is set in Profile
- User selects/creates Warehouse → `current_warehouse` is set
- User selects/creates Store → `current_store` is set
- Profile stores: `current_user`, `current_warehouse`, `current_store`

### 2. Product Management Flow
```
1. User creates/edits product
   → Product is linked to `warehouse_id` (shared across all stores)
   → Product categories are also warehouse-level

2. Product quantities are store-specific
   → Each store has its own `products_qty` entry per product
   → Inventory is tracked per store, not per warehouse
```

### 3. Order Creation Flow
```
1. User creates order
   → Order gets `store_id` from `current_store`
   → Order gets `user_id` from `current_user`
   → Order can have `individual_id` (B2C) or `client_id` (B2B)

2. User adds order lines
   → Each order line gets `store_id` from `current_store`
   → Order line references product (warehouse-level)

3. User confirms order
   → Stock movements are created with `store_id`
   → Product quantities are updated for that specific store
   → Order status changes to "Confirmed"
```

### 4. Stock Management Flow
```
1. Stock movements are created when:
   - Order is confirmed (deducts stock)
   - Order is cancelled (restores stock)
   - Manual stock adjustments

2. Each stock movement:
   → Has `store_id` (tracks which store's inventory changed)
   → Has `product_id` (which product)
   → Has `qte_change` (positive or negative)
   → Optionally has `order_id` (if from an order)

3. Product quantities are updated:
   → `products_qty` table tracks quantity per product per store
   → When stock movement is created, quantity is recalculated
```

### 5. Multi-User & Multi-Store Support
```
- Multiple users can access the same warehouse
- Each user can work at different stores
- Sales are tracked by both store and user
- Inventory is isolated per store
- Products are shared across stores in the same warehouse
```

## Database Schema Changes

### Tables Updated:
- `orders`: `org_id` → `store_id` + `user_id`
- `order_lines`: `org_id` → `store_id`
- `deliveries`: `org_id` → `store_id`
- `individuals`: `org_id` → `warehouse_id`
- `products`: `org_id` → `warehouse_id`
- `products_categories`: `org_id` → `warehouse_id`
- `products_qty`: `org_id` → `store_id`
- `stock_movements`: `org_id` → `store_id`
- `notifications`: `org_id` → `warehouse_id` (optional)
- `push_subscriptions`: `org_id` → `warehouse_id` (optional)
- `payments`: Removed `org_id` (linked via `order_id`)

### New Tables:
- `warehouses`: Top-level entity with company info
- `stores`: Store locations belonging to warehouses

## Code Changes Summary

### Profile Interface (`useSelf.ts`)
- Added `current_warehouse?: Tables<'warehouses'>`
- Added `current_store?: Tables<'stores'>`
- Removed `current_org` references

### Key Files Updated:
1. **State Management**: `CreateOrderStepper/state.ts` - Updated all form defaults
2. **Composables**: 
   - `useGetStockMovementsDb.ts` - Filters by `store_id`
   - `useGetProductsDb.ts` - Filters by `warehouse_id` and `store_id`
   - `useStockManage.ts` - Uses `store_id` for stock movements
3. **Views**: All views updated to use `current_warehouse`/`current_store`
4. **Database Types**: All table definitions updated
5. **Indexes**: PouchDB indexes updated for new field names

## Migration Notes

### For Existing Data:
- Organizations can be migrated to Warehouses (same structure)
- Need to create Stores for each warehouse
- Need to migrate `org_id` references to appropriate `warehouse_id` or `store_id`
- Products need to be reassigned to warehouses
- Product quantities need to be reassigned to stores

### Backward Compatibility:
- `organizations` table still exists for B2B clients
- Organizations are now linked to warehouses via `org_id` field
- This allows gradual migration

## Benefits of New Architecture

1. **Multi-Store Support**: Can manage multiple stores under one warehouse
2. **Inventory Isolation**: Each store has its own inventory tracking
3. **User Tracking**: Sales are linked to both store and user
4. **Shared Catalog**: Products are shared across stores, reducing duplication
5. **Scalability**: Easy to add new stores without duplicating product data
6. **Reporting**: Can generate reports per store, per warehouse, or per user

## Next Steps

1. Create warehouse/store management UI
2. Create migration scripts for existing data
3. Update sync logic to handle warehouse/store structure
4. Add warehouse/store selection in UI
5. Update all remaining `org_id` references in legacy code

