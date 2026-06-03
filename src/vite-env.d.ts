/// <reference types="vite/client" />

interface Settings {
  id?: number;
  commune_name: string;
}

interface Classification {
  id?: number;
  name: string;
  attributes?: any;
}

interface Product {
  id?: number;
  name: string;
  classification_id: number;
  unite?: string | null;
}

interface Beneficiary {
  id?: number;
  nom: string;
  prenom: string;
  service: string;
}

interface Entry {
  id?: number;
  bon_commande: string;
  date_commande: string;
  date_entree: string;
}

interface EntryItem {
  id?: number;
  entry_id: number;
  product_id: number;
  quantity: number;
  product_name?: string;
}

interface Exit {
  id?: number;
  date_sortie: string;
  beneficiary_id: number;
}

interface ExitItem {
  id?: number;
  exit_id: number;
  product_id: number;
  quantity: number;
  product_name?: string;
}

interface StockItem {
  id: number;
  name: string;
  classification_name: string;
  quantity: number;
}

interface EntryWithItems extends Entry {
  items: EntryItem[];
}

interface ExitItem {
  id?: number;
  exit_id?: number;      // rendre optionnel
  product_id: number;
  quantity: number;
  product_name?: string;
}

interface ExitWithItems extends Exit {
  beneficiary_id?: number;
  beneficiary_name: string;
  items: ExitItem[];
}

interface DatabaseAPI {
  getSettings: () => Promise<Settings>;
  updateSettings: (settings: Settings) => Promise<Settings>;
  createClassification: (classification: Omit<Classification, 'id'>) => Promise<Classification>;
  getClassifications: () => Promise<Classification[]>;
  deleteClassification: (id: number) => Promise<void>;
  createProduct: (product: Omit<Product, 'id'>) => Promise<Product>;
  getProducts: () => Promise<Product[]>;
  deleteProduct: (id: number) => Promise<void>;
  createBeneficiary: (beneficiary: Omit<Beneficiary, 'id'>) => Promise<Beneficiary>;
  getBeneficiaries: () => Promise<Beneficiary[]>;
  deleteBeneficiary: (id: number) => Promise<void>;
  createEntry: (entry: Omit<Entry, 'id'>, items: { product_id: number; quantity: number }[]) => Promise<Entry>;
  getEntries: () => Promise<EntryWithItems[]>;
  deleteEntry: (id: number) => Promise<void>;
  createExit: (exit: Omit<Exit, 'id'>, items: { product_id: number; quantity: number }[]) => Promise<Exit>;
  getExits: () => Promise<ExitWithItems[]>;
  deleteExit: (id: number) => Promise<void>;
  getStock: () => Promise<StockItem[]>;
  generateExitPDF: (exit: ExitWithItems) => Promise<void>;
  generateStockPDF: (stock: StockItem[]) => Promise<void>;
  generateReportPDF: (startDate: string, endDate: string, data?: any) => Promise<void>;
  generateReportExcel: (startDate: string, endDate: string, data?: any) => Promise<void>;
}

interface Window {
  database: DatabaseAPI;
}