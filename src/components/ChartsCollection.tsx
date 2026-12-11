/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from "react";
import {
  FerIASurveyRow,
  FERIA_EVAL_CRITERIA,
  FERIA_IMPROVEMENT_OPTIONS
} from "../data";
import { getQuestionValue } from "../googleService";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell
} from "recharts";
import { Star, Wrench, BarChart3 } from "lucide-react";
import { motion } from "motion/react";

interface ChartsCollectionProps {
  data: FerIASurveyRow[];
  selectedParticipacion: string[];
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

export default function ChartsCollection({ data, selectedParticipacion }: ChartsCollectionProps) {
  // 1. Filtrar por tipo de participación seleccionada
  const filteredData = useMemo(() => {
    if (!selectedParticipacion || selectedParticipacion.length === 0) return data;
    return data.filter((row) =>
      selectedParticipacion.includes((row.participacion || "Sin especificar").trim())
    );
  }, [data, selectedParticipacion]);

  const uniqueSubmissions = useMemo(() => {
    const seen = new Set<string>();
    return filteredData.filter((row, index) => {
      const id = row.submissionId || `ROW-${index}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [filteredData]);

  // 2. Promedio por cada criterio de evaluación ferIA (1-5)
  const criteriaScores = useMemo(() => {
    return FERIA_EVAL_CRITERIA.map((criterion) => {
      let sum = 0;
      let count = 0;
      uniqueSubmissions.forEach((row) => {
        const val = getQuestionValue(row, `[${criterion}]`);
        const score = parseScore1To5(val);
        if (score !== null) {
          sum += score;
          count += 1;
        }
      });
      const avg = count > 0 ? Number((sum / count).toFixed(2)) : 0;
      const pct = Math.round((avg / 5) * 100);
      return { name: criterion, avg, count, pct };
    }).sort((a, b) => b.avg - a.avg);
  }, [uniqueSubmissions]);

  // 3. Aspectos a mejorar para la próxima edición (columnas entre paréntesis)
  const improvementCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    uniqueSubmissions.forEach((row) => {
      FERIA_IMPROVEMENT_OPTIONS.forEach((option) => {
        const val = getQuestionValue(row, `(${option})`);
        if (val && val !== "-" && val.toLowerCase() !== "no" && val.toLowerCase() !== "false") {
          counts[option] = (counts[option] || 0) + 1;
        }
      });

      // Respaldo si las opciones vienen separadas por coma en una sola columna
      const multiCol = getQuestionValue(
        row,
        "2. ¿Qué aspectos deberíamos mejorar para la próxima edición?"
      );
      if (multiCol && !multiCol.startsWith("http")) {
        multiCol.split(",").forEach((part) => {
          const clean = part.trim();
          if (clean && clean !== "-") {
            const matchedOption = FERIA_IMPROVEMENT_OPTIONS.find(
              (opt) => opt.toLowerCase() === clean.toLowerCase()
            );
            const label = matchedOption || clean;
            if (!counts[label]) {
              counts[label] = 1;
            }
          }
        });
      }
    });

    return Object.entries(counts)
      .map(([name, value]) => ({
        name,
        shortName: name.length > 18 ? `${name.slice(0, 18)}…` : name,
        value
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [uniqueSubmissions]);

  const totalImprovementSelections = useMemo(() => {
    return improvementCounts.reduce((acc, item) => acc + item.value, 0);
  }, [improvementCounts]);

  // 4. Distribución de puntuaciones 1 a 5 en criterios ferIA
  const ratingDistribution = useMemo(() => {
    const dist: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    uniqueSubmissions.forEach((row) => {
      FERIA_EVAL_CRITERIA.forEach((criterion) => {
        const val = getQuestionValue(row, `[${criterion}]`);
        const score = parseScore1To5(val);
        if (score !== null) {
          dist[score] += 1;
        }
      });
    });
    return [1, 2, 3, 4, 5].map((rating) => ({
      rating,
      count: dist[rating]
    }));
  }, [uniqueSubmissions]);

  const totalRatingsCount = useMemo(() => {
    return ratingDistribution.reduce((acc, item) => acc + item.count, 0);
  }, [ratingDistribution]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8" id="dashboard-sections-container">
      {/* SECCIÓN 1: EVALUACIÓN POR CRITERIO */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        id="section-evaluacion-criterios"
        className="bg-white py-5 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center space-x-2 mb-4 border-b border-neutral-100 pb-3">
            <Star className="w-5 h-5 text-neutral-400" />
            <h3 className="text-sm font-bold text-[#1d1d1b] tracking-wide">
              Evaluación por aspecto (1–5)
            </h3>
          </div>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {totalRatingsCount === 0 ? (
              <div className="text-xs text-neutral-400 text-center py-10 font-sans">
                Sin calificaciones registradas para el filtro actual
              </div>
            ) : (
              criteriaScores.map((item, idx) => (
                <div key={idx} className="flex flex-col">
                  <div className="flex justify-between items-center text-xs mb-1 font-sans">
                    <span className="font-medium text-[#1d1d1b] truncate max-w-[195px]" title={item.name}>
                      {item.name}
                    </span>
                    <span className="font-mono text-neutral-500 text-[10px]">
                      {item.avg.toFixed(1)} / 5 ({item.pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-neutral-200 h-1.5 rounded-none overflow-hidden">
                    <div
                      className="bg-[#8C8C8C] h-1.5 transition-all duration-500"
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="text-[10px] text-neutral-400 border-t border-neutral-200 mt-4 pt-3">
          Total de calificaciones evaluadas: {totalRatingsCount}
        </div>
      </motion.div>

      {/* SECCIÓN 2: ASPECTOS A MEJORAR */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        id="section-aspectos-mejorar"
        className="bg-white py-5 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center space-x-2 mb-4 border-b border-neutral-100 pb-3">
            <Wrench className="w-5 h-5 text-neutral-400" />
            <h3 className="text-sm font-bold text-[#1d1d1b] tracking-wide">
              Mejoras para la próxima edición
            </h3>
          </div>

          <div className="h-48 w-full flex items-center justify-center">
            {improvementCounts.length === 0 ? (
              <div className="text-xs text-neutral-400 text-center font-sans">
                Sin opciones de mejora registradas
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={improvementCounts}
                  margin={{ top: 10, right: 10, left: -25, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
                  <XAxis
                    dataKey="shortName"
                    stroke="#1d1d1b"
                    fontSize={9}
                    tickLine={false}
                    axisLine={{ stroke: "#C6C6C6", strokeWidth: 1 }}
                    className="font-sans font-medium"
                  />
                  <YAxis
                    stroke="#1d1d1b"
                    fontSize={9}
                    tickLine={false}
                    axisLine={{ stroke: "#C6C6C6", strokeWidth: 1 }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        const fullName = payload[0].payload.name;
                        return (
                          <div className="bg-[#ffffff] border-b border-r border-neutral-300 p-3 rounded-none text-xs shadow-md">
                            <p className="font-bold text-[#1d1d1b] mb-1 font-sans">{fullName}</p>
                            <p className="text-neutral-600 flex justify-between space-x-6">
                              <span className="font-sans">Menciones:</span>
                              <span className="font-bold text-[#1d1d1b]">{payload[0].value}</span>
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="value" name="Menciones" fill="#C6C6C6" radius={[1, 1, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-around gap-2 text-center text-[10px] border-t border-neutral-100 mt-4 pt-3 font-sans">
          {improvementCounts.slice(0, 3).map((item, idx) => (
            <div key={idx} className="px-2 text-center min-w-[70px] max-w-[120px]">
              <span className="block text-[#1d1d1b] font-bold text-sm leading-none mb-1">
                {item.value}
              </span>
              <span className="text-neutral-500 text-[9px] leading-tight block">{item.shortName}</span>
            </div>
          ))}
          {improvementCounts.length === 0 && (
            <span className="text-neutral-400">
              Total menciones: {totalImprovementSelections}
            </span>
          )}
        </div>
      </motion.div>

      {/* SECCIÓN 3: DISTRIBUCIÓN DE NOTAS (1 A 5) */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        id="section-distribucion-notas"
        className="bg-white py-5 flex flex-col justify-between"
      >
        <div>
          <div className="flex items-center space-x-2 mb-4 border-b border-neutral-100 pb-3">
            <BarChart3 className="w-5 h-5 text-neutral-400" />
            <h3 className="text-sm font-bold text-[#1d1d1b] tracking-wide">
              Escala de calificación (1 a 5)
            </h3>
          </div>

          <div className="h-44 w-full flex items-center justify-center mb-3">
            {totalRatingsCount === 0 ? (
              <div className="text-xs text-neutral-400 text-center font-sans">
                Sin registros en los filtros seleccionados
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={ratingDistribution}
                  margin={{ top: 10, right: 10, left: -25, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E5E5" />
                  <XAxis
                    dataKey="rating"
                    stroke="#1d1d1b"
                    fontSize={10}
                    tickLine={false}
                    axisLine={{ stroke: "#C6C6C6", strokeWidth: 1 }}
                    className="font-sans font-bold"
                  />
                  <YAxis
                    stroke="#1d1d1b"
                    fontSize={9}
                    tickLine={false}
                    axisLine={{ stroke: "#C6C6C6", strokeWidth: 1 }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(0,0,0,0.03)" }}
                    content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        const num = payload[0].payload.rating;
                        return (
                          <div className="bg-[#ffffff] border-b border-r border-neutral-300 p-2 rounded-none text-xs shadow">
                            <p className="font-bold text-[#1d1d1b]">Calificación {num}</p>
                            <p className="text-neutral-500">
                              Respuestas: <strong className="text-[#1d1d1b]">{payload[0].value}</strong>
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="count" fill="#8C8C8C" radius={[1, 1, 0, 0]} maxBarSize={30}>
                    {ratingDistribution.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.rating >= 4 ? "#525252" : entry.rating >= 3 ? "#8C8C8C" : "#C6C6C6"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="flex justify-between items-center text-[10px] bg-white py-2 border-b border-neutral-100 font-sans">
          <span className="text-neutral-400 font-bold shrink-0">1 (Muy def.)</span>
          <div className="flex space-x-1.5 overflow-x-auto px-2">
            {ratingDistribution.map((item) => (
              <span
                key={item.rating}
                className="font-mono bg-neutral-100 text-neutral-700 px-1.5 py-0.5"
                title={`Calificación ${item.rating}`}
              >
                <strong>{item.rating}:</strong> {item.count}
              </span>
            ))}
          </div>
          <span className="text-[#1d1d1b] font-bold shrink-0">5 (Excelente)</span>
        </div>
      </motion.div>
    </div>
  );
}
