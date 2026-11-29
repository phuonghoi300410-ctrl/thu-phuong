import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const FILE = process.env.KHUNG_DATA || path.join(DIR, 'khung.json');
const EMPTY = { company: null, departments: [], bots: [], inbox: [] };

let db;
export function load() {
  if (db) return db;
  try { db = { ...EMPTY, ...JSON.parse(fs.readFileSync(FILE, 'utf8')) }; }
  catch { db = structuredClone(EMPTY); }
  return db;
}
export function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, FILE);
}
export const uid = () => Math.random().toString(36).slice(2, 10);
