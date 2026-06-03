// preload.ts
import { contextBridge, ipcRenderer } from 'electron';

// Custom API for the renderer process
const databaseApi = {
  // Settings
  getSettings: () => ipcRenderer.invoke('settings:get'),
  updateSettings: (settings: any) => ipcRenderer.invoke('settings:update', settings),

  // Classifications
  createClassification: (classification: any) => ipcRenderer.invoke('classifications:create', classification),
  getClassifications: () => ipcRenderer.invoke('classifications:get-all'),
  deleteClassification: (id: number) => ipcRenderer.invoke('classifications:delete', id),

  // Products
  createProduct: (product: any) => ipcRenderer.invoke('products:create', product),
  getProducts: () => ipcRenderer.invoke('products:get-all'),
  deleteProduct: (id: number) => ipcRenderer.invoke('products:delete', id),

  // Beneficiaries
  createBeneficiary: (beneficiary: any) => ipcRenderer.invoke('beneficiaries:create', beneficiary),
  getBeneficiaries: () => ipcRenderer.invoke('beneficiaries:get-all'),
  deleteBeneficiary: (id: number) => ipcRenderer.invoke('beneficiaries:delete', id),

  // Entries
  createEntry: (entry: any, items: any[]) => ipcRenderer.invoke('entries:create', entry, items),
  getEntries: () => ipcRenderer.invoke('entries:get-all'),
  deleteEntry: (id: number) => ipcRenderer.invoke('entries:delete', id),

  // Exits
  createExit: (exit: any, items: any[]) => ipcRenderer.invoke('exits:create', exit, items),
  getExits: () => ipcRenderer.invoke('exits:get-all'),
  deleteExit: (id: number) => ipcRenderer.invoke('exits:delete', id),

  // Stock
  getStock: () => ipcRenderer.invoke('stock:get'),

  // PDF
  generateExitPDF: (exit: any) => ipcRenderer.invoke('exits:generate-pdf', exit),
  generateStockPDF: (stock: any[]) => ipcRenderer.invoke('stock:generate-pdf', stock),

  // Reports
  generateReportPDF: (startDate: string, endDate: string, data?: any) =>
    ipcRenderer.invoke('reports:generate-pdf', startDate, endDate, data),
  generateReportExcel: (startDate: string, endDate: string, data?: any) =>
    ipcRenderer.invoke('reports:generate-excel', startDate, endDate, data),
};

// Expose API to renderer
contextBridge.exposeInMainWorld('database', databaseApi);