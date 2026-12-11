
const FORMULA_START_CHARACTERS = ["=", "+", "-", "@", "\t", "\r"];


const UTF8_BOM = "﻿";

// Windows-style line ends, which every spreadsheet app reads.
const LINE_END = "\r\n";

// checkbox answers are a list, joined with "; "
function valueToText(value) {
  if (value === null || value === undefined) {
    return "";
  }
  if (Array.isArray(value)) {
    return value.join("; ");
  }
  return String(value);
}

// put a ' in front, so the spreadsheet shows the text and never runs it.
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
