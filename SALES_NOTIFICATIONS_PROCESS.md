# Sales Notifications Process Documentation

This document explains the complete process of how sales notifications work in CommandOS PWA using CouchDB and PouchDB.

## Overview

The sales notification system provides real-time browser notifications when new sales are created. Notifications are **exclusively available to admin users only** for security and management purposes.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    CouchDB Server                            │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  commandos-{warehouseId} Database                    │   │
│  │  - Contains all orders (including sales)              │   │
│  └───────────────────┬──────────────────────────────────┘   │
└───────────────────────┼──────────────────────────────────────┘
                        │
                        │ Sync (Bidirectional)
                        │
        ┌───────────────┴───────────────┐
        │                               │
┌───────▼────────┐            ┌─────────▼────────┐
│  Device 1      │            │   Device 2       │
│  (Admin User)  │            │  (Admin User)   │
│                │            │                  │
│  PouchDB       │            │  PouchDB         │
│  Local DB      │            │  Local DB       │
│  ┌──────────┐ │            │  ┌──────────┐   │
│  │ Changes  │ │            │  │ Changes  │   │
│  │ Listener │ │            │  │ Listener │   │
│  └────┬─────┘ │            │  └────┬─────┘   │
│       │       │            │       │         │
│       ▼       │            │       ▼         │
│  Notification │            │  Notification   │
│  (Admin Only) │            │  (Admin Only)    │
└───────────────┘            └─────────────────┘
```

## Process Flow

### 1. Initialization Phase

```
App Start
    │
    ├─► User Authentication
    │       │
    │       └─► Check: Is user admin? (role === 'admin')
    │               │
    │               ├─► YES → Continue
    │               └─► NO  → Skip notifications
    │
    ├─► Warehouse Selection
    │       │
    │       └─► Wait 2 seconds for sync initialization
    │
    └─► Start Notification Listener
            │
            ├─► Request notification permission
            ├─► Initialize known sales list
            └─► Start PouchDB changes listener
```

### 2. Notification Detection Flow

```
New Sale Created (Any Device)
    │
    ├─► Sale saved to local PouchDB
    │
    ├─► PouchDB syncs to CouchDB
    │
    ├─► CouchDB syncs to all connected devices
    │
    └─► PouchDB Changes Listener (on each device)
            │
            ├─► Filter: Is document an order? (_id starts with 'orders:')
            │       │
            │       └─► NO → Ignore
            │
            ├─► Filter: Is order type 'sale'?
            │       │
            │       └─► NO → Ignore
            │
            ├─► Filter: Is order deleted?
            │       │
            │       └─► YES → Ignore
            │
            ├─► Filter: Have we seen this sale before?
            │       │
            │       └─► YES → Ignore (prevent duplicates)
            │
            ├─► Check: Is current user admin?
            │       │
            │       ├─► NO → Skip notification
            │       │
            │       └─► YES → Continue
            │
            ├─► Check: Notification permission granted?
            │       │
            │       ├─► NO → Skip notification
            │       │
            │       └─► YES → Show notification
            │
            └─► Mark sale as known (add to lastKnownSales set)
```

### 3. Notification Display Flow

```
Show Notification
    │
    ├─► Create notification object
    │       ├─► Title: "New Sale Recorded"
    │       ├─► Body: Total, Payment Method, Date
    │       ├─► Icon: /logo-cropped.png
    │       ├─► Badge: /favicon-32x32.png
    │       └─► Data: { url: '/sales', saleId, type: 'new_sale' }
    │
    ├─► Display browser notification
    │
    ├─► Set click handler
    │       └─► Navigate to /sales page
    │
    ├─► Auto-close after 5 seconds
    │
    └─► Emit 'new-sale' custom event
            └─► Other parts of app can listen to this
