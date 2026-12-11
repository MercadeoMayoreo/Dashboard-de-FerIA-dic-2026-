/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  SAMPLE_FERIA_DATA,
  FerIASurveyRow,
  FERIA_EVAL_CRITERIA,
  EXPOSITOR_EVAL_CRITERIA
} from "./data";
import {
  fetchPublicGoogleSheet,
  extractSpreadsheetId,
  getQuestionValue
} from "./googleService";
import KPICards from "./components/KPICards";
import ChartsCollection from "./components/ChartsCollection";
import DataTable from "./components/DataTable";
import {
  ChevronDown,
  AlertCircle,
  Loader2,
  Users,
  Presentation,
  Layers,
  UserX,
  LayoutGrid
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// ============================================================================
// CONFIGURACIÓN DE GOOGLE SHEETS FIJA
// Reemplace estos valores con su enlace o ID de planilla y el nombre de la pestaña
// para que el tablero quede conectado permanentemente sin necesidad de parámetros.
// Asegúrese de que la planilla esté compartida con: "Cualquier persona con el enlace puede ver"
// ============================================================================
export const GOOGLE_SHEETS_CONFIG = {
  SPREADSHEET_LINK_OR_ID:
    "https://docs.google.com/spreadsheets/d/18fFly5NpkUsl9AnzlZgk3jrDupIUDP6qAs-AhUKDmkE/edit?usp=sharing",

  // Escriba el nombre exacto de la pestaña (o vacío "" para leer la primera pestaña)
  SHEET_TAB_NAME: "Hoja 1"
};

type ProfileKey =
  | "todos"
  | "asistentes"
  | "expositores"
  | "ambos"
  | "no_asistieron";

function normalizeText(value: string): string {
  return (value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function classifyParticipation(rawParticipacion: string): Exclude<ProfileKey, "todos"> {
  const clean = (rawParticipacion || "").trim();
  const norm = normalizeText(clean).replace(/\.+$/, "");

  if (norm === "asisti y expuse" || (norm.includes("asisti") && norm.includes("expuse"))) {
    return "ambos";
  }
  if (norm === "no participe" || norm.includes("no participe") || norm.includes("no asist")) {
    return "no_asistieron";
  }
  if (norm === "expuse" || norm.includes("expos")) {
    return "expositores";
  }
  return "asistentes";
}

function parseScore1To5(rawVal: string): number | null {
  if (!rawVal) return null;
  const cleaned = rawVal.trim().toLowerCase();
  if (cleaned.includes("no aplica") || cleaned === "-" || cleaned === "") return null;
  const match = cleaned.match(/^[1-5](?:\s*[-=]|$)/) || cleaned.match(/\b([1-5])\b/);
  if (!match) return null;
  const num = parseInt(match[1], 10);
  return num >= 1 && num <= 5 ? num : null;
}

function averageCriteria(rows: FerIASurveyRow[], criteria: readonly string[]): string {
  let sum = 0;
  let count = 0;
  rows.forEach((row) => {
    criteria.forEach((c) => {
      const score = parseScore1To5(getQuestionValue(row, `[${c}]`));
      if (score !== null) {
        sum += score;
        count += 1;
      }
    });
  });
  return count > 0 ? `${(sum / count).toFixed(2)} / 5` : "N/A";
}

export default function App() {
  const [sheetData, setSheetData] = useState<FerIASurveyRow[]>(SAMPLE_FERIA_DATA);
  const [isUsingDemoData, setIsUsingDemoData] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [activeProfile, setActiveProfile] = useState<ProfileKey>("todos");
  const [selectedParticipacion, setSelectedParticipacion] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  const [spreadsheetId] = useState<string | null>(() => {
    if (GOOGLE_SHEETS_CONFIG.SPREADSHEET_LINK_OR_ID.trim() !== "") {
      return extractSpreadsheetId(GOOGLE_SHEETS_CONFIG.SPREADSHEET_LINK_OR_ID);
    }
    const params = new URLSearchParams(window.location.search);
    const sheetParam = params.get("sheet") || params.get("id");
    if (sheetParam) {
      const extracted = extractSpreadsheetId(sheetParam);
      localStorage.setItem("feria_sheet_id", extracted);
      return extracted;
    }
    return localStorage.getItem("feria_sheet_id");
  });

  useEffect(() => {
    if (spreadsheetId) {
      setLoading(true);
      setErrorMsg(null);
      const tabRange = GOOGLE_SHEETS_CONFIG.SHEET_TAB_NAME || "";
      fetchPublicGoogleSheet(spreadsheetId, tabRange)
        .then((fetched) => {
          if (fetched && fetched.length > 0) {
            setSheetData(fetched);
            setIsUsingDemoData(false);
          } else {
            setErrorMsg("No se encontraron registros válidos en la hoja de cálculo pública.");
            setSheetData(SAMPLE_FERIA_DATA);
            setIsUsingDemoData(true);
          }
        })
        .catch((err) => {
          console.error("Error loading public sheet:", err);
          setErrorMsg(
            "No se pudieron cargar los datos de la hoja de cálculo. Asegúrese de que está compartida como pública ('Cualquier persona con el enlace puede ver')."
          );
          setSheetData(SAMPLE_FERIA_DATA);
          setIsUsingDemoData(true);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setSheetData(SAMPLE_FERIA_DATA);
      setIsUsingDemoData(true);
    }
  }, [spreadsheetId]);

  const participacionOptions = useMemo(() => {
    const set = new Set<string>();
    sheetData.forEach((row) => {
      const val = (row.participacion || "Sin especificar").trim();
      if (val) set.add(val);
    });
    return Array.from(set).sort();
  }, [sheetData]);

  useEffect(() => {
    if (participacionOptions.length > 0) {
      setSelectedParticipacion(participacionOptions);
    }
  }, [participacionOptions]);

  const groupedByProfile = useMemo(() => {
    const groups: Record<Exclude<ProfileKey, "todos">, FerIASurveyRow[]> = {
      asistentes: [],
      expositores: [],
      ambos: [],
      no_asistieron: []
    };

    sheetData.forEach((row) => {
      const bucket = classifyParticipation(row.participacion);
      groups[bucket].push(row);
    });

    return groups;
  }, [sheetData]);

  const filteredData = useMemo(() => {
    const baseByProfile =
      activeProfile === "todos" ? sheetData : groupedByProfile[activeProfile];

    if (selectedParticipacion.length === 0) {
      return baseByProfile;
    }

    return baseByProfile.filter((row) =>
      selectedParticipacion.includes((row.participacion || "Sin especificar").trim())
    );
  }, [sheetData, groupedByProfile, activeProfile, selectedParticipacion]);

  const isAllSelected =
    participacionOptions.length > 0 &&
    selectedParticipacion.length === participacionOptions.length;

  const handleToggleParticipacion = (option: string) => {
    if (selectedParticipacion.includes(option)) {
      if (selectedParticipacion.length > 1) {
        setSelectedParticipacion(selectedParticipacion.filter((item) => item !== option));
      }
    } else {
      setSelectedParticipacion([...selectedParticipacion, option]);
    }
  };

  const handleToggleAll = () => {
    if (isAllSelected) {
      if (participacionOptions.length > 0) {
        setSelectedParticipacion([participacionOptions[0]]);
      }
    } else {
      setSelectedParticipacion([...participacionOptions]);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const tabs: {
    key: ProfileKey;
    label: string;
    count: number;
    icon: React.ReactNode;
    description: string;
  }[] = [
    {
      key: "todos",
      label: "Resumen general",
      count: sheetData.length,
      icon: <LayoutGrid className="w-3.5 h-3.5" />,
      description: "Vista consolidada de todas las respuestas recibidas en ferIA."
    },
    {
      key: "asistentes",
      label: "Asistentes",
      count: groupedByProfile.asistentes.length,
      icon: <Users className="w-3.5 h-3.5" />,
      description:
        "Evaluación de temas, ponencias, organización y mejoras para quienes asistieron (Asistí.)."
    },
    {
      key: "expositores",
      label: "Expositores",
      count: groupedByProfile.expositores.length,
      icon: <Presentation className="w-3.5 h-3.5" />,
      description:
        "Postulación, lineamientos, acompañamiento, aportes de exponer y apoyos requeridos (Expuse)."
    },
    {
      key: "ambos",
      label: "Asistente y expositor",
      count: groupedByProfile.ambos.length,
      icon: <Layers className="w-3.5 h-3.5" />,
      description:
        "Participantes que combinaron la experiencia como asistentes y expositores (Asistí y expuse)."
    },
    {
      key: "no_asistieron",
      label: "No asistieron",
      count: groupedByProfile.no_asistieron.length,
      icon: <UserX className="w-3.5 h-3.5" />,
      description:
        "Factores que impidieron participar, expectativas para próximas ediciones y recursos post-ferIA (No participé)."
    }
  ];

  const currentTabMeta = tabs.find((t) => t.key === activeProfile) || tabs[0];

  return (
    <div className="min-h-screen bg-white text-[#1d1d1b] p-4 md:p-8" id="app-root-container">
      {/* Encabezado principal */}
      <header
        className="py-4 mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border-0"
        id="header-branding"
      >
        <div>
          <h1
            className="text-2.5xl font-bold tracking-tight text-[#1d1d1b] sm:text-3xl"
            id="main-dashboard-title"
          >
            Encuesta de Experiencia ferIA | dic 2026
          </h1>
          {loading ? (
            <p className="text-xs text-neutral-400 font-sans tracking-wide mt-1.5 flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-neutral-500" />
              Obteniendo datos de su planilla de Google...
            </p>
          ) : isUsingDemoData ? (
            <p className="text-xs text-neutral-400 font-sans tracking-wide mt-1.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block"></span>
              Visualizando datos de demostración local
            </p>
          ) : (
            <p className="text-xs text-[#1d1d1b] font-semibold font-sans tracking-wide mt-1.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-neutral-800 inline-block animate-pulse"></span>
              Sincronizado en tiempo real con Google Sheets
            </p>
          )}
        </div>

        {/* Filtro por valores exactos de participación */}
        <div
          className="relative w-full sm:w-auto"
          ref={dropdownRef}
          id="participacion-dropdown-filter-container"
        >
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center justify-between w-full sm:w-auto space-x-3 px-4 py-2 border-b border-neutral-300 text-xs font-bold text-[#1d1d1b] hover:border-neutral-800 transition bg-white select-none cursor-pointer"
            id="participacion-dropdown-trigger"
          >
            <span>
              Participación:{" "}
              {isAllSelected ? "Todas" : selectedParticipacion.join(", ")}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition duration-150 ${
                dropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {dropdownOpen && (
            <div
              className="absolute right-0 mt-1.5 z-50 bg-white border border-neutral-200 p-3 min-w-[230px] shadow-md flex flex-col gap-1.5 rounded-none"
              id="participacion-dropdown-options"
            >
              <label className="flex items-center space-x-2.5 px-2 py-1.5 hover:bg-neutral-50 cursor-pointer select-none text-xs font-bold text-[#1d1d1b]">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={handleToggleAll}
                  className="w-4 h-4 accent-neutral-600 cursor-pointer"
                />
                <span>Todas</span>
              </label>

              <div className="border-t border-neutral-100 my-1"></div>

              {participacionOptions.map((option) => {
                const isChecked = selectedParticipacion.includes(option);
                return (
                  <label
                    key={option}
                    className="flex items-center space-x-2.5 px-2 py-1.5 hover:bg-neutral-50 cursor-pointer select-none text-xs font-semibold text-neutral-700"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleParticipacion(option)}
                      className="w-4 h-4 accent-neutral-600 cursor-pointer"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </header>

      {/* Pestañas por tipo de participación */}
      <nav
        className="flex flex-wrap items-center gap-2 border-b border-neutral-200 pb-3 mb-6"
        aria-label="Secciones por tipo de participación"
        id="participation-tabs-nav"
      >
        {tabs.map((tab) => {
          const active = activeProfile === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveProfile(tab.key)}
              className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold border transition cursor-pointer ${
                active
                  ? "bg-[#1d1d1b] text-white border-[#1d1d1b]"
                  : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span
                className={`font-mono text-[10px] px-1.5 py-0.5 ${
                  active ? "bg-neutral-800 text-neutral-100" : "bg-neutral-100 text-neutral-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Descripción del segmento activo */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-neutral-500">
        <p>{currentTabMeta.description}</p>
        <span className="font-mono text-[11px] text-neutral-600">
          Mostrando {filteredData.length} registros
        </span>
      </div>

      {/* Alertas de error */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-neutral-50 border-b border-neutral-200 text-neutral-600 p-4 rounded-none mb-6 text-xs flex items-center justify-between font-sans"
            id="error-feedback-alert"
          >
            <div className="flex items-center space-x-2.5">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              onClick={() => setErrorMsg(null)}
              className="text-[10px] font-bold px-2 hover:underline select-none"
            >
              Aceptar
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* KPIs principales */}
      <KPICards data={filteredData} />

      {/* Gráficos principales */}
      <ChartsCollection
        data={sheetData}
        selectedParticipacion={
          activeProfile === "todos"
            ? selectedParticipacion
            : selectedParticipacion.filter(
                (opt) => classifyParticipation(opt) === activeProfile
              )
        }
      />

      {/* Resumen segmentado por perfil (Asistentes, Expositores, Ambos, No asistieron) */}
      <section className="mb-8 border border-neutral-200 p-5 bg-white" id="profile-breakdown-section">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-3 mb-4">
          <div>
            <h2 className="text-sm font-bold text-[#1d1d1b]">
              Segmentación por participación (1. ¿Cómo participaste en ferIA?)
            </h2>
            <p className="text-[11px] text-neutral-500">
              Haz clic en un segmento para filtrar el tablero completo a ese grupo.
            </p>
          </div>
          {participacionOptions.length > 0 && (
            <div className="text-[11px] text-neutral-500 font-mono">
              Valores detectados: {participacionOptions.join(" · ")}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(
            [
              {
                key: "asistentes",
                title: "Asistentes",
                rows: groupedByProfile.asistentes,
                metricLabel: "Promedio general",
                metricValue: averageCriteria(groupedByProfile.asistentes, FERIA_EVAL_CRITERIA)
              },
              {
                key: "expositores",
                title: "Expositores",
                rows: groupedByProfile.expositores,
                metricLabel: "Promedio expositor",
                metricValue: averageCriteria(groupedByProfile.expositores, EXPOSITOR_EVAL_CRITERIA)
              },
              {
                key: "ambos",
                title: "Asistente y expositor",
                rows: groupedByProfile.ambos,
                metricLabel: "Promedio general",
                metricValue: averageCriteria(groupedByProfile.ambos, FERIA_EVAL_CRITERIA)
              },
              {
                key: "no_asistieron",
                title: "No asistieron",
                rows: groupedByProfile.no_asistieron,
                metricLabel: "Motivos/sugerencias",
                metricValue: `${
                  groupedByProfile.no_asistieron.filter(
                    (r) =>
                      Boolean(r.sugerenciaMejora) ||
                      Boolean(getQuestionValue(r, "factores te impidieron"))
                  ).length
                } con detalle`
              }
            ] as const
          ).map((card) => {
            const pct =
              sheetData.length > 0 ? Math.round((card.rows.length / sheetData.length) * 100) : 0;
            const isSelected = activeProfile === card.key;

            return (
              <button
                key={card.key}
                onClick={() => setActiveProfile(isSelected ? "todos" : card.key)}
                className={`text-left p-4 border transition cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "border-[#1d1d1b] bg-neutral-50"
                    : "border-neutral-200 bg-white hover:border-neutral-400"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#1d1d1b]">{card.title}</span>
                  <span className="font-mono text-[11px] text-neutral-500">{pct}%</span>
                </div>
                <div className="text-2xl font-bold text-[#1d1d1b] mb-2">{card.rows.length}</div>
                <div className="text-[11px] text-neutral-600 border-t border-neutral-100 pt-2 flex justify-between">
                  <span>{card.metricLabel}:</span>
                  <strong className="text-[#1d1d1b]">{card.metricValue}</strong>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tabla de respuestas */}
      <DataTable data={filteredData} />

      {/* Pie de página */}
      <footer
        className="text-center font-sans text-[10px] text-neutral-400 py-6 mt-12 border-t border-neutral-100 flex flex-col items-center gap-1 select-none"
        id="dashboard-footer"
      >
        <div>© 2026 Encuesta de Experiencia ferIA | dic 2026</div>
        <div className="text-[9px] text-neutral-400 mt-1 max-w-xl leading-relaxed">
          Para cargar otra hoja de cálculo compartida en vivo, añade{" "}
          <code className="font-mono bg-neutral-50 px-1 py-0.5 border border-neutral-200 text-[#1d1d1b]">
            ?sheet=TULINK
          </code>{" "}
          en la barra de direcciones del navegador.
        </div>
      </footer>
    </div>
  );
}
