import { openDB, type DBSchema } from 'idb'
import { codes, type Country } from './countries'

export interface Pair {
  id: string
  code: Country
  phone: string
  doc: string
  created: number
  favorite: boolean
  note: string
}

interface Schema extends DBSchema {
  pairs: { key: string; value: Pair }
}

// Preserve the original database key so upgrades keep existing pairs and notes.
const db = openDB<Schema>('form-pair', 1, {
  upgrade(db) {
    db.createObjectStore('pairs', { keyPath: 'id' })
  },
})

export async function listPairs() {
  const database = await db
  const rows = await database.getAll('pairs')
  return rows.sort((a, b) => b.created - a.created)
}

export async function putPair(pair: Pair) {
  const database = await db
  await database.put('pairs', { ...pair })
}

export async function removeUnmarked(rows: Pair[]) {
  const database = await db
  const tx = database.transaction('pairs', 'readwrite')
  for (const row of rows) {
    if (!row.favorite) void tx.store.delete(row.id)
  }
  await tx.done
}

export function backup(rows: Pair[]) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ version: 1, rows })], {
      type: 'application/json',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'document-phone-history-' + new Date().toISOString().slice(0, 10) + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export async function restore(file: File) {
  const data = JSON.parse(await file.text())
  if (data.version !== 1 || !Array.isArray(data.rows)) throw Error()
  const rows: Pair[] = data.rows.map((r: Pair) => {
    if (
      !codes.includes(r.code) ||
      typeof r.id !== 'string' ||
      !/^[a-f0-9-]{36}$/i.test(r.id) ||
      typeof r.note !== 'string' ||
      r.note.length > 2000 ||
      typeof r.favorite !== 'boolean' ||
      typeof r.phone !== 'string' ||
      !/^\+\d{10,15}$/.test(r.phone) ||
      typeof r.doc !== 'string' ||
      !/^[A-Z0-9]{10,18}$/.test(r.doc) ||
      !Number.isSafeInteger(r.created) ||
      !Number.isFinite(new Date(r.created).valueOf())
    )
      throw Error()
    return r
  })
  const tx = (await db).transaction('pairs', 'readwrite')
  for (const row of rows) if (!(await tx.store.getKey(row.id))) await tx.store.add(row)
  await tx.done
}
