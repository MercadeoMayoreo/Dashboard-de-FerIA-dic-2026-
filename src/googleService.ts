/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FerIASurveyRow, ParticipationMode } from "./data";

export const normalizeText = (value: string): string => {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

export const normalizeCompact = (value: string): string => {
  return normalizeText(value).replace(/\s+/g, "");
};

export const classifyParticipationMode = (rawVal: string): ParticipationMode => {
  const norm = normalizeText(rawVal).replace(/\.+$/, "");
  const hasAsisti = norm.includes("asisti");
  const hasExpuse = norm.includes("expuse") || norm.includes("expos");
  const isNoParticipe =
    norm.includes("no participe") ||
    norm.includes("no asist") ||
    norm.startsWith("no ");

  if (isNoParticipe && !hasExpuse) return "no_participe";
  if (hasAsisti && hasExpuse) return "ambos";
  if (hasExpuse) return "expuse";
  return "asisti";
};

export const extractSpreadsheetId = (urlOrId: string): string => {
  const trimmed = (urlOrId || "").trim();
  if (!trimmed) return "";
  if (!trimmed.includes("/") && trimmed.length > 15) return trimmed;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match && match[1] ? match[1] : trimmed;
};

export const getQuestionValue = (
  row: FerIASurveyRow,
  fragment: string
): string => {
  const targetCompact = normalizeCompact(fragment);
  if (!targetCompact) return "";

  for (const [key, val] of Object.entries(row.raw || {})) {
    const cleanVal = String(val ?? "").trim();
    if (!cleanVal) continue;
    if (normalizeCompact(key).includes(targetCompact)) {
      return cleanVal;
    }
  }
  return "";
};

export const parseSheetData = (values: any[][]): FerIASurveyRow[] => {
  if (!values || values.length === 0) return [];

  const rawHeaders = values[0].map(
    (h, idx) => String(h ?? "").trim() || `Columna_${idx + 1}`
  );
  const compactHeaders = rawHeaders.map((h) => normalizeCompact(h));

  const findCol = (predicate: (h: string) => boolean): number =>
    compactHeaders.findIndex(predicate);

  const colIndex = {
    submissionId: findCol(
      (h) => h.includes("submissionid") || h === "id" || h.includes("idenvio")
    ),
    respondentId: findCol((h) => h.includes("respondentid")),
    submittedAt: findCol(
      (h) =>
        h.includes("submittedat") ||
        h.includes("fecha") ||
        h.includes("timestamp") ||
        h.includes("marca")
    ),
    correo: findCol(
      (h) => h.includes("correo") || h.includes("email") || h.includes("corporativo")
    ),
    participacion: findCol(
      (h) => h.includes("comoparticipaste") || h.includes("participaste")
    ),
    presentarProxima: findCol(
      (h) => h === "4tegustariapresentarunainiciativaenunaproximaedicion" || h === "tegustariapresentarunainiciativaenunaproximaedicion"
    ),
    comoDesarrollar: findCol(
      (h) =>
        h.includes("comotegustariaquesedesarrollaran") ||
        h.includes("desarrollaranlasproximas")
    ),
    sugerencia: findCol(
      (h) => h.includes("sugerencianosdariasparamejorarlasproximasediciones")
    )
  };

  const rows: FerIASurveyRow[] = [];

  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r || r.length === 0) continue;

    const raw: Record<string, string> = {};
    let hasContent = false;

    for (let c = 0; c < rawHeaders.length; c++) {
      const cell = c < r.length ? String(r[c] ?? "").trim() : "";
      if (cell !== "") hasContent = true;
      raw[rawHeaders[c]] = cell;
    }

    if (!hasContent) continue;

    const getAt = (idx: number, fallback: number): string => {
      if (idx !== -1 && idx < r.length) return String(r[idx] ?? "").trim();
      if (fallback >= 0 && fallback < r.length) return String(r[fallback] ?? "").trim();
      return "";
    };

    const submissionId = getAt(colIndex.submissionId, 0) || `SUB-${i}`;
    const respondentId = getAt(colIndex.respondentId, 1) || "";
    const submittedAt = getAt(colIndex.submittedAt, 2) || "-";
    const correo = getAt(colIndex.correo, 3) || "";
    const participacionRaw = getAt(colIndex.participacion, 4) || "Sin especificar";
    if (!["asisti", "expuse", "asisti y expuse", "no participe"].includes(normalizeText(participacionRaw))) continue;
    const mode = classifyParticipationMode(participacionRaw);

    const draft: FerIASurveyRow = {
      rowIndex: i,
      submissionId,
      respondentId,
      submittedAt,
      correo,
      participacionRaw,
      mode,
      presentarProximaEdicion: "",
      comoDesarrollarProximas: "",
      sugerenciaMejora: "",
      raw
    };

    const presentarProximaEdicion =
      getAt(colIndex.presentarProxima, -1);
    const comoDesarrollarProximas =
      getAt(colIndex.comoDesarrollar, -1) ||
      getQuestionValue(draft, "desarrollaran las próximas ediciones");
    const sugerenciaMejora =
      getAt(colIndex.sugerencia, -1);

    rows.push({
      ...draft,
      presentarProximaEdicion,
      comoDesarrollarProximas,
      sugerenciaMejora
    });
  }

  return rows;
};

export const parseCSV = (csvText: string): string[][] => {
  const result: string[][] = [];
  let row: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      row.push(current);
      current = "";
    } else if ((ch === "\r" || ch === "\n") && !inQuotes) {
      if (ch === "\r" && next === "\n") i++;
      row.push(current);
      result.push(row);
      row = [];
      current = "";
    } else {
      current += ch;
    }
  }
  if (row.length > 0 || current !== "") {
    row.push(current);
    result.push(row);
  }
  return result;
};

export const fetchPublicGoogleSheet = async (
  spreadsheetId: string,
  range: string = ""
): Promise<FerIASurveyRow[]> => {
  const sheetName = range ? range.split("!")[0].trim() : "";
  const urls: string[] = [];

  if (sheetName) {
    urls.push(
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}&range=A:ZZ`
    );
    urls.push(
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`
    );
  }
  urls.push(
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&range=A:ZZ`
  );
  urls.push(
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv`
  );
  urls.push(
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv`
  );

  let lastError: unknown = null;
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const text = await res.text();
      if (!text || text.trim().startsWith("<!DOCTYPE html") || text.includes("<html")) {
        continue;
      }
      const parsed = parseSheetData(parseCSV(text));
      if (parsed.length > 0) return parsed;
    } catch (err) {
      lastError = err;
    }
  }

  throw (
    lastError ||
    new Error(
      "No se pudo leer la hoja pública. Verifique que esté compartida como 'Cualquier persona con el enlace puede ver'."
    )
  );
};
