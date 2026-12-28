import { seed, type Database } from '../domain'
export const key = 'swt.admin.v2'
export function read(): Database {
  const raw = localStorage.getItem(key)
  if (raw) return JSON.parse(raw)
  const db = seed()
  save(db)
  return db
}
export function save(db: Database) {
  localStorage.setItem(key, JSON.stringify(db))
}
