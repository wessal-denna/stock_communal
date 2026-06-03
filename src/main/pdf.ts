import PDFDocument from 'pdfkit';
import fs from 'fs';
import { shell } from 'electron';

// =======================
// 📄 BON DE SORTIE PDF
// =======================
export async function generateExitPDF(
  communeName: string,
  exit: any,
  filePath: string
) {
  return new Promise<void>((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // ===== HEADER =====
      doc.fillColor('#000');
      doc.fontSize(18).font('Helvetica-Bold')
        .text(`COMMUNE DE ${communeName.toUpperCase()}`, { align: 'center' });

      doc.moveDown(0.5);
      doc.fontSize(14)
        .text('BON DE SORTIE DE STOCK', { align: 'center' });

      doc.moveDown(0.5);
      doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();

      // ===== INFOS =====
      doc.moveDown(1.5).fontSize(11).font('Helvetica');
      doc.text(`Date de sortie : ${exit.date_sortie}`);
      doc.text(`Bénéficiaire : ${exit.beneficiary_name}`);
      doc.moveDown(1);

      // ===== TABLE =====
      const startX = 40;
      let y = doc.y;
      const rowHeight = 25;
      const colWidths = [300, 200];
      const tableWidth = colWidths.reduce((a, b) => a + b, 0);

      // HEADER
      doc.rect(startX, y, tableWidth, rowHeight).fill('#eeeeee');
      doc.fillColor('black').font('Helvetica-Bold');

      const headers = ['Produit', 'Quantité'];

      let x = startX;
      headers.forEach((h, i) => {
        doc.text(h, x + 5, y + 7, { width: colWidths[i] - 10 });
        doc.rect(x, y, colWidths[i], rowHeight).stroke();
        x += colWidths[i];
      });

      y += rowHeight;
      doc.font('Helvetica');

      // ITEMS
      exit.items.forEach((item: any, index: number) => {
        x = startX;

        // background alterné
        if (index % 2 === 0) {
          doc.rect(startX, y, tableWidth, rowHeight).fill('#f9f9f9');
        }

        doc.fillColor('black');

        const quantityText = `${item.quantity} ${item.unite || ''}`;

        doc.text(item.product_name, x + 5, y + 7, { width: colWidths[0] - 10 });
        doc.rect(x, y, colWidths[0], rowHeight).stroke();
        x += colWidths[0];

        doc.text(quantityText, x + 5, y + 7, { width: colWidths[1] - 10 });
        doc.rect(x, y, colWidths[1], rowHeight).stroke();

        y += rowHeight;
      });

      // ===== FOOTER FIXE =====
      const pageHeight = doc.page.height;
      const margin = doc.page.margins.bottom;
      const footerY = pageHeight - margin - 80;

      // gauche
      doc.fontSize(10).font('Helvetica-Bold')
        .text(`Fait le : ${new Date().toLocaleDateString()}`, 40, footerY);

      // droite
      const boxWidth = 200;
      const boxHeight = 80;
      const boxX = doc.page.width - boxWidth - 40;

      doc.fontSize(10).font('Helvetica-Bold')
        .text('Signature du bénéficiaire :', boxX, footerY - 15, {
          width: boxWidth,
          align: 'left'
        });

      doc.rect(boxX, footerY, boxWidth, boxHeight).stroke();

      doc.end();

      stream.on('finish', () => {
        shell.openPath(filePath);
        resolve();
      });

      stream.on('error', reject);

    } catch (error) {
      console.error('PDF ERROR:', error);
      reject(error);
    }
  });
}

// =======================
// 📄 STOCK PDF
// =======================
export async function generateStockPDF(
  stock: { name: string; classification_name: string; quantity: number; unite?: string }[],
  filePath: string
) {
  return new Promise<void>((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40 });
      const stream = fs.createWriteStream(filePath);
      doc.pipe(stream);

      // ===== HEADER =====
      doc
        .fontSize(18)
        .font('Helvetica-Bold')
        .text('ÉTAT DU STOCK', { align: 'center' });

      doc.moveDown(1);

      const startX = 40;
      let y = doc.y;
      const colWidths = [150, 200, 100, 100];
      const headers = ['Produit', 'Classification', 'Quantité', 'État'];
      const padding = 5;

      // ===== ROW FUNCTION =====
      const drawRow = (row: string[], y: number, isHeader = false) => {
        let x = startX;

        let maxHeight = 0;
        row.forEach((text, i) => {
          const h = doc.heightOfString(text, {
            width: colWidths[i] - padding * 2,
          });
          if (h > maxHeight) maxHeight = h;
        });

        const rowHeight = isHeader ? 25 : maxHeight + padding * 2;

        // ✅ CHECK AVANT DEPASSEMENT
        if (y + rowHeight > doc.page.height - doc.page.margins.bottom - 40) {
          doc.addPage();
          y = doc.page.margins.top;
        }

        row.forEach((text, i) => {
          if (isHeader) {
            doc.rect(x, y, colWidths[i], rowHeight).fill('#eeeeee');
          }

          doc.rect(x, y, colWidths[i], rowHeight).stroke();

          doc
            .fillColor('black')
            .font(isHeader ? 'Helvetica-Bold' : 'Helvetica')
            .fontSize(10)
            .text(text, x + padding, y + padding, {
              width: colWidths[i] - padding * 2,
            });

          x += colWidths[i];
        });

        return rowHeight;
      };

      // ===== HEADER TABLE =====
      y += drawRow(headers, y, true);

      // ===== ITEMS =====
      stock.forEach((item) => {
        let status = 'En stock';
        if (item.quantity <= 0) status = 'Hors stock';
        else if (item.quantity < 5) status = 'Stock faible';

        const row = [
          item.name,
          item.classification_name,
          `${item.quantity} ${item.unite || ''}`,
          status,
        ];

        y += drawRow(row, y);
      });

      // ===== FOOTER (FIX FINAL) =====
      const safeBottom = doc.page.height - doc.page.margins.bottom;

      // ⚠️ IMPORTANT : ne pas dépasser la zone
      const footerY = Math.min(
        safeBottom - 15,
        doc.y + 20 // reste proche du tableau si possible
      );

      doc
        .fontSize(10)
        .font('Helvetica-Bold')
        .text(`Fait le : ${new Date().toLocaleDateString()}`, 40, footerY);

      doc.end();

      stream.on('finish', () => {
        shell.openPath(filePath);
        resolve();
      });

      stream.on('error', reject);

    } catch (error) {
      console.error('PDF ERROR:', error);
      reject(error);
    }
  });
}