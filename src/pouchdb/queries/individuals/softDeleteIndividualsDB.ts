import { deleteDocs } from '../../queries'

export async function softDeleteIndividualsDB(ids: string[]) {
  if (!ids?.length) {
    return { rows: [] }
  }

  await deleteDocs('individuals', ids, false)
  return { rows: ids.map((id) => ({ id })) }
}
