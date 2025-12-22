import { deleteDocs } from '../../queries'

export async function deleteIndividualDB(id: string) {
  if (!id) {
    return { rows: [] }
  }

  await deleteDocs('individuals', [id], true)
  return { rows: [{ id }] }
}
