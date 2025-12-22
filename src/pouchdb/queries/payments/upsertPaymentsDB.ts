import { upsertDocs } from '../../queries'
import type { Tables, TablesInsert } from '@/types/database.types'

export async function upsertPaymentsDB(payments: TablesInsert<'payments'>[]) {
  if (!payments?.length) {
    return { rows: [] }
  }

  const now = new Date().toISOString()
  const paymentsWithDefaults = payments.map((payment) => ({
    ...payment,
    updated_at: payment.updated_at || now,
    _synced: payment._synced ?? false,
    _deleted: payment._deleted ?? false
  }))

  const result = await upsertDocs('payments', paymentsWithDefaults)

  return {
    rows: result
  }
}

