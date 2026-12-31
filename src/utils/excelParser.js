import * as XLSX from "xlsx";

const STORAGE_KEY = "uploadedExcelData";

const FIELD_ALIASES = {
  partCode: [
    "partcode",
    "manufacturerpartnumber",
    "mfgpartnumber",
    "mfrpartnumber",
    "mfgpartno",
    "mfrpartno",
    "digikeypartnumber",
    "dkpartnumber",
    "partnumber",
    "partno",
    "partnum",
    "mpn",
    "sku",
    "itemcode",
    "itemno",
    "itemnumber",
    "catalogno",
    "componentcode",
    "pn",
    "code",
  ],
  partName: [
    "partname",
    "itemname",
    "componentname",
    "productname",
    "partdescription",
    "itemdescription",
    "description",
    "desc",
    "name",
    "title",
    "component",
    "product",
    "item",
  ],
  quantity: [
    "quantity",
    "orderquantity",
    "reqquantity",
    "requiredquantity",
    "bomquantity",
    "orderqty",
    "reqqty",
    "requiredqty",
    "bomqty",
    "qty",
    "count",
    "pcs",
    "pieces",
    "units",
    "stock",
    "amount",
    "nos",
  ],
};

function normalizeHeader(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function findMatchingHeader(headers, field, used = new Set()) {
  const aliases = FIELD_ALIASES[field] || [];
  const candidates = headers.filter((h) => h && !used.has(h)).map((h) => ({ raw: h, norm: normalizeHeader(h) }));

  // Exact normalized match first
  for (const alias of aliases) {
    const match = candidates.find((c) => c.norm === alias);
    if (match) return match.raw;
  }

  // Fallback partial match (e.g. "Qty (Pcs)" or "Mfr. Part # (MPN)")
  for (const alias of aliases) {
    if (alias.length < 3) continue;
    const match = candidates.find((c) => c.norm.includes(alias));
    if (match) return match.raw;
  }

  return "";
}

function detectHeaderRowIndex(matrix) {
  let bestIndex = 0;
  let bestScore = -1;
  const maxScan = Math.min(matrix.length, 15);

  for (let i = 0; i < maxScan; i++) {
    const cells = (matrix[i] || []).map((c) => String(c ?? "").trim()).filter(Boolean);
    if (!cells.length) continue;

    let score = 0;
    const used = new Set();
    for (const field of ["partCode", "partName", "quantity"]) {
      const matched = findMatchingHeader(cells, field, used);
      if (matched) {
        score += 10;
        used.add(matched);
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }

  return bestIndex;
}

export async function parseExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error("The uploaded Excel file has no sheets.");
  }

  const worksheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: "" });
  if (!matrix.length) {
    throw new Error("The selected sheet is empty.");
  }

  const headerIdx = detectHeaderRowIndex(matrix);
  const headers = (matrix[headerIdx] || []).map((cell, i) => String(cell ?? "").trim() || `Column ${i + 1}`);

  const used = new Set();
  const partCodeHeader = findMatchingHeader(headers, "partCode", used);
  if (partCodeHeader) used.add(partCodeHeader);

  const partNameHeader = findMatchingHeader(headers, "partName", used);
  if (partNameHeader) used.add(partNameHeader);

  const quantityHeader = findMatchingHeader(headers, "quantity", used);
  if (quantityHeader) used.add(quantityHeader);

  const codeIdx = headers.indexOf(partCodeHeader);
  const nameIdx = headers.indexOf(partNameHeader);
  const qtyIdx = headers.indexOf(quantityHeader);

  const rows = [];
  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const rowArr = matrix[r] || [];
    const partCode = codeIdx >= 0 ? String(rowArr[codeIdx] ?? "").trim() : "";
    const partName = nameIdx >= 0 ? String(rowArr[nameIdx] ?? "").trim() : "";
    const quantity = qtyIdx >= 0 ? String(rowArr[qtyIdx] ?? "").trim() : "";

    if (!partCode && !partName && !quantity) continue;

    rows.push({ partCode, partName, quantity });
  }

  const payload = {
    fileName: file.name,
    sheetName,
    uploadedAt: new Date().toISOString(),
    matchedHeaders: {
      partCode: partCodeHeader || null,
      partName: partNameHeader || null,
      quantity: quantityHeader || null,
    },
    rows,
  };

  saveUploadedExcel(payload);
  return payload;
}

export function saveUploadedExcel(payload) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn("Could not save Excel data to localStorage:", err);
  }
}

export function loadUploadedExcel() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearUploadedExcel() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
