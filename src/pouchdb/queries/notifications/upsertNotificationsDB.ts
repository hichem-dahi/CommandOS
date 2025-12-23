import { upsertDocs } from '../../queries'

export async function upsertNotificationsDB(notifications: Record<string, any>[]) {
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