```

## Security: Admin-Only Access

### Admin Check Points

The system performs admin checks at multiple points to ensure security:

1. **Initialization Check**
   ```typescript
   if (!isAdminUser()) {
     console.log('Sales notifications: User is not an admin, skipping')
     return
   }
   ```

2. **Notification Display Check**
   ```typescript
   if (!isAdminUser()) {
     return // Don't show notification
   }
   ```

3. **Real-time Check on Sale Detection**
   ```typescript
   if (isNewSale(doc)) {
     if (isAdminUser() && showNotifications && Notification.permission === 'granted') {
       showSaleNotification(doc)
     }
   }
   ```

4. **User Change Watcher**
   ```typescript
   watch(() => self.value.current_user, (user) => {
     if (!user || user.role !== 'admin') {
       stopSalesNotifications() // Stop if user is not admin
     }
   })
   ```

### Admin Check Function

```typescript
function isAdminUser(): boolean {
  return self.value.current_user?.role === 'admin'
}
```

## Code Components

### Main Composable

**File**: `src/composables/notifications/useSalesNotifications.ts`

**Key Functions**:

1. **`useSalesNotifications()`** - Main composable
   - Watches for warehouse selection
   - Watches for user changes
   - Automatically starts/stops notifications

2. **`startSalesNotifications()`** - Starts the listener
   - Checks admin status
   - Requests notification permission
   - Initializes known sales
   - Sets up PouchDB changes listener

3. **`stopSalesNotifications()`** - Stops the listener
   - Cancels PouchDB changes listener
   - Cleans up resources

4. **`showSaleNotification()`** - Displays notification
   - Checks admin status
   - Creates notification object
   - Handles click events

5. **`isNewSale()`** - Validates if document is a new sale
   - Checks document type
   - Checks order type
   - Checks deletion status
   - Checks if already seen

### Integration Point

**File**: `src/App.vue`

```typescript
// Initialize sales notifications (will start when warehouse is selected)
useSalesNotifications({
  enabled: true,
  showNotifications: true
})
```

## Data Flow Example

### Scenario: Admin creates a sale on Device 1, Admin on Device 2 receives notification

```
Step 1: Admin on Device 1 creates sale
    │
    ├─► Sale document created in local PouchDB
    │   {
    │     _id: "orders:abc123",
    │     type: "sale",
    │     total_price: 150.00,
    │     payment_method: "Cash",
    │     ...
    │   }
    │
    └─► PouchDB syncs to CouchDB

Step 2: CouchDB receives sale
    │
    └─► Sale stored in commandos-{warehouseId} database

Step 3: Device 2 syncs from CouchDB
    │
    ├─► PouchDB changes listener detects new document
    │
    ├─► isNewSale() validates:
    │   ├─► Is order? ✓
    │   ├─► Is sale? ✓
    │   ├─► Not deleted? ✓
    │   └─► Not seen before? ✓
    │
    ├─► isAdminUser() checks:
    │   └─► current_user.role === 'admin'? ✓
    │
    └─► showSaleNotification() displays:
        └─► Browser notification appears
