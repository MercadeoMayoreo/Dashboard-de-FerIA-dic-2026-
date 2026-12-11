/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
  signOut
} from "firebase/auth";
import firebaseConfig from "../firebase-applet-config.json";
import { FerIASurveyRow } from "./data";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.addScope("https://www.googleapis.com/auth/spreadsheets.readonly");

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess: (user: User, token: string) => void,
  onAuthFailure: () => void
) => {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error("Failed to get Google Sheets API access token from authentication.");
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error("Authentication Error:", error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const logoutUser = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

export const extractSpreadsheetId = (urlOrId: string): string => {
  const trimmed = (urlOrId || "").trim();
  if (!trimmed) return "";
  if (!trimmed.includes("/") && trimmed.length > 15) {
    return trimmed;
  }
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed;
};

const normalizeHeader = (header: string): string => {
  return (header || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
};

export const getQuestionValue = (row: FerIASurveyRow, fragment: string): string => {
  const target = normalizeHeader(fragment);
  if (!target) return "";
  for (const [key, val] of Object.entries(row.raw || {})) {
    if (normalizeHeader(key).includes(target) && String(val || "").trim() !== "") {
      return String(val).trim();
    }
  }
  return "";
};

export const parseSheetData = (values: any[][]): FerIASurveyRow[] => {
  if (!values || values.length === 0) return [];

  const rawHeaders = values[0].map((h, idx) => String(h || "").trim() || `Columna_${idx + 1}`);
  const normHeaders = rawHeaders.map((h) => normalizeHeader(h));

  const findCol = (predicate: (h: string) => boolean): number => {
    return normHeaders.findIndex(predicate);
  };

  const colIndex = {
    submissionId: findCol((h) => h.includes("submissionid") || h === "id" || h.includes("idenvio")),
    respondentId: findCol((h) => h.includes("respondentid")),
    submittedAt: findCol(
      (h) =>
        h.includes("submittedat") ||
        h.includes("fecha") ||
        h.includes("date") ||
        h.includes("timestamp") ||
        h.includes("marca")
    ),
    correo: findCol(
      (h) => h.includes("correo") || h.includes("email") || h.includes("corporativo")
    ),
    participacion: findCol(
      (h) => h.includes("comoparticipaste") || h.includes("participaste") || h.includes("feria")
    ),
    presentarProxima: findCol(
      (h) => h.includes("presentarunainiciativa") || h.includes("proximaedicion")
    ),
    comoDesarrollar: findCol(
      (h) =>
        h.includes("comotegustariaquesedesarrollaran") ||
        h.includes("desarrollaranlasproximas")
    ),
    sugerencia: findCol(
      (h) => h.includes("sugerencia") || h.includes("mejorarlasproximas")
    )
  };

  const parsed: FerIASurveyRow[] = [];

  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r || r.length === 0) continue;

    const raw: Record<string, string> = {};
    let hasAnyNonEmpty = false;

    for (let c = 0; c < rawHeaders.length; c++) {
      const cellVal = c < r.length ? String(r[c] ?? "").trim() : "";
      if (cellVal !== "") hasAnyNonEmpty = true;
      raw[rawHeaders[c]] = cellVal;
    }

    if (!hasAnyNonEmpty) continue;

    const getVal = (idx: number, fallbackCol: number): string => {
      if (idx !== -1 && idx < r.length) return String(r[idx] ?? "").trim();
      if (fallbackCol >= 0 && fallbackCol < r.length) return String(r[fallbackCol] ?? "").trim();
      return "";
    };

    const submissionId = getVal(colIndex.submissionId, 0) || `ROW-${i}`;
    const respondentId = getVal(colIndex.respondentId, 1) || "";
    const submittedAt = getVal(colIndex.submittedAt, 2) || "-";
    const correo = getVal(colIndex.correo, 3) || "";
    const participacion = getVal(colIndex.participacion, 4) || "Sin especificar";
    const presentarProximaEdicion =
      getVal(colIndex.presentarProxima, -1) ||
      getQuestionValue(
        {
          submissionId,
          respondentId,
          submittedAt,
          correo,
          participacion,
          presentarProximaEdicion: "",
          comoDesarrollarProximas: "",
          sugerenciaMejora: "",
          raw
        },
        "presentar una iniciativa"
      );
    const comoDesarrollarProximas =
      getVal(colIndex.comoDesarrollar, -1) ||
      getQuestionValue(
        {
          submissionId,
          respondentId,
          submittedAt,
          correo,
          participacion,
          presentarProximaEdicion: "",
          comoDesarrollarProximas: "",
          sugerenciaMejora: "",
          raw
        },
        "desarrollaran las próximas ediciones"
      );
    const sugerenciaMejora =
      getVal(colIndex.sugerencia, -1) ||
      getQuestionValue(
        {
          submissionId,
          respondentId,
          submittedAt,
          correo,
          participacion,
          presentarProximaEdicion: "",
          comoDesarrollarProximas: "",
          sugerenciaMejora: "",
          raw
        },
        "sugerencia nos darías"
      );

    parsed.push({
      submissionId,
      respondentId,
      submittedAt,
      correo,
      participacion,
      presentarProximaEdicion,
      comoDesarrollarProximas,
      sugerenciaMejora,
      raw
    });
  }

  return parsed;
};

export const fetchGoogleSheetData = async (
  spreadsheetId: string,
  range: string = "Respuestas de formulario 1!A:ZZ",
  token: string
): Promise<FerIASurveyRow[]> => {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`;

  try {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!res.ok) {
      if (res.status === 400 || res.status === 404) {
        const metadataUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`;
        const metaRes = await fetch(metadataUrl, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (metaRes.ok) {
          const metaData = await metaRes.json();
          const firstSheetTitle = metaData.sheets?.[0]?.properties?.title;
          if (firstSheetTitle) {
            const retryUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(firstSheetTitle + "!A:ZZ")}`;
            const retryRes = await fetch(retryUrl, {
              headers: { Authorization: `Bearer ${token}` }
            });
            if (retryRes.ok) {
              const data = await retryRes.json();
              return parseSheetData(data.values);
            }
          }
        }
      }
      const errData = await res.json().catch(() => ({}));
      throw new Error(
        errData?.error?.message || `Fallo al obtener datos de Google Sheets (Status ${res.status})`
      );
    }

    const data = await res.json();
    return parseSheetData(data.values);
  } catch (error) {
    console.error("Sheet read error:", error);
    throw error;
  }
};

export const parseCSV = (csvText: string): string[][] => {
  const result: string[][] = [];
  let row: string[] = [];
  let currentVal = "";
  let insideQuote = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      if (insideQuote && nextChar === '"') {
        currentVal += '"';
        i++;
      } else {
        insideQuote = !insideQuote;
      }
    } else if (char === "," && !insideQuote) {
      row.push(currentVal);
      currentVal = "";
    } else if ((char === "\r" || char === "\n") && !insideQuote) {
      if (char === "\r" && nextChar === "\n") {
        i++;
      }
      row.push(currentVal);
      result.push(row);
      row = [];
      currentVal = "";
    } else {
      currentVal += char;
    }
  }
  if (row.length > 0 || currentVal !== "") {
    row.push(currentVal);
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
      `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`
    );
  }
  urls.push(`https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv`);
  urls.push(`https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv`);

  let lastError: any = null;

  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        continue;
      }
      const csvText = await res.text();

      if (!csvText || csvText.trim().startsWith("<!DOCTYPE html") || csvText.includes("<html")) {
        continue;
      }

      const rows = parseCSV(csvText);
      const parsed = parseSheetData(rows);

      if (parsed && parsed.length > 0) {
        return parsed;
      }
    } catch (error) {
      console.warn(`Failed reading public spreadsheet from URL: ${url}`, error);
      lastError = error;
    }
  }

  throw (
    lastError ||
    new Error(
      "La planilla no parece ser pública o el nombre de pestaña es incorrecto. Asegúrese de que 'Cualquier persona con el enlace puede ver' esté activado."
    )
  );
};
