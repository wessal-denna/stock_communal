// ipcHandlers.ts
import { ipcMain, dialog, app } from 'electron';
import * as db from './db';
import path from 'path';
import { generateExitPDF } from './pdf';
import { generateReportPDF, generateReportExcel } from './reports';
import { generateStockPDF } from '../main/pdf';

export function registerIpcHandlers() {

  // =========================
  // SETTINGS
  // =========================
  ipcMain.handle('settings:get', async () => db.getSettings());
  ipcMain.handle('settings:update', async (_event, settings: db.Settings) => db.updateSettings(settings));

  // =========================
  // CLASSIFICATIONS
  // =========================
  ipcMain.handle('classifications:create', async (_event, classification) => db.createClassification(classification));
  ipcMain.handle('classifications:get-all', async () => db.getClassifications());
  ipcMain.handle('classifications:delete', async (_event, id) => db.deleteClassification(id));

  // =========================
  // PRODUCTS
  // =========================
  ipcMain.handle('products:create', async (_event, product) => db.createProduct(product));
  ipcMain.handle('products:get-all', async () => db.getProducts());
  ipcMain.handle('products:delete', async (_event, id) => db.deleteProduct(id));

  // =========================
  // BENEFICIARIES
  // =========================
  ipcMain.handle('beneficiaries:create', async (_event, beneficiary) => db.createBeneficiary(beneficiary));
  ipcMain.handle('beneficiaries:get-all', async () => db.getBeneficiaries());
  ipcMain.handle('beneficiaries:delete', async (_event, id) => db.deleteBeneficiary(id));

  // =========================
  // ENTRIES (sécurisé)
  // =========================
  ipcMain.handle('entries:create', async (_event, entry, items) => {
    for (const item of items) {
      if (item.quantity <= 0) {
        throw new Error('Quantité invalide');
      }
    }

    return db.createEntry(entry, items);
  });

  ipcMain.handle('entries:get-all', async () => db.getEntries());
  ipcMain.handle('entries:delete', async (_event, id) => db.deleteEntry(id));

  // =========================
  // EXITS (🔥 FIX PRINCIPAL)
  // =========================
  ipcMain.handle('exits:create', async (_event, exit, items) => {

    // 🔥 récupérer stock actuel
    const stock = await db.getStock();

    for (const item of items) {
      if (item.quantity <= 0) {
        throw new Error('Quantité invalide');
      }

      const stockItem = stock.find(s => s.id === item.product_id);
      const available = stockItem ? stockItem.quantity : 0;

      if (item.quantity > available) {
        throw new Error(
          `Stock insuffisant pour ${stockItem?.name || 'produit'} (disponible: ${available})`
        );
      }
    }

    return db.createExit(exit, items);
  });

  ipcMain.handle('exits:get-all', async () => db.getExits());
  ipcMain.handle('exits:delete', async (_event, id) => db.deleteExit(id));

  // =========================
  // STOCK
  // =========================
  ipcMain.handle('stock:get', async () => db.getStock());

  // =========================
  // PDF EXIT
  // =========================
  ipcMain.handle('exits:generate-pdf', async (_event, exit) => {
    try {
      const settings = await db.getSettings();

      const savePath = dialog.showSaveDialogSync({
        title: 'Enregistrer le bon de sortie',
        defaultPath: path.join(app.getPath('documents'), `bon-sortie-${exit.id}.pdf`),
        filters: [{ name: 'PDF', extensions: ['pdf'] }]
      });

      if (!savePath) return false;

      await generateExitPDF(settings?.commune_name || 'Commune', exit, savePath);

      return true;
    } catch (error) {
      console.error('PDF EXIT ERROR:', error);
      throw error;
    }
  });

  // =========================
  // STOCK PDF
  // =========================
  ipcMain.handle('stock:generate-pdf', async (_event, stock) => {
    try {
      const savePath = dialog.showSaveDialogSync({
        title: 'Enregistrer l’état du stock',
        defaultPath: path.join(
          app.getPath('documents'),
          `stock-${new Date().toISOString().split('T')[0]}.pdf`
        ),
        filters: [{ name: 'PDF', extensions: ['pdf'] }],
      });

      if (!savePath) return false;

      await generateStockPDF(stock, savePath);

      return true;
    } catch (error) {
      console.error('PDF STOCK ERROR:', error);
      throw error;
    }
  });

  // =========================
  // REPORT PDF
  // =========================
  ipcMain.handle('reports:generate-pdf', async (_event, startDate, endDate) => {
    try {
      const settings = await db.getSettings();

      const data = {
        entries: db.getEntries().filter(e => e.date_entree >= startDate && e.date_entree <= endDate),
        exits: db.getExits().filter(e => e.date_sortie >= startDate && e.date_sortie <= endDate)
      };

      const savePath = dialog.showSaveDialogSync({
        title: 'Enregistrer le rapport PDF',
        defaultPath: path.join(app.getPath('documents'), `rapport-${startDate}-${endDate}.pdf`),
        filters: [{ name: 'PDF', extensions: ['pdf'] }]
      });

      if (!savePath) return false;

      await generateReportPDF(settings?.commune_name || 'Commune', startDate, endDate, data, savePath);

      return true;
    } catch (error) {
      console.error('REPORT PDF ERROR:', error);
      throw error;
    }
  });

  // =========================
  // REPORT EXCEL
  // =========================
  ipcMain.handle('reports:generate-excel', async (_event, startDate, endDate) => {
    try {
      const data = {
        entries: db.getEntries().filter(e => e.date_entree >= startDate && e.date_entree <= endDate),
        exits: db.getExits().filter(e => e.date_sortie >= startDate && e.date_sortie <= endDate)
      };

      const savePath = dialog.showSaveDialogSync({
        title: 'Enregistrer le rapport Excel',
        defaultPath: path.join(app.getPath('documents'), `rapport-${startDate}-${endDate}.xlsx`),
        filters: [{ name: 'Excel', extensions: ['xlsx'] }]
      });

      if (!savePath) return false;

      await generateReportExcel(startDate, endDate, data, savePath);

      return true;
    } catch (error) {
      console.error('EXCEL ERROR:', error);
      throw error;
    }
  });
}