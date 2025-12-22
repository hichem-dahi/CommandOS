# Authentication & Organization Removal Migration Plan

## Overview
This migration will:
1. Add user authentication (name, phone, password)
2. Remove organizations completely
3. Remove `org_id` from all tables
4. Update all queries and UI components

## Steps

### Phase 1: Add Users Table & Authentication ✅
- [x] Create users table structure
- [x] Create authentication functions (createUser, authenticateUser)
- [ ] Add users table to database types
- [ ] Create login/signup UI

### Phase 2: Update Database Schema
- [ ] Remove `org_id` from all tables:
  - deliveries
  - individuals  
  - notifications
  - order_lines
  - orders
  - payments
  - products
  - products_categories
  - products_qty
  - push_subscriptions
  - stock_movements
- [ ] Remove organizations table
- [ ] Update database types

### Phase 3: Update Queries
- [ ] Remove org_id from all query functions
- [ ] Update getAllDocs, getDocsByOrgId, queryDocs
- [ ] Update all composables to remove org_id filters

### Phase 4: Update UI
- [ ] Remove OrganizationsView
- [ ] Create LoginView
- [ ] Create SignupView
- [ ] Update App.vue to check authentication
- [ ] Remove organization selection from all views
- [ ] Update HomeView to remove org references

### Phase 5: Update Sync
- [ ] Change sync from org-based to user-based
- [ ] Update database naming: `commandos-{userId}` instead of `commandos-{orgId}`
- [ ] Update ensureRemoteDB

### Phase 6: Update useSelf
- [ ] Change from storing `current_org` to storing `current_user`
- [ ] Remove organization-related code

## Current Status
Starting with Phase 1 - Authentication system

