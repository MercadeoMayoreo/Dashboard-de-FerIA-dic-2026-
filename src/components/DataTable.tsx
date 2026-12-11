/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { FerIASurveyRow } from "../data";
import { getQuestionValue } from "../googleService";
import { Search, ChevronLeft, ChevronRight, Download } from "lucide-react";

interface DataTableProps {
  data: FerIASurveyRow[];
}

export default function DataTable({ data }: DataTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [onlyInterestedNext, setOnlyInterestedNext] = useState(false);
  const [deduplicate, setDeduplicate] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  // Marca registros duplicados según Submission ID
  const rowsWithDuplicateStatus = useMemo(() => {
    const seenIds = new Set<string>();
    return data.map((row, idx) => {
      const id = row.submissionId || `ROW-${idx + 1}`;
      const isDup = seenIds.has(id);
      seenIds.add(id);
      return {
        ...row,
        effectiveId: id,
        isDuplicateOccurrence: isDup
      };
    });
  }, [data]);

  // Aplica filtros de búsqueda, interés en próxima edición y deduplicación
  const filteredRows = useMemo(() => {
    let result = rowsWithDuplicateStatus;

    if (searchTerm.trim() !== "") {
      const term = searchTerm.toLowerCase();
      result = result.filter((row) => {
        const extraText = [
          row.effectiveId,
          row.respondentId,
          row.submittedAt,
          row.correo,
          row.participacion,
          row.presentarProximaEdicion,
          row.comoDesarrollarProximas,
          row.sugerenciaMejora,
          getQuestionValue(row, "factores te impidieron"),
          getQuestionValue(row, "aportó presentar")
        ]
          .join(" ")
          .toLowerCase();
        return extraText.includes(term);
      });
    }

    if (onlyInterestedNext) {
      result = result.filter((row) => {
        const ans = (row.presentarProximaEdicion || "").trim().toLowerCase();
        return ans === "sí" || ans === "si" || ans.startsWith("sí") || ans.startsWith("si");
      });
    }

    if (deduplicate) {
      result = result.filter((row) => !row.isDuplicateOccurrence);
    }

    return result;
  }, [rowsWithDuplicateStatus, searchTerm, onlyInterestedNext, deduplicate]);

  React.useEffect(() => {
    setCurrentPage(1);
  }, [data, searchTerm, onlyInterestedNext, deduplicate]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / rowsPerPage));
  const indexOfLastRow = currentPage * rowsPerPage;
  const indexOfFirstRow = indexOfLastRow - rowsPerPage;
  const currentRows = filteredRows.slice(indexOfFirstRow, indexOfLastRow);

  const handleExportExcel = () => {
    const headers = [
      "ID Envío",
      "Fecha de envío",
      "Correo corporativo",
      "Cómo participaste en ferIA",
      "Presentar próxima edición",
      "Cómo desarrollar próximas ediciones",
      "Sugerencia de mejora"
    ];

    const csvRows = [headers.join(";")];

    filteredRows.forEach((row) => {
      const values = [
        row.effectiveId,
        row.submittedAt,
        row.correo,
        row.participacion,
        row.presentarProximaEdicion,
        row.comoDesarrollarProximas,
        row.sugerenciaMejora
      ].map((val) => {
        const escaped = String(val || "").replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(";"));
    });

    const BOM = "\uFEFF";
    const csvContent = BOM + csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const timestamp = new Date().toISOString().slice(0, 10);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Encuesta_ferIA_dic2026_${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white py-5 mb-6" id="registro-respuestas-panel">
      {/* Encabezado y controles */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6 border-b border-neutral-100 pb-4">
        <div>
          <h3 className="text-sm font-bold text-[#1d1d1b] flex items-center gap-2 tracking-wide">
            📋 Registro de las respuestas · ferIA
          </h3>
          <p className="text-[10px] text-neutral-500 mt-0.5">
            Mostrando {filteredRows.length} de {data.length} encuestas en este segmento
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-grow lg:flex-grow-0 min-w-[210px]">
            <Search className="absolute left-3 top-2 h-4 w-4 text-neutral-400" />
            <input
              type="text"
              placeholder="Buscar por correo, id, participación..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-transparent border-t-0 border-r-0 border-l-0 border-b border-neutral-200 placeholder:text-neutral-400 text-[#1d1d1b] text-xs pl-9 pr-4 py-1.5 w-full focus:outline-none focus:border-[#1d1d1b] transition duration-150 rounded-none font-sans"
            />
          </div>

          <button
            onClick={() => setOnlyInterestedNext(!onlyInterestedNext)}
            className={`px-3 py-1.5 text-[10px] tracking-wider font-bold transition duration-150 rounded-none cursor-pointer ${
              onlyInterestedNext
                ? "bg-neutral-600 text-white"
                : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            Próxima edición: {onlyInterestedNext ? "Solo Sí" : "Todos"}
          </button>

          <button
            onClick={() => setDeduplicate(!deduplicate)}
            className={`px-3 py-1.5 text-[10px] tracking-wider font-bold transition duration-150 rounded-none cursor-pointer ${
              deduplicate
                ? "bg-neutral-600 text-white"
                : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            Deduplicar: {deduplicate ? "Activo" : "Inactivo"}
          </button>

          <button
            onClick={handleExportExcel}
            className="flex items-center space-x-1.5 px-3 py-1.5 text-[10px] tracking-wider font-bold bg-[#8C8C8C] hover:bg-neutral-600 text-white transition duration-150 rounded-none cursor-pointer"
            title="Descargar en formato Excel (.csv compatible)"
            id="descargar-excel-btn"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar en Excel</span>
          </button>
        </div>
      </div>

      {/* Tabla de respuestas */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse table-auto" id="respuestas-table">
          <thead>
            <tr className="border-b border-neutral-300 text-[10px] font-semibold text-neutral-500 tracking-wider">
              <th className="py-3 px-4">Id envío</th>
              <th className="py-3 px-4">Fecha</th>
              <th className="py-3 px-4">Correo</th>
              <th className="py-3 px-4">Participación</th>
              <th className="py-3 px-4 text-center">Próxima edición</th>
              <th className="py-3 px-4">Cómo desarrollar próximas</th>
              <th className="py-3 px-4">Sugerencia de mejora</th>
            </tr>
          </thead>
          <tbody className="text-xs divide-y divide-neutral-200 font-sans text-neutral-700">
            {currentRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-neutral-500 font-sans text-xs bg-white">
                  Ningún registro coincide con los filtros aplicados
                </td>
              </tr>
            ) : (
              currentRows.map((row, idx) => (
                <tr
                  key={`${row.effectiveId}-${idx}`}
                  className="hover:bg-neutral-50/70 transition-colors bg-white"
                >
                  <td className="py-3.5 px-4 font-mono font-medium text-[#1d1d1b] whitespace-nowrap">
                    <div className="flex items-center space-x-1.5">
                      <span>{row.effectiveId}</span>
                      {row.isDuplicateOccurrence && (
                        <span className="bg-white border-b border-neutral-300 text-[8px] px-1 text-neutral-500 font-sans tracking-wide rounded-none scale-90">
                          Duplicado
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-neutral-600 whitespace-nowrap">
                    {row.submittedAt || "-"}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-[#1d1d1b] whitespace-nowrap">
                    {row.correo || "Sin correo"}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-neutral-700 whitespace-nowrap">
                    <span className="bg-neutral-100 text-[#1d1d1b] font-semibold px-2 py-0.5 rounded-none border-b border-neutral-200">
                      {row.participacion || "Sin especificar"}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center whitespace-nowrap">
                    <span className="inline-block px-2 py-0.5 rounded-none text-[10px] font-bold bg-neutral-100 text-[#1d1d1b]">
                      {row.presentarProximaEdicion || "-"}
                    </span>
                  </td>
                  <td
                    className="py-3.5 px-4 text-neutral-600 max-w-xs truncate"
                    title={row.comoDesarrollarProximas}
                  >
                    {row.comoDesarrollarProximas || "-"}
                  </td>
                  <td
                    className="py-3.5 px-4 text-xs text-neutral-500 max-w-xs truncate italic"
                    title={row.sugerenciaMejora}
                  >
                    {row.sugerenciaMejora || "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-neutral-200 text-xs text-neutral-600 cursor-default font-sans bg-white p-3">
          <span className="text-neutral-500 font-sans">
            Página {currentPage} de {totalPages}
          </span>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`p-1.5 transition duration-150 rounded-none border ${
                currentPage === 1
                  ? "opacity-30 cursor-not-allowed border-neutral-200 text-neutral-400"
                  : "border-[#C6C6C6] text-[#1d1d1b] hover:bg-[#C6C6C6] cursor-pointer bg-white"
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className={`p-1.5 transition duration-150 rounded-none border ${
                currentPage === totalPages
                  ? "opacity-30 cursor-not-allowed border-neutral-200 text-neutral-400"
                  : "border-[#C6C6C6] text-[#1d1d1b] hover:bg-[#C6C6C6] cursor-pointer bg-white"
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
