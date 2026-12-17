/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { FerIASurveyRow, ParticipationMode } from "../data";
import {
  buildSurveyAnalytics,
  CriterionMetric,
  isIgnoredPlaceholderValue,
  OptionMetric
} from "../surveyAnalytics";
import { getQuestionValue, normalizeText } from "../googleService";

type AnalyticsBundle = ReturnType<typeof buildSurveyAnalytics>;

function formatColaboradores(count: number): string {
  return `${count} ${count === 1 ? "colaborador" : "colaboradores"}`;
}

function formatEscala(exactAvg: number | null): string {
  if (exactAvg === null || Number.isNaN(exactAvg)) return "Sin datos";
  return `${exactAvg.toFixed(2)} / 5`;
}

function HorizontalBarList({
  title,
  subtitle,
  validCount,
  items,
  unitMode,
  onToggleUnit,
  accentClass = "bg-neutral-700"
}: {
  title: string;
  subtitle?: string;
  validCount: number;
  items: { label: string; count: number; pct: number; notes?: string[] }[];
  unitMode: "count" | "pct";
  onToggleUnit?: () => void;
  accentClass?: string;
}) {
  if (!items || items.length === 0) return null;
  const maxVal = Math.max(
    1,
    ...items.map((i) => (unitMode === "count" ? i.count : i.pct))
  );

  return (
    <div className="bg-white border border-neutral-200 rounded-xl p-4 flex flex-col justify-between shadow-xs">
      <div>
        <div className="flex items-start justify-between gap-2 border-b border-neutral-100 pb-2.5 mb-3">
          <div>
            <h3 className="text-xs font-bold text-neutral-700">{title}</h3>
            {subtitle && <p className="text-[10px] text-neutral-500 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-medium text-neutral-600 bg-neutral-100 rounded-full px-2.5 py-0.5">
              {formatColaboradores(validCount)}
            </span>
            {onToggleUnit && (
              <button
                type="button"
                onClick={onToggleUnit}
                className="text-[10px] font-bold px-2.5 py-0.5 border border-neutral-300 rounded-md text-neutral-700 hover:bg-neutral-100 cursor-pointer transition"
              >
                {unitMode === "count" ? "Ver %" : "Ver #"}
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item, idx) => {
            const metricValue = unitMode === "count" ? item.count : item.pct;
            const widthPct = Math.min(100, Math.round((metricValue / maxVal) * 100));
            const cleanNotes = (item.notes || []).filter(
              (n) => !isIgnoredPlaceholderValue(n)
            );
            return (
              <div key={idx}>
                <div className="flex justify-between items-baseline text-[11px] mb-1 gap-2">
                  <span className="font-medium text-neutral-700 leading-snug">{item.label}</span>
                  <span className="text-[10px] text-neutral-600 shrink-0">
                    {unitMode === "count"
                      ? `${item.count} (${item.pct}%)`
                      : `${item.pct}% (${item.count})`}
                  </span>
                </div>
                <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`${accentClass} h-2 rounded-full transition-all duration-300`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                {cleanNotes.length > 0 && (
                  <div className="text-[10px] text-neutral-600 mt-1.5 pl-2.5 border-l-2 border-neutral-300 rounded-sm space-y-0.5">
                    {cleanNotes.map((note, nIdx) => (
                      <div key={nIdx}>{note}</div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RatingRankingChart({
  title,
  subtitle,
  criteria
}: {
  title: string;
  subtitle?: string;
  criteria: CriterionMetric[];
}) {
  const ordered = [...criteria]
    .filter((c) => c.exactAvg !== null && c.respondentCount > 0)
    .sort((a, b) => (b.exactAvg ?? 0) - (a.exactAvg ?? 0));

  if (ordered.length === 0) return null;

  return (
    <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
      <div className="border-b border-neutral-100 pb-2.5 mb-3">
        <h3 className="text-xs font-bold text-neutral-700">{title}</h3>
        {subtitle && <p className="text-[10px] text-neutral-500 mt-0.5">{subtitle}</p>}
      </div>

      <div className="space-y-2.5">
        {ordered.map((c) => {
          const widthPct = Math.min(100, Math.round(((c.exactAvg ?? 0) / 5) * 100));
          return (
            <div key={c.label}>
              <div className="flex justify-between text-[11px] mb-1 gap-2">
                <span className="font-medium text-neutral-700 truncate">{c.label}</span>
                <span className="text-[10px] font-semibold text-neutral-700 shrink-0">
                  {formatEscala(c.exactAvg)} · {formatColaboradores(c.respondentCount)}
                </span>
              </div>
              <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden">
                <div
                  className="bg-neutral-700 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StackedRatingDistributionChart({
  title,
  noAppliesCount,
  criteria
}: {
  title: string;
  noAppliesCount: number;
  criteria: CriterionMetric[];
}) {
  const ordered = [...criteria]
    .filter((c) => c.exactAvg !== null && c.respondentCount > 0)
    .sort((a, b) => (b.exactAvg ?? 0) - (a.exactAvg ?? 0));

  if (ordered.length === 0) return null;

  const scaleColors: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: "bg-neutral-300",
    2: "bg-neutral-400",
    3: "bg-neutral-500",
    4: "bg-neutral-600",
    5: "bg-neutral-700"
  };

  return (
    <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-2.5 mb-3">
        <div>
          <h3 className="text-xs font-bold text-neutral-700">{title}</h3>
          <p className="text-[10px] text-neutral-500">
            Escala 1 (Muy deficiente) a 5 (Excelente)
            {noAppliesCount > 0 ? ` · No aplica: ${formatColaboradores(noAppliesCount)}` : ""}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-[10px] text-neutral-600 mb-3">
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <span key={n} className="inline-flex items-center gap-1">
            <span className={`w-2.5 h-2.5 rounded-full inline-block ${scaleColors[n]}`} />
            <span>{n}</span>
          </span>
        ))}
      </div>

      <div className="space-y-2.5">
        {ordered.map((c) => {
          const total = c.respondentCount || 1;
          return (
            <div key={c.label}>
              <div className="flex justify-between text-[11px] mb-1 gap-2">
                <span className="font-medium text-neutral-700 truncate">{c.label}</span>
                <span className="text-[10px] text-neutral-600 shrink-0">
                  {formatColaboradores(c.respondentCount)}
                </span>
              </div>
              <div className="w-full h-2.5 bg-neutral-100 rounded-full flex overflow-hidden">
                {([1, 2, 3, 4, 5] as const).map((rating) => {
                  const pct = Math.round((c.distribution[rating] / total) * 100);
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={rating}
                      className={`${scaleColors[rating]} h-2.5`}
                      style={{ width: `${pct}%` }}
                      title={`Valoración ${rating}: ${formatColaboradores(c.distribution[rating])} (${pct}%)`}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PanoramaGeneralView({
  analytics,
  unitMode,
  onToggleUnit,
  onSelectMode
}: {
  analytics: AnalyticsBundle;
  unitMode: "count" | "pct";
  onToggleUnit: () => void;
  onSelectMode: (m: ParticipationMode | "all") => void;
}) {
  const modeItems = useMemo(() => {
    const entries: { key: ParticipationMode; label: string; count: number }[] = [
      { key: "asisti", label: "Asistí", count: analytics.modeCounts.asisti },
      { key: "expuse", label: "Expuse", count: analytics.modeCounts.expuse },
      { key: "ambos", label: "Asistí y expuse", count: analytics.modeCounts.ambos },
      { key: "no_participe", label: "No participé", count: analytics.modeCounts.no_participe }
    ];
    return entries
      .filter((e) => e.count > 0)
      .map((e) => ({
        key: e.key,
        label: e.label,
        count: e.count,
        pct:
          analytics.totalRespondents > 0
            ? Math.round((e.count / analytics.totalRespondents) * 100)
            : 0
      }));
  }, [analytics]);

  const strengthLabels = useMemo(() => {
    const bestAtt = analytics.attendeeEval.bestAspects;
    const bestExp = analytics.exhibitorEval.bestAspects;
    const candidates = [...bestAtt, ...bestExp];
    if (candidates.length === 0) return [];
    const maxExact = Math.max(...candidates.map((c) => c.exactAvg ?? 0));
    return candidates
      .filter((c) => Math.abs((c.exactAvg ?? 0) - maxExact) < 1e-9)
      .map((c) => `${c.label} (${formatEscala(c.exactAvg)})`);
  }, [analytics]);

  const improvementSummary = useMemo(() => {
    const parts: string[] = [];
    const attWorst = analytics.attendeeEval.worstAspects;
    const expWorst = analytics.exhibitorEval.worstAspects;

    if (attWorst.length > 0) {
      parts.push(
        `Asistentes con menor valoración en ${attWorst.map((w) => w.label).join(" y ")} (${formatEscala(attWorst[0].exactAvg)})`
      );
    }
    if (expWorst.length > 0) {
      parts.push(
        `Expositores con menor valoración en ${expWorst.map((w) => w.label).join(" y ")} (${formatEscala(expWorst[0].exactAvg)})`
      );
    }
    if (analytics.attendeeImprovements.options.length > 0) {
      const topImp = analytics.attendeeImprovements.options[0];
      parts.push(
        `mejora solicitada: ${topImp.option} (${topImp.pctOfValidRespondents}%)`
      );
    }
    if (analytics.validSuggestionsCount > 0) {
      parts.push(
        `respaldado por ${formatColaboradores(analytics.validSuggestionsCount)} con sugerencias abiertas`
      );
    }
    return parts;
  }, [analytics]);

  const topBarrier = analytics.barriers.options[0];
  const topContents = useMemo(() => {
    const opts = analytics.futureContents.options;
    if (opts.length === 0) return [];
    const topCount = opts[0].count;
    return opts.filter((o) => o.count === topCount);
  }, [analytics]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-neutral-600">Total de encuestados</span>
          <div className="text-2xl font-bold text-neutral-700 mt-1">{analytics.totalRespondents}</div>
          <p className="text-[10px] text-neutral-500 mt-1">
            Participaron: {analytics.participatedCount} ({analytics.participatedPct}%) · No participaron: {analytics.modeCounts.no_participe} ({analytics.nonParticipatedPct}%)
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-neutral-600">Promedio asistentes</span>
          <div className="text-2xl font-bold text-neutral-700 mt-1">
            {formatEscala(analytics.attendeeEval.overallExactAvg)}
          </div>
          <p className="text-[10px] text-neutral-500 mt-1">
            {formatColaboradores(analytics.attendeeEval.respondentBaseCount)}
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-neutral-600">Promedio expositores</span>
          <div className="text-2xl font-bold text-neutral-700 mt-1">
            {formatEscala(analytics.exhibitorEval.overallExactAvg)}
          </div>
          <p className="text-[10px] text-neutral-500 mt-1">
            {formatColaboradores(analytics.exhibitorEval.respondentBaseCount)}
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-neutral-600">Interés en presentar</span>
          <div className="text-2xl font-bold text-neutral-700 mt-1">{analytics.interestedCount}</div>
          <p className="text-[10px] text-neutral-500 mt-1">
            {analytics.totalRespondents > 0
              ? `${Math.round((analytics.interestedCount / analytics.totalRespondents) * 100)}% de encuestados`
              : "0%"}
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
          <span className="text-[11px] font-semibold text-neutral-600">Requieren acompañamiento / apoyo</span>
          <div className="text-2xl font-bold text-neutral-700 mt-1">{analytics.needsSupportCount}</div>
          <p className="text-[10px] text-neutral-500 mt-1">
            {formatColaboradores(analytics.needsSupportCount)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5 mb-3">
            <div>
              <h3 className="text-xs font-bold text-neutral-700">
                Modalidades de participación
              </h3>
              <p className="text-[10px] text-neutral-500">
                Selecciona una modalidad para filtrar las vistas.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleUnit}
              className="text-[10px] font-bold px-2.5 py-0.5 border border-neutral-300 rounded-md text-neutral-700 hover:bg-neutral-100 cursor-pointer transition"
            >
              {unitMode === "count" ? "Ver %" : "Ver #"}
            </button>
          </div>
          <div className="space-y-2.5">
            {modeItems.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => onSelectMode(m.key)}
                className="w-full text-left group cursor-pointer"
              >
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-semibold text-neutral-700 group-hover:underline">
                    {m.label}
                  </span>
                  <span className="text-[10px] text-neutral-600">
                    {unitMode === "count"
                      ? `${m.count} (${m.pct}%)`
                      : `${m.pct}% (${m.count})`}
                  </span>
                </div>
                <div className="w-full bg-neutral-100 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-neutral-700 h-2 rounded-full"
                    style={{ width: `${m.pct}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl p-4 flex flex-col justify-between shadow-xs">
          <div>
            <h3 className="text-xs font-bold text-neutral-700 border-b border-neutral-100 pb-2.5 mb-3">
              Lectura ejecutiva dinámica
            </h3>
            <ul className="space-y-2 text-xs text-neutral-700">
              <li>
                <strong>Fortalezas principales:</strong>{" "}
                {strengthLabels.length > 0
                  ? strengthLabels.join(" · ")
                  : "Aún no hay valoraciones registradas."}
              </li>
              <li>
                <strong>Oportunidades de mejora:</strong>{" "}
                {improvementSummary.length > 0
                  ? `${improvementSummary.join(" · ")}.`
                  : "Sin valoraciones ni sugerencias registradas."}
              </li>
              <li>
                <strong>Barrera principal de no participación:</strong>{" "}
                {topBarrier
                  ? `${topBarrier.option} (${topBarrier.pctOfValidRespondents}% de ${formatColaboradores(analytics.barriers.validRespondents)}).`
                  : "Sin motivos de no participación registrados."}
              </li>
              <li>
                <strong>Preferencias futuras líderes:</strong>{" "}
                {topContents.length > 0
                  ? `${topContents.map((c) => `${c.option} (${c.pctOfValidRespondents}%)`).join(" y ")} sobre ${formatColaboradores(analytics.futureContents.validRespondents)}.`
                  : "Sin preferencias futuras registradas."}
              </li>
            </ul>
          </div>
          <p className="text-[10px] text-neutral-500 mt-4 pt-2 border-t border-neutral-100">
            Quienes participaron como «Asistí y expuse» ({formatColaboradores(analytics.modeCounts.ambos)}) se contabilizan una sola vez en el total general y participan en los análisis de asistentes y expositores.
          </p>
        </div>
      </div>
    </div>
  );
}

export function EvaluacionExperienciaView({
  analytics,
  unitMode,
  onToggleUnit
}: {
  analytics: AnalyticsBundle;
  unitMode: "count" | "pct";
  onToggleUnit: () => void;
}) {
  const [subTab, setSubTab] = useState<"asistentes" | "expositores">("asistentes");
  const [chartView, setChartView] = useState<"ranking" | "distribucion">("ranking");

  const mappedImprovements = analytics.attendeeImprovements.options.map((o: OptionMetric) => ({
    label: o.option,
    count: o.count,
    pct: o.pctOfValidRespondents,
    notes: o.otherDetails
  }));

  const mappedSupport = analytics.exhibitorSupport.options.map((o: OptionMetric) => ({
    label: o.option,
    count: o.count,
    pct: o.pctOfValidRespondents,
    notes: o.otherDetails
  }));

  const mappedBenefits = analytics.exhibitorBenefits.options.map((o: OptionMetric) => ({
    label: o.option,
    count: o.count,
    pct: o.pctOfValidRespondents,
    notes: o.otherDetails
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("asistentes")}
            className={`px-3.5 py-1.5 text-xs font-bold border rounded-lg cursor-pointer transition ${
              subTab === "asistentes"
                ? "bg-neutral-700 text-white border-neutral-700"
                : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50"
            }`}
          >
            Asistentes ({formatColaboradores(analytics.attendeeEval.respondentBaseCount)})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("expositores")}
            className={`px-3.5 py-1.5 text-xs font-bold border rounded-lg cursor-pointer transition ${
              subTab === "expositores"
                ? "bg-neutral-700 text-white border-neutral-700"
                : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50"
            }`}
          >
            Expositores ({formatColaboradores(analytics.exhibitorEval.respondentBaseCount)})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setChartView("ranking")}
            className={`px-3 py-1.5 text-xs font-semibold border rounded-lg cursor-pointer transition ${
              chartView === "ranking"
                ? "bg-neutral-600 text-white border-neutral-600"
                : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50"
            }`}
          >
            Valoración promedio
          </button>
          <button
            type="button"
            onClick={() => setChartView("distribucion")}
            className={`px-3 py-1.5 text-xs font-semibold border rounded-lg cursor-pointer transition ${
              chartView === "distribucion"
                ? "bg-neutral-600 text-white border-neutral-600"
                : "bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50"
            }`}
          >
            Distribución de calificaciones
          </button>
        </div>
      </div>

      {subTab === "asistentes" ? (
        !analytics.attendeeEval.hasData ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-6 text-xs text-neutral-500">
            No hay valoraciones de asistentes en la selección actual.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
                <span className="text-[11px] text-neutral-600 font-semibold">Valoración promedio</span>
                <div className="text-2xl font-bold text-neutral-700 mt-1">
                  {formatEscala(analytics.attendeeEval.overallExactAvg)}
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  {formatColaboradores(analytics.attendeeEval.respondentBaseCount)}
                </p>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
                <span className="text-[11px] text-neutral-600 font-semibold">Aspectos mejor valorados</span>
                <div className="text-sm font-bold text-neutral-700 mt-1">
                  {analytics.attendeeEval.bestAspects.map((a) => a.label).join(" · ") || "-"}
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  Promedio: {formatEscala(analytics.attendeeEval.bestAspects[0]?.exactAvg ?? null)}
                </p>
              </div>
              <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
                <span className="text-[11px] text-neutral-600 font-semibold">Aspectos con menor valoración</span>
                <div className="text-sm font-bold text-neutral-700 mt-1">
                  {analytics.attendeeEval.worstAspects.map((a) => a.label).join(" · ") || "-"}
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  Promedio: {formatEscala(analytics.attendeeEval.worstAspects[0]?.exactAvg ?? null)}
                </p>
              </div>
            </div>

            {chartView === "ranking" ? (
              <RatingRankingChart
                title="Ranking de aspectos evaluados (escala 1 a 5)"
                subtitle="Ordenado de mayor a menor valoración"
                criteria={analytics.attendeeEval.items}
              />
            ) : (
              <StackedRatingDistributionChart
                title="Distribución de calificaciones (1 a 5)"
                noAppliesCount={analytics.attendeeEval.totalNoApplies}
                criteria={analytics.attendeeEval.items}
              />
            )}

            {analytics.attendeeImprovements.hasData && (
              <HorizontalBarList
                title="Aspectos que deberían mejorarse"
                validCount={analytics.attendeeImprovements.validRespondents}
                items={mappedImprovements}
                unitMode={unitMode}
                onToggleUnit={onToggleUnit}
              />
            )}
          </div>
        )
      ) : !analytics.exhibitorEval.hasData ? (
        <div className="bg-white border border-neutral-200 rounded-xl p-6 text-xs text-neutral-500">
          No hay valoraciones de expositores en la selección actual.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
              <span className="text-[11px] text-neutral-600 font-semibold">Valoración promedio</span>
              <div className="text-2xl font-bold text-neutral-700 mt-1">
                {formatEscala(analytics.exhibitorEval.overallExactAvg)}
              </div>
              <p className="text-[10px] text-neutral-500 mt-1">
                {formatColaboradores(analytics.exhibitorEval.respondentBaseCount)}
              </p>
            </div>
            <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
              <span className="text-[11px] text-neutral-600 font-semibold">Aspectos mejor valorados</span>
              <div className="text-sm font-bold text-neutral-700 mt-1">
                {analytics.exhibitorEval.bestAspects.map((a) => a.label).join(" · ") || "-"}
              </div>
              <p className="text-[10px] text-neutral-500 mt-1">
                Promedio: {formatEscala(analytics.exhibitorEval.bestAspects[0]?.exactAvg ?? null)}
              </p>
            </div>
            <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
              <span className="text-[11px] text-neutral-600 font-semibold">Aspectos con menor valoración</span>
              <div className="text-sm font-bold text-neutral-700 mt-1">
                {analytics.exhibitorEval.worstAspects.map((a) => a.label).join(" · ") || "-"}
              </div>
              <p className="text-[10px] text-neutral-500 mt-1">
                Promedio: {formatEscala(analytics.exhibitorEval.worstAspects[0]?.exactAvg ?? null)}
              </p>
            </div>
          </div>

          {chartView === "ranking" ? (
            <RatingRankingChart
              title="Ranking de aspectos como expositor (escala 1 a 5)"
              subtitle="Ordenado de mayor a menor valoración"
              criteria={analytics.exhibitorEval.items}
            />
          ) : (
            <StackedRatingDistributionChart
              title="Distribución de calificaciones de expositores (1 a 5)"
              noAppliesCount={analytics.exhibitorEval.totalNoApplies}
              criteria={analytics.exhibitorEval.items}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {analytics.exhibitorSupport.hasData && (
              <div className="lg:col-span-6">
                <HorizontalBarList
                  title="Apoyo requerido"
                  validCount={analytics.exhibitorSupport.validRespondents}
                  items={mappedSupport}
                  unitMode={unitMode}
                  onToggleUnit={onToggleUnit}
                />
              </div>
            )}
            {analytics.exhibitorBenefits.hasData && (
              <div className="lg:col-span-6">
                <HorizontalBarList
                  title="Beneficios y aportes de presentar iniciativas"
                  validCount={analytics.exhibitorBenefits.validRespondents}
                  items={mappedBenefits}
                  unitMode={unitMode}
                  onToggleUnit={onToggleUnit}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function BarrerasOportunidadesView({
  rows,
  analytics,
  unitMode,
  onToggleUnit
}: {
  rows: FerIASurveyRow[];
  analytics: AnalyticsBundle;
  unitMode: "count" | "pct";
  onToggleUnit: () => void;
}) {
  const crossMatrix = useMemo(() => {
    const modes: { key: ParticipationMode; label: string }[] = [
      { key: "asisti", label: "Asistí" },
      { key: "expuse", label: "Expuse" },
      { key: "ambos", label: "Asistí y expuse" },
      { key: "no_participe", label: "No participé" }
    ];
    return modes.map((m) => {
      const subset = analytics.uniqueRespondents.filter((r) => r.mode === m.key);
      const siCount = subset.filter((r) =>
        normalizeText(r.presentarProximaEdicion).startsWith("si")
      ).length;
      return {
        label: m.label,
        total: subset.length,
        siCount
      };
    });
  }, [analytics.uniqueRespondents]);

  const nonPartInterestedList = analytics.nonParticipants.filter((r) =>
    normalizeText(r.presentarProximaEdicion).startsWith("si")
  );

  const otherBarrierNotes = Array.from(
    new Set(
      analytics.barriers.options
        .flatMap((o) => o.otherDetails)
        .filter((n) => !isIgnoredPlaceholderValue(n))
    )
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6">
          {analytics.barriers.hasData ? (
            <HorizontalBarList
              title="Ranking de motivos de no participación"
              validCount={analytics.barriers.validRespondents}
              items={analytics.barriers.options.map((o) => ({
                label: o.option,
                count: o.count,
                pct: o.pctOfValidRespondents,
                notes: o.otherDetails
              }))}
              unitMode={unitMode}
              onToggleUnit={onToggleUnit}
            />
          ) : (
            <div className="bg-white border border-neutral-200 rounded-xl p-4 text-xs text-neutral-500">
              Sin motivos de no participación registrados.
            </div>
          )}
        </div>

        <div className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
          <h3 className="text-xs font-bold text-neutral-700 border-b border-neutral-100 pb-2.5 mb-3">
            Cruce: Modalidad anterior vs. Intención futura de exponer
          </h3>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-[10px] text-neutral-500">
                <th className="py-2">Modalidad</th>
                <th className="py-2 text-right">Encuestados</th>
                <th className="py-2 text-right">Interesados en exponer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {crossMatrix.map((row) => (
                <tr key={row.label}>
                  <td className="py-2 font-medium text-neutral-700">{row.label}</td>
                  <td className="py-2 text-right">{row.total}</td>
                  <td className="py-2 text-right font-bold text-neutral-700">{row.siCount}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-4 pt-3 border-t border-neutral-100 text-xs space-y-2">
            <div>
              <strong>No participaron pero quieren exponer:</strong>{" "}
              {formatColaboradores(nonPartInterestedList.length)}.
            </div>
            <div>
              <strong>Potenciales expositores que requieren apoyo o acompañamiento:</strong>{" "}
              {formatColaboradores(analytics.needsSupportCount)}.
            </div>
            {otherBarrierNotes.length > 0 && (
              <div className="text-[11px] text-neutral-700">
                <strong className="block mb-1">Respuestas en «Otro»:</strong>
                <div className="space-y-0.5 pl-2.5 border-l-2 border-neutral-300 rounded-sm">
                  {otherBarrierNotes.map((note, i) => (
                    <div key={i}>{note}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProximaFeriaView({
  rows,
  analytics,
  unitMode,
  onToggleUnit
}: {
  rows: FerIASurveyRow[];
  analytics: AnalyticsBundle;
  unitMode: "count" | "pct";
  onToggleUnit: () => void;
}) {
  const uniqueRows = analytics.uniqueRespondents;

  const suggestions = uniqueRows
    .map((r) => r.sugerenciaMejora)
    .filter((s) => !isIgnoredPlaceholderValue(s));

  const themes = useMemo(() => {
    const buckets: Record<string, number> = {
      "Contenidos, talleres y demos": 0,
      "Horarios, agenda y duración": 0,
      "Difusión, comunicación y acceso": 0,
      "Seguimiento, grabación y comunidad": 0,
      "Otras sugerencias": 0
    };

    suggestions.forEach((txt) => {
      const n = normalizeText(txt);
      if (n.includes("taller") || n.includes("demo") || n.includes("tema") || n.includes("ia")) {
        buckets["Contenidos, talleres y demos"] += 1;
      } else if (n.includes("hora") || n.includes("tiempo") || n.includes("agenda")) {
        buckets["Horarios, agenda y duración"] += 1;
      } else if (n.includes("difus") || n.includes("comunic") || n.includes("aviso") || n.includes("acceso")) {
        buckets["Difusión, comunicación y acceso"] += 1;
      } else if (n.includes("grab") || n.includes("seguim") || n.includes("comunid") || n.includes("directorio")) {
        buckets["Seguimiento, grabación y comunidad"] += 1;
      } else {
        buckets["Otras sugerencias"] += 1;
      }
    });

    const total = suggestions.length || 1;
    return Object.entries(buckets)
      .filter(([, count]) => count > 0)
      .map(([label, count]) => ({
        label,
        count,
        pct: Math.round((count / total) * 100)
      }))
      .sort((a, b) => b.count - a.count);
  }, [suggestions]);

  const actionRows = useMemo(() => {
    const list: { hallazgo: string; oportunidad: string; accion: string }[] = [];
    if (analytics.attendeeImprovements.options[0]) {
      const top = analytics.attendeeImprovements.options[0];
      list.push({
        hallazgo: `${top.option} lidera las mejoras de asistentes (${top.pctOfValidRespondents}%).`,
        oportunidad: "Elevar la aplicación práctica en próximas sesiones.",
        accion: "Incorporar demostraciones guiadas y casos reales por área."
      });
    }
    if (analytics.barriers.options[0]) {
      const topB = analytics.barriers.options[0];
      list.push({
        hallazgo: `${topB.option} es la barrera principal de no participación (${topB.pctOfValidRespondents}%).`,
        oportunidad: "Ampliar el alcance a quienes no pudieron conectarse en vivo.",
        accion: "Publicar agenda anticipada y habilitar grabaciones y resúmenes."
      });
    }
    if (analytics.futureResources.options[0]) {
      const topR = analytics.futureResources.options[0];
      list.push({
        hallazgo: `${topR.option} es el recurso posterior más solicitado (${topR.pctOfValidRespondents}%).`,
        oportunidad: "Sostener el intercambio de conocimiento tras el evento.",
        accion: "Centralizar materiales, contactos de expositores y seguimiento."
      });
    }
    if (suggestions.length > 0) {
      list.push({
        hallazgo:
          "Oportunidades identificadas en comentarios: mejorar la planificación de horarios, la difusión anticipada, el soporte técnico y el seguimiento de las iniciativas.",
        oportunidad: "Resolver fricciones operativas reportadas por los colaboradores.",
        accion: "Establecer cronograma previo, canales claros de difusión y seguimiento post-ferIA."
      });
    }
    return list;
  }, [analytics, suggestions.length]);

  const openResponses = uniqueRows
    .map((r) => {
      const rawFormat =
        r.comoDesarrollarProximas ||
        getQuestionValue(r, "desarrollaran las próximas ediciones");
      const formatAns = isIgnoredPlaceholderValue(rawFormat) ? "" : rawFormat.trim();
      const suggestionAns = isIgnoredPlaceholderValue(r.sugerenciaMejora)
        ? ""
        : r.sugerenciaMejora.trim();

      return {
        participacionRaw: r.participacionRaw,
        formatAns,
        suggestionAns
      };
    })
    .filter((item) => Boolean(item.formatAns || item.suggestionAns));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {analytics.futureContents.hasData && (
          <div className="lg:col-span-6">
            <HorizontalBarList
              title="Contenidos y actividades solicitadas"
              validCount={analytics.futureContents.validRespondents}
              items={analytics.futureContents.options.map((o) => ({
                label: o.option,
                count: o.count,
                pct: o.pctOfValidRespondents,
                notes: o.otherDetails
              }))}
              unitMode={unitMode}
              onToggleUnit={onToggleUnit}
            />
          </div>
        )}

        {analytics.futureResources.hasData && (
          <div className="lg:col-span-6">
            <HorizontalBarList
              title="Recursos posteriores al evento"
              validCount={analytics.futureResources.validRespondents}
              items={analytics.futureResources.options.map((o) => ({
                label: o.option,
                count: o.count,
                pct: o.pctOfValidRespondents,
                notes: o.otherDetails
              }))}
              unitMode={unitMode}
              onToggleUnit={onToggleUnit}
            />
          </div>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="bg-white border border-neutral-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5 mb-3">
            <h3 className="text-xs font-bold text-neutral-700">
              Análisis temático de sugerencias abiertas
            </h3>
            <span className="text-[10px] font-medium text-neutral-600 bg-neutral-100 rounded-full px-2.5 py-0.5">
              {formatColaboradores(suggestions.length)}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {themes.map((t) => (
              <div key={t.label} className="border border-neutral-200 rounded-lg p-3 bg-neutral-50/50">
                <div className="text-xs font-semibold text-neutral-700">{t.label}</div>
                <div className="text-lg font-bold text-neutral-700 mt-1">
                  {t.count}{" "}
                  <span className="text-xs font-normal text-neutral-500">({t.pct}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {actionRows.length > 0 && (
        <div className="bg-white border border-neutral-200 rounded-xl p-4 overflow-x-auto shadow-xs">
          <h3 className="text-xs font-bold text-neutral-700 border-b border-neutral-100 pb-2.5 mb-3">
            Hallazgos, oportunidades y acciones para próximas ediciones
          </h3>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-[10px] text-neutral-500">
                <th className="py-2 pr-3">Hallazgo</th>
                <th className="py-2 pr-3">Oportunidad</th>
                <th className="py-2">Acción propuesta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {actionRows.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 pr-3 font-medium text-neutral-700">{item.hallazgo}</td>
                  <td className="py-2.5 pr-3 text-neutral-600">{item.oportunidad}</td>
                  <td className="py-2.5 text-neutral-600">{item.accion}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="bg-white border border-neutral-200 rounded-xl p-4 overflow-x-auto shadow-xs">
        <div className="flex items-center justify-between border-b border-neutral-100 pb-2.5 mb-3">
          <h3 className="text-xs font-bold text-neutral-700">
            Respuestas originales
          </h3>
          <span className="text-[10px] font-medium text-neutral-600 bg-neutral-100 rounded-full px-2.5 py-0.5">
            {formatColaboradores(openResponses.length)}
          </span>
        </div>
        {openResponses.length === 0 ? (
          <p className="text-xs text-neutral-500">Sin respuestas abiertas registradas.</p>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-[10px] text-neutral-500">
                <th className="py-2 pr-3">Participante</th>
                <th className="py-2 pr-3">Modalidad</th>
                <th className="py-2 pr-3">Cómo desarrollar próximas</th>
                <th className="py-2">Sugerencia de mejora</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {openResponses.map((r, idx) => (
                <tr key={idx}>
                  <td className="py-2 pr-3 text-neutral-500">Encuestado {idx + 1}</td>
                  <td className="py-2 pr-3 font-semibold text-neutral-700">{r.participacionRaw}</td>
                  <td className="py-2 pr-3 text-neutral-600">
                    {r.formatAns || "-"}
                  </td>
                  <td className="py-2 text-neutral-600">{r.suggestionAns || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
