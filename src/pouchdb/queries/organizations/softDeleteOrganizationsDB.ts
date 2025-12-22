import { deleteDocs } from '../../queries'

export async function softDeleteOrganizationsDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('organizations', ids, false)
  return { rows: ids.map((id) => ({ id })) }
}
