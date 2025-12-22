import { deleteDocs } from '../../queries'

export async function deleteOrganizationDB(id: string) {
  if (!id) {
    return { rows: [] }
  }

  await deleteDocs('organizations', [id], true)
  return { rows: [{ id }] }
}
