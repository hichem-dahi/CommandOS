import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertNotificationsDB(notifications: TablesInsert<'notifications'>[]) {
  if (!notifications?.length) {
    return { rows: [] }
  }

  const now = new Date().toISOString()
  const notificationsWithDefaults = notifications.map((notification) => ({
    ...notification,
    updated_at: notification.updated_at || now,
    _synced: notification._synced ?? false,
    _deleted: notification._deleted ?? false
  }))

  const result = await upsertDocs('notifications', notificationsWithDefaults)

  return {
    rows: result
  }
}

