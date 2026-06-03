import PDFDocument from 'pdfkit';
import * as XLSX from 'xlsx';
import fs from 'fs';
import { shell } from 'electron';

// =======================
// 📄 PDF REPORT
// =======================
export async function generateReportPDF(
  communeName: string,
  startDate: string,
  endDate: string,
  data: any,
  filePath: string
) {
  return new Promise<void>((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 40 });
      const stream = fs.createWriteStream(filePath);

      doc.pipe(stream);

      // ===== HEADER =====
      doc.fillColor('#000');

      doc.fontSize(18)
        .font('Helvetica-Bold')
        .text(`COMMUNE DE ${communeName.toUpperCase()}`, {
          align: 'center',
        });

      doc.moveDown(0.5);

      doc.fontSize(14)
        .text(`MOUVEMENT DE STOCK`, { align: 'center' });

      doc.fontSize(10)
        .font('Helvetica')
        .text(`du ${startDate} au ${endDate}`, { align: 'center' });

      doc.moveDown();
      doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();

      // ===== TABLE FUNCTION =====
      const drawTable = (title: string, headers: string[], rows: string[][]) => {
        doc.moveDown(1.5);

        doc.font('Helvetica-Bold')
          .fontSize(12)
          .text(title, 40, doc.y);

        doc.moveDown(0.5);

        const startX = 40;
        let y = doc.y;
        const rowHeight = 22;
        const tableWidth = 500;

        const colWidths =
          headers.length === 3
            ? [120, 260, 120]
            : [100, 150, 150, 100];

        // HEADER
        doc.rect(startX, y, tableWidth, rowHeight).fill('#eeeeee');

        doc.fillColor('black')
          .font('Helvetica-Bold')
          .fontSize(10);

        headers.forEach((h, i) => {
          const x =
            startX + colWidths.slice(0, i).reduce((a, b) => a + b, 0);

          doc.text(h, x + 5, y + 6, {
            width: colWidths[i] - 10,
            align: 'left'
          });

          doc.rect(x, y, colWidths[i], rowHeight).stroke();
        });

        y += rowHeight;

        doc.font('Helvetica').fontSize(10);

        if (rows.length === 0) {
          doc.rect(startX, y, tableWidth, rowHeight).stroke();
          y += rowHeight;
        } else {
          rows.forEach((row, rowIndex) => {
            if (rowIndex % 2 === 0) {
              doc.rect(startX, y, tableWidth, rowHeight).fill('#f9f9f9');
            }

            doc.fillColor('black');

            let x = startX;

            row.forEach((cell, i) => {
              doc.text(cell, x + 5, y + 6, {
                width: colWidths[i] - 10,
                align: 'left'
              });

              doc.rect(x, y, colWidths[i], rowHeight).stroke();
              x += colWidths[i];
            });

            y += rowHeight;
          });
        }

        doc.y = y;
      };

      // ===== ENTRÉES =====
      const entriesRows: string[][] = [];

      data.entries.forEach((e: any) => {
        e.items.forEach((item: any) => {
          entriesRows.push([
            e.date_entree,
            item.product_name,
            item.quantity.toString(),
          ]);
        });
      });

      drawTable('ENTRÉES', ['Date', 'Produit', 'Quantité'], entriesRows);

      // ===== SORTIES =====
      const exitsRows: string[][] = [];

      data.exits.forEach((e: any) => {
        e.items.forEach((item: any) => {
          exitsRows.push([
            e.date_sortie,
            e.beneficiary_name,
            item.product_name,
            item.quantity.toString(),
          ]);
        });
      });

      drawTable(
        'SORTIES',
        ['Date', 'Bénéficiaire', 'Produit', 'Quantité'],
        exitsRows
      );

      // ===== FOOTER (SANS SIGNATURE) =====
      const footerY = 720;

      doc.fontSize(11)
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

// =======================
// 📊 EXCEL REPORT
// =======================
export async function generateReportExcel(
  _startDate: string,
  _endDate: string,
  data: any,
  filePath: string
) {
  try {
    const entriesData = data.entries.flatMap((e: any) =>
      e.items.map((item: any) => ({
        Date: e.date_entree,
        Bon: e.bon_commande,
        Produit: item.product_name,
        Quantite: item.quantity,
      }))
    );

    const exitsData = data.exits.flatMap((e: any) =>
      e.items.map((item: any) => ({
        Date: e.date_sortie,
        Beneficiaire: e.beneficiary_name,
        Produit: item.product_name,
        Quantite: item.quantity,
      }))
    );

    const wb = XLSX.utils.book_new();

    const wsEntries = XLSX.utils.json_to_sheet(entriesData);
    const wsExits = XLSX.utils.json_to_sheet(exitsData);

    XLSX.utils.book_append_sheet(wb, wsEntries, 'Entrées');
    XLSX.utils.book_append_sheet(wb, wsExits, 'Sorties');

    const buffer = XLSX.write(wb, {
      bookType: 'xlsx',
      type: 'buffer',
    });

    fs.writeFileSync(filePath, buffer);

    await shell.openPath(filePath);
  } catch (error) {
    console.error('EXCEL ERROR:', error);
    throw error;
  }
}