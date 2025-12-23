import { upsertDocs } from '../../queries'

export async function upsertPaymentsDB(payments: Record<string, any>[]) {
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

