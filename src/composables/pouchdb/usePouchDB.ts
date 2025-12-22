import { inject, provide, type InjectionKey } from 'vue'
import { localDB } from '@/pouchdb/pouchdb'
import type { Database } from 'pouchdb-core'

const PouchDBKey: InjectionKey<Database> = Symbol('pouchdb')

export function providePouchDB() {
  provide(PouchDBKey, localDB)
}

export function usePouchDB(): Database {
  const db = inject(PouchDBKey)
  if (!db) {
    throw new Error('PouchDB not provided. Make sure to call providePouchDB() in the root component.')
  }
  return db
}

