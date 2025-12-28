import { ref, onUnmounted, watch } from 'vue'
import { localDB } from '@/pouchdb/pouchdb'
import { parseDocId } from '@/pouchdb/pouchdb'
import self from '@/composables/localStore/useSelf'

/**
 * Check if current user is an admin
 */
function isAdminUser(): boolean {
  return self.value.current_user?.role === 'admin'
}

export interface SalesNotificationOptions {
  enabled?: boolean
  showNotifications?: boolean
  soundEnabled?: boolean
}

const isListening = ref(false)
const notificationPermission = ref<NotificationPermission>('default')
let changesListener: PouchDB.Core.Changes<{}> | null = null
let lastKnownSales: Set<string> = new Set()

/**
 * Request notification permission from the user
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.warn('This browser does not support notifications')
    return false
  }

  if (Notification.permission === 'granted') {
    notificationPermission.value = 'granted'
    return true
  }

  if (Notification.permission === 'denied') {
    notificationPermission.value = 'denied'
    console.warn('Notification permission has been denied')
    return false
  }

  // Request permission
  const permission = await Notification.requestPermission()
  notificationPermission.value = permission
  return permission === 'granted'
}

/**
 * Show a browser notification for a new sale
 * Only shows notifications to admin users
 */
function showSaleNotification(sale: any) {
  // Only show notifications to admin users
  if (!isAdminUser()) {
    return
  }

  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return
  }

  const totalPrice = sale.total_price || sale.paid_price || 0
  const paymentMethod = sale.payment_method || 'Unknown'
  const saleDate = sale.date ? new Date(sale.date).toLocaleString() : 'Just now'
  
  const options: NotificationOptions = {
    body: `Total: ${totalPrice.toFixed(2)} • Payment: ${paymentMethod}\nDate: ${saleDate}`,
    icon: '/logo-cropped.png',
    badge: '/favicon-32x32.png',
    tag: `sale-${sale.id}`, // Prevent duplicate notifications
    requireInteraction: false,
    silent: false,
    data: {
      url: '/sales',
      saleId: sale.id,
      type: 'new_sale'
    }
  }

  const notification = new Notification('New Sale Recorded', options)

  // Handle notification click - navigate to sales page
  notification.onclick = (event) => {
    event.preventDefault()
    window.focus()
    // Navigate to sales page (you can customize this)
    if (window.location.pathname !== '/sales') {
      window.location.href = '/sales'
    }
    notification.close()
  }

  // Auto-close after 5 seconds
  setTimeout(() => {
    notification.close()
  }, 5000)
}

/**
 * Check if a document is a new sale
 */
function isNewSale(doc: any): boolean {
  // Check if it's an order document
  const { tableName } = parseDocId(doc._id)
  
  if (tableName !== 'orders') {
    return false
  }

  // Check if it's a sale (not an order)
  if (doc.type !== 'sale') {
    return false
  }

  // Check if it's not deleted
  if (doc.deleted === true || doc._deleted === true) {
    return false
  }

  // Check if we've already seen this sale
  if (lastKnownSales.has(doc.id)) {
    return false
  }

  return true
}

/**
 * Initialize the list of known sales to avoid notifying about existing sales
 */
async function initializeKnownSales() {
  try {
    const result = await localDB.find({
      selector: {
        _id: { $regex: '^orders:' },
        type: 'sale',
        deleted: { $ne: true }
      },
      fields: ['id'],
      limit: 1000 // Get recent sales
    })

    lastKnownSales = new Set(result.docs.map((doc: any) => doc.id))
    console.log(`Initialized with ${lastKnownSales.size} known sales`)
  } catch (error) {
    console.warn('Failed to initialize known sales:', error)
    lastKnownSales = new Set()
  }
}

/**
 * Start listening for sales changes
 * Only starts if user is an admin
 */
export async function startSalesNotifications(options: SalesNotificationOptions = {}) {
  const { enabled = true, showNotifications = true } = options

  if (!enabled) {
    return
  }

  // Only allow admin users to receive notifications
  if (!isAdminUser()) {
    console.log('Sales notifications: User is not an admin, skipping')
    return
  }

  if (isListening.value) {
    console.log('Sales notifications already listening')
    return
  }

  // Request notification permission if needed
  if (showNotifications) {
    await requestNotificationPermission()
  }

  // Initialize known sales to avoid notifying about existing ones
  await initializeKnownSales()

  try {
    // Listen to all changes in local PouchDB
    changesListener = localDB
      .changes({
        since: 'now',
        live: true,
        include_docs: true,
        filter: (doc: any) => {
          // Only process order documents
          return doc._id && doc._id.startsWith('orders:')
        }
      })
      .on('change', async (change) => {
        if (!change.doc) {
          return
        }

        const doc = change.doc as any

        // Check if this is a new sale
        if (isNewSale(doc)) {
          // Mark as known
          lastKnownSales.add(doc.id)

          // Only show notification if user is still an admin
          // (user role might have changed while listening)
          if (isAdminUser() && showNotifications && Notification.permission === 'granted') {
            showSaleNotification(doc)
          }

          // Emit custom event for other parts of the app to listen
          window.dispatchEvent(
            new CustomEvent('new-sale', {
              detail: { sale: doc }
            })
          )

          console.log('New sale detected:', doc.id, doc.total_price)
        }
      })
      .on('error', (error) => {
        console.error('Error listening to sales changes:', error)
      })

    isListening.value = true
    console.log('Sales notifications started')
  } catch (error) {
    console.error('Failed to start sales notifications:', error)
    isListening.value = false
  }
}

/**
 * Stop listening for sales changes
 */
export function stopSalesNotifications() {
  if (changesListener) {
    changesListener.cancel()
    changesListener = null
  }
  isListening.value = false
  console.log('Sales notifications stopped')
}

/**
 * Composable for sales notifications
 * Automatically starts/stops based on warehouse selection and admin status
 */
export function useSalesNotifications(options: SalesNotificationOptions = {}) {
  const { enabled = true, showNotifications = true } = options

  // Watch for user changes - stop notifications if user is not admin
  watch(
    () => self.value.current_user,
    (user) => {
      if (!user || user.role !== 'admin') {
        // Stop notifications if user is not admin or logged out
        stopSalesNotifications()
      }
    },
    { immediate: true }
  )

  // Watch for warehouse selection to start notifications
  watch(
    () => self.value.current_warehouse,
    async (warehouse) => {
      // Only start if user is admin, warehouse is selected, and enabled
      if (warehouse && enabled && isAdminUser()) {
        // Wait a bit for sync to initialize
        setTimeout(() => {
          startSalesNotifications({ enabled, showNotifications })
        }, 2000)
      } else {
        stopSalesNotifications()
      }
    },
    { immediate: true }
  )

  // Cleanup on unmount
  onUnmounted(() => {
    stopSalesNotifications()
  })

  return {
    isListening,
    notificationPermission,
    requestNotificationPermission,
    startSalesNotifications,
    stopSalesNotifications
  }
}

