// Turns rows of values into a nicely formatted Excel file (.xlsx) for the participant export.
// Same rows as the CSV, but here we can set colors, fonts and column widths.

import ExcelJS from "exceljs";

const FONT_NAME = "Calibri";
const HEADER_BACKGROUND = "FF4F46E5"; // indigo, the same color family as the app
const HEADER_TEXT = "FFFFFFFF";
const EVEN_ROW_BACKGROUND = "FFF5F7FF";
const BORDER_COLOR = "FFD9DCE8";

const MIN_COLUMN_WIDTH = 14;
const MAX_COLUMN_WIDTH = 45;
const HEADER_ROW_HEIGHT = 26;

// Checkbox answers are a list, so we join them with "; " (same as the CSV).
function valueToText(value) {
  if (value === null || value === undefined) {
    return "";
  }
  if (Array.isArray(value)) {
    return value.join("; ");
  }
  return String(value);
}

const thinBorder = { style: "thin", color: { argb: BORDER_COLOR } };
const allBorders = { top: thinBorder, left: thinBorder, bottom: thinBorder, right: thinBorder };

// We make each column as wide as its longest text, but never too small or too big.
function getColumnWidth(rows, columnIndex) {
  let longestTextLength = 0;
  for (const row of rows) {
    const textLength = valueToText(row[columnIndex]).length;
    if (textLength > longestTextLength) {
      longestTextLength = textLength;
    }
  }
  const width = longestTextLength + 4; // + 4 gives a little gap on the sides
  return Math.min(Math.max(width, MIN_COLUMN_WIDTH), MAX_COLUMN_WIDTH);
}

function styleHeaderRow(sheet) {
  const headerRow = sheet.getRow(1);
  headerRow.height = HEADER_ROW_HEIGHT;
  headerRow.eachCell((cell) => {
    cell.font = { name: FONT_NAME, size: 12, bold: true, color: { argb: HEADER_TEXT } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_BACKGROUND } };
    cell.alignment = { vertical: "middle", horizontal: "left", indent: 1, wrapText: true };
    cell.border = allBorders;
  });
}

function styleBodyRows(sheet) {
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) {
      return;
    }
    const isEvenRow = rowNumber % 2 === 0;
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.font = { name: FONT_NAME, size: 11 };
      cell.alignment = { vertical: "middle", horizontal: "left", indent: 1, wrapText: true };
      cell.border = allBorders;
      if (isEvenRow) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: EVEN_ROW_BACKGROUND } };
      }
    });
  });
}

// rows = [[header cells], [row 1 cells], ...] → the whole file as a Buffer.
export async function buildExcelFile(rows) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Participants");

  // We always save every cell as a plain text string. So a phone like 7390000000 never
  // becomes 7.39E+09, and a text like "=1+1" is shown as text and never runs as a formula.
  for (const row of rows) {
    const textCells = [];
    for (const value of row) {
      textCells.push(valueToText(value));
    }
    sheet.addRow(textCells);
  }

  const headerRow = rows[0];
  for (let columnIndex = 0; columnIndex < headerRow.length; columnIndex++) {
    sheet.getColumn(columnIndex + 1).width = getColumnWidth(rows, columnIndex);
  }

  styleHeaderRow(sheet);
  styleBodyRows(sheet);

  // The heading stays visible when the organizer scrolls down, and every column gets a filter arrow.
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: headerRow.length },
  };

  return workbook.xlsx.writeBuffer();
}
