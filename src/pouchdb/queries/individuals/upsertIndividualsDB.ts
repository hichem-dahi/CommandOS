import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertIndividualsDB(individuals: TablesInsert<'individuals'>[]) {
  if (!individuals?.length) {
    return { rows: [] }
  }

  const now = new Date().toISOString()
  const individualsWithDefaults = individuals.map((individual) => ({
    ...individual,
    updated_at: individual.updated_at || now,
    _synced: individual._synced ?? false,
    _deleted: individual._deleted ?? false
  }))

  const result = await upsertDocs('individuals', individualsWithDefaults)

  return {
    rows: result
  }
}

