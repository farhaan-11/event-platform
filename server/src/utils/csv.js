// Turns rows of values into CSV text that Excel and Google Sheets open correctly (SPEC §3 CSV).

// A spreadsheet runs a cell that starts with one of these as a formula,
// e.g. a name like "=HYPERLINK(...)". Tab and carriage return can do the same in some apps.
const FORMULA_START_CHARACTERS = ["=", "+", "-", "@", "\t", "\r"];

// Excel reads a file as UTF-8 (so Hindi names show correctly) only if it starts with this mark (BOM).
const UTF8_BOM = "﻿";

// Windows-style line ends, which every spreadsheet app reads.
const LINE_END = "\r\n";

// One value → text. Checkbox answers are a list, so we join them with "; ".
function valueToText(value) {
  if (value === null || value === undefined) {
    return "";
  }
  if (Array.isArray(value)) {
    return value.join("; ");
  }
  return String(value);
}

// We put a ' in front, so the spreadsheet shows the text and never runs it.
function guardAgainstFormula(text) {
  if (text.length === 0) {
    return text;
  }
  const firstCharacter = text[0];
  if (FORMULA_START_CHARACTERS.includes(firstCharacter)) {
    return `'${text}`;
  }
  return text;
}

// We wrap every cell in quotes and double any quote inside.
// Then commas, quotes and new lines inside a cell can never break the columns.
// Example: Amit "AK" Kumar → "Amit ""AK"" Kumar"
export function toCsvCell(value) {
  const text = guardAgainstFormula(valueToText(value));
  const escapedText = text.replace(/"/g, '""');
  return `"${escapedText}"`;
}

function toCsvLine(cells) {
  const csvCells = [];
  for (const cell of cells) {
    csvCells.push(toCsvCell(cell));
  }
  return csvCells.join(",");
}

// rows = [[header cells], [row 1 cells], ...] → the whole file as text.
export function buildCsv(rows) {
  const lines = [];
  for (const row of rows) {
    lines.push(toCsvLine(row));
  }
  return UTF8_BOM + lines.join(LINE_END) + LINE_END;
}
