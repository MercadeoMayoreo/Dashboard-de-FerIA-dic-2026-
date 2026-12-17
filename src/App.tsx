/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import {
  SAMPLE_FERIA_DATA,
  FerIASurveyRow,
  NavPageId,
  ParticipationMode
} from "./data";
import {
  extractSpreadsheetId,
  fetchPublicGoogleSheet
} from "./googleService";
import { buildSurveyAnalytics } from "./surveyAnalytics";
import {
  PanoramaGeneralView,
  EvaluacionExperienciaView,
  BarrerasOportunidadesView,
  ProximaFeriaView
} from "./components/PageSections";
import { Loader2, AlertCircle } from "lucide-react";

export const GOOGLE_SHEETS_CONFIG = {
  SPREADSHEET_LINK_OR_ID:
    "https://docs.google.com/spreadsheets/d/18fFly5NpkUsl9AnzlZgk3jrDupIUDP6qAs-AhUKDmkE/edit?usp=sharing",
  SHEET_TAB_NAME: "Hoja 1"
};

export default function App() {
  const [sheetData, setSheetData] = useState<FerIASurveyRow[]>(SAMPLE_FERIA_DATA);
  const [isUsingDemo, setIsUsingDemo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activePage, setActivePage] = useState<NavPageId>("panorama");
  const [modeFilter, setModeFilter] = useState<ParticipationMode | "all">("all");
  const [unitMode, setUnitMode] = useState<"count" | "pct">("count");

  const spreadsheetId = useMemo(() => {
    if (GOOGLE_SHEETS_CONFIG.SPREADSHEET_LINK_OR_ID.trim()) {
      return extractSpreadsheetId(GOOGLE_SHEETS_CONFIG.SPREADSHEET_LINK_OR_ID);
    }
    const params = new URLSearchParams(window.location.search);
    const param = params.get("sheet") || params.get("id");
    return param ? extractSpreadsheetId(param) : null;
  }, []);

  useEffect(() => {
    if (!spreadsheetId) {
      setSheetData(SAMPLE_FERIA_DATA);
      setIsUsingDemo(true);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    fetchPublicGoogleSheet(spreadsheetId, GOOGLE_SHEETS_CONFIG.SHEET_TAB_NAME || "")
      .then((rows) => {
        if (rows && rows.length > 0) {
          setSheetData(rows);
          setIsUsingDemo(false);
        } else {
          setSheetData(SAMPLE_FERIA_DATA);
          setIsUsingDemo(true);
          setErrorMsg("No se encontraron respuestas válidas en la hoja; se muestran datos de referencia.");
        }
      })
      .catch(() => {
        setSheetData(SAMPLE_FERIA_DATA);
        setIsUsingDemo(true);
        setErrorMsg(
          "No fue posible leer la planilla pública. Verifique que esté compartida como 'Cualquier persona con el enlace puede ver'."
        );
      })
      .finally(() => setLoading(false));
  }, [spreadsheetId]);

  const activeRows = useMemo(() => {
    if (modeFilter === "all") return sheetData;
    return sheetData.filter((r) => r.mode === modeFilter);
  }, [sheetData, modeFilter]);

  const analytics = useMemo(() => buildSurveyAnalytics(activeRows), [activeRows]);

  const navItems: { id: NavPageId; label: string }[] = [
    { id: "panorama", label: "1. Panorama general" },
    { id: "evaluacion", label: "2. Evaluación de la experiencia" },
    { id: "barreras", label: "3. Barreras y oportunidades de participación" },
    { id: "proxima_edicion", label: "4. Construyendo la próxima ferIA" }
  ];

  const modeFilterOptions: { value: ParticipationMode | "all"; label: string }[] = [
    { value: "all", label: "Todas las modalidades" },
    { value: "asisti", label: "Asistí" },
    { value: "expuse", label: "Expuse" },
    { value: "ambos", label: "Asistí y expuse" },
    { value: "no_participe", label: "No participé" }
  ];

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-700 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <header className="bg-white border border-neutral-200 rounded-xl p-5 mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img
              src="/isotipo-mayoreo.png"
              alt="Isotipo Mayoreo"
              className="h-10 w-auto object-contain shrink-0"
            />
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-neutral-700">
                Encuesta de Experiencia ferIA | dic 2026
              </h1>
              <div className="mt-1 text-xs text-neutral-500 flex items-center gap-2">
                {loading ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Sincronizando con Google Sheets...
                  </span>
                ) : isUsingDemo ? (
                  <span>Modo de demostración (sin conexión directa a planilla pública)</span>
                ) : (
                  <span className="font-semibold text-neutral-700">
                    Sincronizado en tiempo real con Google Sheets · {analytics.totalRespondents} encuestados
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="mode-filter" className="text-[11px] font-semibold text-neutral-600">
              Filtro contextual:
            </label>
            <select
              id="mode-filter"
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value as ParticipationMode | "all")}
              className="text-xs font-semibold bg-neutral-50 border border-neutral-300 rounded-lg px-3 py-1.5 text-neutral-700 cursor-pointer focus:outline-none focus:border-neutral-500"
            >
              {modeFilterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </header>

        <nav
          className="flex flex-wrap gap-2 mb-6"
          aria-label="Navegación principal del dashboard"
        >
          {navItems.map((item) => {
            const selected = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                className={`px-4 py-2 text-xs font-semibold border rounded-lg transition cursor-pointer ${
                  selected
                    ? "bg-neutral-700 text-white border-neutral-700 shadow-xs"
                    : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400 hover:bg-neutral-50"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {errorMsg && (
          <div className="bg-white border border-amber-300 rounded-xl text-neutral-700 p-3.5 mb-5 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <main>
          {activePage === "panorama" && (
            <PanoramaGeneralView
              analytics={analytics}
              unitMode={unitMode}
              onToggleUnit={() => setUnitMode((u) => (u === "count" ? "pct" : "count"))}
              onSelectMode={(m) => setModeFilter(m)}
            />
          )}

          {activePage === "evaluacion" && (
            <EvaluacionExperienciaView
              analytics={analytics}
              unitMode={unitMode}
              onToggleUnit={() => setUnitMode((u) => (u === "count" ? "pct" : "count"))}
            />
          )}

          {activePage === "barreras" && (
            <BarrerasOportunidadesView
              rows={activeRows}
              analytics={analytics}
              unitMode={unitMode}
              onToggleUnit={() => setUnitMode((u) => (u === "count" ? "pct" : "count"))}
            />
          )}

          {activePage === "proxima_edicion" && (
            <ProximaFeriaView
              rows={activeRows}
              analytics={analytics}
              unitMode={unitMode}
              onToggleUnit={() => setUnitMode((u) => (u === "count" ? "pct" : "count"))}
            />
          )}
        </main>
      </div>
    </div>
  );
}
