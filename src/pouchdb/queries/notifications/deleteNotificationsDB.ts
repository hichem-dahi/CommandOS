import { deleteDocs } from '../../queries'

export async function deleteNotificationsDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('notifications', ids, true)
  return { rows: ids.map((id) => ({ id })) }
}
