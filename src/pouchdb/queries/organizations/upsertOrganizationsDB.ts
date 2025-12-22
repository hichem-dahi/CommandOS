import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertOrganizationsDB(organizations: TablesInsert<'organizations'>[]) {
  if (!organizations?.length) {
    return { rows: [] }
  }

  const now = new Date().toISOString()
  const orgsWithDefaults = organizations.map((org) => ({
    ...org,
    updated_at: org.updated_at || now,
    _synced: org._synced ?? false,
    _deleted: org._deleted ?? false
  }))

  const result = await upsertDocs('organizations', orgsWithDefaults)

  return {
    rows: result
  }
}

