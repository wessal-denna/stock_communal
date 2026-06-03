import Database from 'better-sqlite3';
import path from 'node:path';
import { app } from 'electron';

// --- TYPES ---

export interface Settings {
  id?: number;
  commune_name: string;
}

export interface Classification {
  id?: number;
  name: string;
}

export interface Product {
  id?: number;
  name: string;
  classification_id: number;
  unite?: string;
}

export interface Beneficiary {
  id?: number;
  nom: string;
  prenom: string;
  service: string;
}

export interface Entry {
  id?: number;
  bon_commande: string;
  date_commande: string;
  date_entree: string;
}

export interface EntryItem {
  id?: number;
  entry_id: number;
  product_id: number;
  quantity: number;
  unite?: string;
}

export interface Exit {
  id?: number;
  date_sortie: string;
  beneficiary_id: number;
}

export interface ExitItem {
  id?: number;
  exit_id: number;
  product_id: number;
  quantity: number;
  unite?: string;
}

// --- DATABASE INITIALIZATION ---

const dbPath = path.join(app.getPath('userData'), 'stock.db');
const db = new Database(dbPath);

export function initDatabase() {
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      commune_name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS classifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      classification_id INTEGER NOT NULL,
      unite TEXT,
      FOREIGN KEY (classification_id) REFERENCES classifications (id)
    );

    CREATE TABLE IF NOT EXISTS beneficiaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nom TEXT NOT NULL,
      prenom TEXT NOT NULL,
      service TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bon_commande TEXT NOT NULL,
      date_commande TEXT NOT NULL,
      date_entree TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS entry_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity REAL NOT NULL,
      FOREIGN KEY (entry_id) REFERENCES entries (id),
      FOREIGN KEY (product_id) REFERENCES products (id)
    );

    CREATE TABLE IF NOT EXISTS exits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date_sortie TEXT NOT NULL,
      beneficiary_id INTEGER NOT NULL,
      FOREIGN KEY (beneficiary_id) REFERENCES beneficiaries (id)
    );

    CREATE TABLE IF NOT EXISTS exit_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      exit_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity REAL NOT NULL,
      FOREIGN KEY (exit_id) REFERENCES exits (id),
      FOREIGN KEY (product_id) REFERENCES products (id)
    );
  `);

  // Initial classifications
  const initialClassifications = [
    'Fourniture de bureau',
    'Fourniture pour matériel technique et informatique',
    'Matériel de construction',
    'Matériel d’éclairage public',
    'Matériel d’électricité'
  ];

  const checkStmt = db.prepare('SELECT id FROM classifications WHERE name = ?');
  const insertStmt = db.prepare('INSERT INTO classifications (name) VALUES (?)');

  initialClassifications.forEach(name => {
    if (!checkStmt.get(name)) {
      insertStmt.run(name);
    }
  });

  // Default settings
  const checkSettings = db.prepare('SELECT COUNT(*) as count FROM settings').get() as { count: number };
  if (checkSettings.count === 0) {
    db.prepare('INSERT INTO settings (commune_name) VALUES (?)').run('Ma Commune');
  }

  console.log('Database initialized at:', dbPath);
}

// --- SETTINGS ---

export function getSettings(): Settings {
  return db.prepare('SELECT * FROM settings LIMIT 1').get() as Settings;
}

export function updateSettings(settings: Settings): Settings {
  db.prepare('UPDATE settings SET commune_name = ? WHERE id = ?')
    .run(settings.commune_name, settings.id);
  return settings;
}

// --- CLASSIFICATIONS ---

export function createClassification(classification: Omit<Classification, 'id'>): Classification {
  const info = db.prepare('INSERT INTO classifications (name) VALUES (?)')
    .run(classification.name);

  return { ...classification, id: info.lastInsertRowid as number };
}

export function getClassifications(): Classification[] {
  return db.prepare('SELECT * FROM classifications').all() as Classification[];
}

export function deleteClassification(id: number) {
  db.prepare('DELETE FROM classifications WHERE id = ?').run(id);
}

// --- PRODUCTS ---

export function createProduct(product: Omit<Product, 'id'>): Product {
  const stmt = db.prepare(`
    INSERT INTO products (name, classification_id, unite)
    VALUES (?, ?, ?)
  `);

  const info = stmt.run(
    product.name,
    product.classification_id,
    product.unite || null
  );

  return { ...product, id: info.lastInsertRowid as number };
}

export function getProducts(): Product[] {
  return db.prepare('SELECT * FROM products').all() as Product[];
}

export function deleteProduct(id: number) {
  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM entry_items WHERE product_id = ?').run(id);
    db.prepare('DELETE FROM exit_items WHERE product_id = ?').run(id);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
  });
  transaction();
}

// --- BENEFICIARIES ---

export function createBeneficiary(beneficiary: Omit<Beneficiary, 'id'>): Beneficiary {
  const info = db.prepare(`
    INSERT INTO beneficiaries (nom, prenom, service)
    VALUES (?, ?, ?)
  `).run(beneficiary.nom, beneficiary.prenom, beneficiary.service);

  return { ...beneficiary, id: info.lastInsertRowid as number };
}

export function getBeneficiaries(): Beneficiary[] {
  return db.prepare('SELECT * FROM beneficiaries').all() as Beneficiary[];
}

export function deleteBeneficiary(id: number) {
  const transaction = db.transaction(() => {
    db.prepare(`
      DELETE FROM exit_items
      WHERE exit_id IN (SELECT id FROM exits WHERE beneficiary_id = ?)
    `).run(id);
    db.prepare('DELETE FROM exits WHERE beneficiary_id = ?').run(id);
    db.prepare('DELETE FROM beneficiaries WHERE id = ?').run(id);
  });
  transaction();
}

// --- ENTRIES ---

export function createEntry(
  entry: Omit<Entry, 'id'>,
  items: { product_id: number; quantity: number }[]
): Entry {
  const insertEntry = db.prepare(`
    INSERT INTO entries (bon_commande, date_commande, date_entree)
    VALUES (?, ?, ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO entry_items (entry_id, product_id, quantity)
    VALUES (?, ?, ?)
  `);

  const transaction = db.transaction((entryData, itemData) => {
    const info = insertEntry.run(
      entryData.bon_commande,
      entryData.date_commande,
      entryData.date_entree
    );

    const entryId = info.lastInsertRowid as number;

    for (const item of itemData) {
      insertItem.run(entryId, item.product_id, item.quantity);
    }

    return { ...entryData, id: entryId };
  });

  return transaction(entry, items);
}

export function getEntries(): (Entry & {
  items: (EntryItem & { product_name: string; unite?: string })[];
})[] {
  const entries = db.prepare(
    'SELECT * FROM entries ORDER BY date_entree DESC'
  ).all() as Entry[];

  const stmtItems = db.prepare(`
    SELECT ei.*, p.name as product_name, p.unite
    FROM entry_items ei
    JOIN products p ON ei.product_id = p.id
    WHERE ei.entry_id = ?
  `);

  return entries.map(entry => ({
    ...entry,
    items: stmtItems.all(entry.id) as (EntryItem & { product_name: string; unite?: string })[]
  }));
}

export function deleteEntry(id: number) {
  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM entry_items WHERE entry_id = ?').run(id);
    db.prepare('DELETE FROM entries WHERE id = ?').run(id);
  });
  transaction();
}

// --- EXITS ---

export function getExits(): (Exit & {
  beneficiary_name: string;
  items: (ExitItem & { product_name: string; unite?: string })[];
})[] {
  const exits = db.prepare(`
    SELECT e.*, b.nom || ' ' || b.prenom as beneficiary_name
    FROM exits e
    JOIN beneficiaries b ON e.beneficiary_id = b.id
    ORDER BY e.date_sortie DESC
  `).all() as (Exit & { beneficiary_name: string })[];

  const stmtItems = db.prepare(`
    SELECT ei.*, p.name as product_name, p.unite
    FROM exit_items ei
    JOIN products p ON ei.product_id = p.id
    WHERE ei.exit_id = ?
  `);

  return exits.map(exit => ({
    ...exit,
    items: stmtItems.all(exit.id) as (ExitItem & { product_name: string; unite?: string })[]
  }));
}

export function deleteExit(id: number) {
  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM exit_items WHERE exit_id = ?').run(id);
    db.prepare('DELETE FROM exits WHERE id = ?').run(id);
  });
  transaction();
}

export function createExit(
  exit: Omit<Exit, 'id'>,
  items: { product_id: number; quantity: number }[]
): Exit {
  const insertExit = db.prepare(`
    INSERT INTO exits (date_sortie, beneficiary_id)
    VALUES (?, ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO exit_items (exit_id, product_id, quantity)
    VALUES (?, ?, ?)
  `);

  const transaction = db.transaction((exitData, itemData) => {
    const info = insertExit.run(exitData.date_sortie, exitData.beneficiary_id);
    const exitId = info.lastInsertRowid as number;

    for (const item of itemData) {
      insertItem.run(exitId, item.product_id, item.quantity);
    }

    return { ...exitData, id: exitId };
  });

  return transaction(exit, items);
}

// --- STOCK ---

export interface StockItem {
  id: number;
  name: string;
  classification_name: string;
  quantity: number;
  unite?: string;
}

export function getStock(): StockItem[] {
  const query = `
    SELECT
      p.id,
      p.name,
      p.unite,
      c.name as classification_name,
      COALESCE(entries.total_in, 0) - COALESCE(exits.total_out, 0) as quantity
    FROM products p
    JOIN classifications c ON p.classification_id = c.id
    LEFT JOIN (
      SELECT product_id, SUM(quantity) as total_in
      FROM entry_items
      GROUP BY product_id
    ) entries ON p.id = entries.product_id
    LEFT JOIN (
      SELECT product_id, SUM(quantity) as total_out
      FROM exit_items
      GROUP BY product_id
    ) exits ON p.id = exits.product_id
  `;

  return db.prepare(query).all() as StockItem[];
}

export default db;