# Batch Update Script for Remaining PGlite Files

This document tracks the remaining files that need to be updated from PGlite to PouchDB.

## Remaining Composables to Update

### Delete Functions Needed:
- [ ] src/pouchdb/queries/individuals/softDeleteIndividualsDB.ts
- [ ] src/pouchdb/queries/individuals/deleteIndividualsDB.ts
- [ ] src/pouchdb/queries/deliveries/softDeleteDeliveriesDB.ts
- [ ] src/pouchdb/queries/deliveries/deleteDeliveriesDB.ts
- [ ] src/pouchdb/queries/payments/softDeletePaymentsDB.ts
- [ ] src/pouchdb/queries/payments/deletePaymentsDB.ts
- [ ] src/pouchdb/queries/orderlines/softDeleteOrderlinesDB.ts
- [ ] src/pouchdb/queries/orderlines/deleteOrderlinesDB.ts
- [ ] src/pouchdb/queries/orders/deleteOrdersDB.ts
- [ ] src/pouchdb/queries/notifications/deleteNotificationsDB.ts
- [ ] src/pouchdb/queries/organizations/softDeleteOrganizationsDB.ts
- [ ] src/pouchdb/queries/organizations/deleteOrganizationsDB.ts
- [ ] src/pouchdb/queries/stockMovements/softDeleteStockMovementsDB.ts
- [ ] src/pouchdb/queries/stockMovements/deleteStockMovementsDB.ts
- [ ] src/pouchdb/queries/productsQty/softDeleteProductsQtyDB.ts
- [ ] src/pouchdb/queries/productsQty/deleteProductsQtyDB.ts

### Composables to Update:
All files in src/composables/db/ that still reference @electric-sql/pglite-vue

### View Files to Update:
- [ ] src/views/OrdersView/CreateOrderStepper.vue
- [ ] src/views/ProductView/ProductTable.vue
- [ ] src/views/OrderView/DocumentTemplates/*.vue (multiple files)

