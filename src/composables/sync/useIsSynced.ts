import { computed, watch } from 'vue'
import { useLiveQuery } from '@electric-sql/pglite-vue'

import { TABLES, type TablesName } from '@/sync/syncTables'

interface UnsyncedTableCount {
  table_name: TablesName
  count: number
}

export function useIsSynced() {
  const counts = useLiveQuery<UnsyncedTableCount>(
    `
      SELECT table_name, COUNT(*) as count 
      FROM (
        ${TABLES.map(
          (table) => `
          SELECT '${table}' as table_name 
          FROM public.${table} 
          WHERE _synced = false
        `
        ).join(' UNION ALL ')}
      ) subquery
      GROUP BY table_name
    `,
    []
  )

  const isSynced = computed(() => counts.rows.value?.length === 0)
  const unsyncedTables = computed(() => counts.rows.value?.map((c) => c.table_name))

  function OnUnsyncedTables(callback: (tables: typeof unsyncedTables.value) => void) {
    watch(
      unsyncedTables,
      (tables) => {
        if (tables?.length) callback(tables)
      },
      { deep: true }
    )
  }
  return { isSynced, unsyncedTables, OnUnsyncedTables }
}
