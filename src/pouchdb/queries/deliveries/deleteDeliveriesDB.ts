import { deleteDocs } from '../../queries'

export async function deleteDeliveryDB(id: string) {
  if (!id) {
    return { rows: [] }
  }

  await deleteDocs('deliveries', [id], true)
  return { rows: [{ id }] }
}