```

## Notification Content

### Notification Structure

```typescript
{
  title: "New Sale Recorded",
  body: "Total: 150.00 • Payment: Cash\nDate: 12/25/2024, 2:30 PM",
  icon: "/logo-cropped.png",
  badge: "/favicon-32x32.png",
  tag: "sale-abc123", // Prevents duplicate notifications
  data: {
    url: "/sales",
    saleId: "abc123",
    type: "new_sale"
  }
}
```

### User Experience

**Visual**:
```
┌─────────────────────────────────────┐
│  New Sale Recorded                   │
│                                     │
│  Total: 150.00 • Payment: Cash     │
│  Date: 12/25/2024, 2:30 PM         │
│                                     │
│  [Click to view sales]              │
└─────────────────────────────────────┘
```

**Actions**:
- **Click**: Navigates to `/sales` page
- **Auto-close**: Closes after 5 seconds
- **Focus**: Brings browser window to front on click

## State Management

### Known Sales Tracking

To prevent duplicate notifications, the system maintains a set of known sales:

```typescript
let lastKnownSales: Set<string> = new Set()
```

**Initialization**:
- On startup, loads last 1000 sales from PouchDB
- Adds their IDs to the set

**Runtime**:
- When a new sale is detected, its ID is added to the set
- Before showing notification, checks if ID exists in set

### Listening State

```typescript
const isListening = ref(false)
```

- `true`: Listener is active
- `false`: Listener is stopped

### Permission State

```typescript
const notificationPermission = ref<NotificationPermission>('default')
```

- `'default'`: Permission not yet requested
- `'granted'`: Permission granted, notifications allowed
- `'denied'`: Permission denied, notifications blocked

## Error Handling

### Connection Errors

```typescript
.on('error', (error) => {
  console.error('Error listening to sales changes:', error)
})
```

- Errors are logged but don't stop the app
- Listener continues to work after errors

### Permission Denied

- System gracefully handles denied permissions
- No notifications shown, but no errors thrown
- User can manually grant permission in browser settings

### Sync Failures

- If CouchDB sync fails, local changes still trigger notifications
- Notifications work in offline mode
- When sync resumes, remote changes trigger notifications

## Testing Scenarios

### 1. Admin User - First Time

1. Admin logs in
2. Selects warehouse
3. Browser prompts for notification permission
4. Admin clicks "Allow"
5. System starts listening
6. Sale created → Notification appears ✓

### 2. Employee User

1. Employee logs in
2. Selects warehouse
3. System checks: `role !== 'admin'`
4. System skips notification setup
5. Sale created → No notification ✗

### 3. Role Change

1. Admin user logged in, notifications active
2. Admin role changed to employee (via admin panel)
3. User change watcher detects change
4. System stops notifications
5. Sale created → No notification ✗

### 4. Multiple Devices

1. Admin on Device 1 creates sale
2. Sale syncs to CouchDB
3. Device 2 (admin) syncs from CouchDB
4. Device 2 detects new sale
5. Device 2 shows notification ✓

### 5. Offline Mode

1. Admin user offline
2. Sale created locally
3. Local PouchDB changes listener detects sale
4. Notification appears immediately ✓
5. When online, sale syncs to CouchDB
6. Other devices receive notification when they sync

## Performance Considerations

### Memory Management

- **Known Sales Set**: Limited to 1000 recent sales
- **Changes Listener**: Single listener per app instance
- **Auto-cleanup**: Listener cancelled on unmount

### Network Efficiency

- Uses PouchDB's built-in change detection
- No polling required
- Only processes relevant documents (orders)
- Filters applied before processing

### Battery Impact

- Minimal: Uses native browser notifications
- No background processing when app closed
- Efficient change detection via PouchDB

## Browser Compatibility

### Supported Browsers

| Browser | Desktop | Mobile | PWA Support |
|---------|---------|--------|-------------|
| Chrome  | ✅      | ✅     | ✅          |
| Edge    | ✅      | ✅     | ✅          |
| Firefox | ✅      | ✅     | ✅          |
| Safari  | ✅      | ✅*    | ✅          |

*Safari iOS 16.4+ required for notifications

### PWA Installation

**Desktop**:
- Chrome/Edge: Install icon in address bar
- Firefox: Menu → Install

**Mobile**:
- Android: Chrome → Menu → "Add to Home Screen"
- iOS: Safari → Share → "Add to Home Screen"

## Troubleshooting

### Notifications Not Showing

**Check 1**: User Role
```typescript
console.log('User role:', self.value.current_user?.role)
// Should be 'admin'
```

**Check 2**: Notification Permission
```typescript
console.log('Permission:', Notification.permission)
// Should be 'granted'
```

**Check 3**: Listener Status
```typescript
// Check if listener is active
// Should see "Sales notifications started" in console
```

**Check 4**: Warehouse Selected
```typescript
console.log('Warehouse:', self.value.current_warehouse)
// Should not be null/undefined
```

**Check 5**: Sync Status
- Check browser DevTools → Network tab
- Verify CouchDB sync is working
- Check for sync errors in console

### Permission Issues

**Chrome/Edge**:
1. Click lock icon in address bar
2. Set "Notifications" to "Allow"

**Firefox**:
1. Click lock icon → "More Information"
2. Set "Notifications" to "Allow"

**Safari**:
1. Safari → Preferences → Websites → Notifications
2. Find site and set to "Allow"

## Future Enhancements

### Possible Improvements

- [ ] Sound notifications
- [ ] Notification grouping (multiple sales)
- [ ] Custom notification preferences per user
- [ ] Notification history
- [ ] Filter by store/user
- [ ] Server-side push notifications (for offline devices)
- [ ] Notification templates customization
- [ ] Notification scheduling (quiet hours)

## Security Best Practices

1. ✅ **Admin-only access**: Enforced at multiple checkpoints
2. ✅ **Permission-based**: Requires explicit user permission
3. ✅ **No sensitive data**: Only shows totals and payment methods
4. ✅ **Warehouse isolation**: Only shows sales from selected warehouse
5. ✅ **Real-time validation**: Checks admin status on each notification

## Summary

The sales notification system provides secure, real-time notifications exclusively for admin users. It leverages PouchDB's change detection to monitor sales in real-time, with multiple security checkpoints to ensure only authorized users receive notifications. The system works seamlessly across devices through CouchDB sync and provides a smooth user experience with native browser notifications.

