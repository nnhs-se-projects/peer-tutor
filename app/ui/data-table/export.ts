// Export tables as a tab-separated .txt file or an .xlsx spreadsheet, as the legacy
// tableExport.js did. exceljs is only loaded when someone exports a spreadsheet.

export type ExportSheet = { sheetName: string; headers: string[]; rows: (string | number)[][] };

// "tutors" -> "tutors_20270112_093015.txt"
export function timestampedFileName(baseName: string, extension: 'txt' | 'xlsx'): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const safe = baseName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'export';
  return `${safe}_${stamp}.${extension}`;
}

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Each sheet becomes a titled, tab-separated block; blocks are separated by a blank line.
export function exportToTextFile(baseName: string, sheets: ExportSheet[]) {
  const blocks = sheets.map((sheet) =>
    [...(sheets.length > 1 ? [sheet.sheetName] : []), sheet.headers.join('\t'), ...sheet.rows.map((row) => row.join('\t'))].join('\n'),
  );
  download(new Blob([blocks.join('\n\n')], { type: 'text/plain' }), timestampedFileName(baseName, 'txt'));
}

// One worksheet per sheet, styled like legacy: a blue bold header row that stays in view,
// thin borders, banded rows, column widths from the content (up to 45), and filters.
export async function exportToSpreadsheet(baseName: string, sheets: ExportSheet[]) {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.sheetName.slice(0, 31) || 'Sheet1');
    worksheet.addRow(sheet.headers);
    sheet.rows.forEach((row) => worksheet.addRow(row));
    worksheet.views = [{ state: 'frozen', ySplit: 1 }];
    const header = worksheet.getRow(1);
    header.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1976D2' } };
    header.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    const border = { style: 'thin' as const, color: { argb: 'FFB0BEC5' } };
    worksheet.eachRow((row, rowNumber) => {
      row.eachCell((cell) => {
        cell.border = { top: border, left: border, bottom: border, right: border };
        cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
        if (rowNumber > 1 && rowNumber % 2 === 0) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F8FD' } };
        }
      });
    });
    worksheet.columns = sheet.headers.map((headerText, i) => ({
      width: Math.min(45, Math.max(10, ...[headerText, ...sheet.rows.map((row) => String(row[i] ?? ''))].map((text) => text.length + 2))),
    }));
    if (sheet.headers.length > 0) {
      worksheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.headers.length } };
    }
  }
  const buffer = await workbook.xlsx.writeBuffer();
  download(
    new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    timestampedFileName(baseName, 'xlsx'),
  );
}
