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

function formatRespCount(count: number): string {
  return `${count} ${count === 1 ? "respuesta" : "respuestas"}`;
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
    <div className="bg-white border border-neutral-300 rounded-xl p-4 flex flex-col justify-between shadow-2xs">
      <div>
        <div className="flex items-start justify-between gap-2 border-b border-neutral-200 pb-2.5 mb-3">
          <div>
            <h3 className="text-xs font-bold text-neutral-800">{title}</h3>
            {subtitle && <p className="text-[10px] text-neutral-500 mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[10px] font-mono text-neutral-600 bg-neutral-100 rounded-full px-2.5 py-0.5">
              {formatRespCount(validCount)}
            </span>
            {onToggleUnit && (
              <button
                type="button"
                onClick={onToggleUnit}
                className="text-[10px] font-bold px-2.5 py-0.5 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-100 cursor-pointer transition"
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
                  <span className="font-medium text-neutral-800 leading-snug">{item.label}</span>
                  <span className="font-mono text-[10px] text-neutral-600 shrink-0">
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

function StackedRatingChart({
  title,
  validCount,
  noAppliesCount,
  criteria
}: {
  title: string;
  validCount: number;
  noAppliesCount: number;
  criteria: CriterionMetric[];
}) {
  const activeCriteria = criteria.filter((c) => c.validCount > 0);
  if (activeCriteria.length === 0) return null;

  const scaleColors: Record<1 | 2 | 3 | 4 | 5, string> = {
    1: "bg-neutral-200",
    2: "bg-neutral-300",
    3: "bg-neutral-400",
    4: "bg-neutral-600",
    5: "bg-neutral-700"
  };

  return (
    <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-2.5 mb-3">
        <div>
          <h3 className="text-xs font-bold text-neutral-800">{title}</h3>
          <p className="text-[10px] text-neutral-500">
            Escala 1 (Muy deficiente) a 5 (Excelente) · Excluye No aplica ({formatRespCount(noAppliesCount)})
          </p>
        </div>
        <span className="text-[10px] font-mono text-neutral-600 bg-neutral-100 rounded-full px-2.5 py-0.5">
          {formatRespCount(validCount)}
        </span>
      </div>

      <div className="flex flex-wrap gap-3 text-[10px] text-neutral-600 mb-3">
        {([1, 2, 3, 4, 5] as const).map((n) => (
          <span key={n} className="inline-flex items-center gap-1">
            <span className={`w-2.5 h-2.5 rounded-xs inline-block ${scaleColors[n]}`} />
            <span>{n}</span>
          </span>
        ))}
      </div>

      <div className="space-y-2.5">
        {activeCriteria.map((c) => {
          const total = c.validCount || 1;
          return (
            <div key={c.label}>
              <div className="flex justify-between text-[11px] mb-1 gap-2">
                <span className="font-medium text-neutral-800 truncate">{c.label}</span>
                <span className="font-mono text-[10px] text-neutral-600 shrink-0">
                  {c.avg?.toFixed(2)} / 5 ({formatRespCount(c.validCount)})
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
                      title={`Nota ${rating}: ${c.distribution[rating]} (${pct}%)`}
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
          analytics.totalRows > 0
            ? Math.round((e.count / analytics.totalRows) * 100)
            : 0
      }));
  }, [analytics]);

  const topStrength = analytics.attendeeEval.bestAspect || analytics.exhibitorEval.bestAspect;
  const topBarrier = analytics.barriers.options[0];
  const topImprovement = analytics.attendeeImprovements.options[0];
  const topContent = analytics.futureContents.options[0];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-neutral-600">Total de respuestas recibidas</span>
          <div className="text-2xl font-bold text-neutral-800 mt-1">{analytics.totalRows}</div>
          <p className="text-[10px] text-neutral-500 mt-1">
            Participaron: {analytics.participatedCount} ({analytics.participatedPct}%) · No participaron: {analytics.modeCounts.no_participe} ({analytics.nonParticipatedPct}%)
          </p>
        </div>

        <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-neutral-600">Valoración promedio</span>
          <div className="text-2xl font-bold text-neutral-800 mt-1">
            {analytics.attendeeEval.overallAvg !== null
              ? `${analytics.attendeeEval.overallAvg.toFixed(2)} / 5`
              : "Sin datos"}
          </div>
          <p className="text-[10px] text-neutral-500 mt-1">
            Asistentes ({formatRespCount(analytics.attendeeEval.totalValidRatings)}) · Expositores:{" "}
            {analytics.exhibitorEval.overallAvg !== null
              ? `${analytics.exhibitorEval.overallAvg.toFixed(2)} / 5`
              : "Sin datos"}
          </p>
        </div>

        <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-neutral-600">Interés en presentar iniciativas</span>
          <div className="text-2xl font-bold text-neutral-800 mt-1">{analytics.interestedCount}</div>
          <p className="text-[10px] text-neutral-500 mt-1">
            {analytics.totalRows > 0
              ? `${Math.round((analytics.interestedCount / analytics.totalRows) * 100)}% del total de respuestas`
              : "0%"}
          </p>
        </div>

        <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
          <span className="text-[11px] font-semibold text-neutral-600">Requieren acompañamiento / apoyo</span>
          <div className="text-2xl font-bold text-neutral-800 mt-1">{analytics.needsSupportCount}</div>
          <p className="text-[10px] text-neutral-500 mt-1">
            Incluye apoyos de exposición y asesoría solicitada
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2.5 mb-3">
            <div>
              <h3 className="text-xs font-bold text-neutral-800">
                Modalidades de participación (1. ¿Cómo participaste en ferIA?)
              </h3>
              <p className="text-[10px] text-neutral-500">
                Haz clic en una modalidad para filtrar el tablero contextualmente.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleUnit}
              className="text-[10px] font-bold px-2.5 py-0.5 rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-100 cursor-pointer transition"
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
                  <span className="font-semibold text-neutral-800 group-hover:underline">
                    {m.label}
                  </span>
                  <span className="font-mono text-[10px] text-neutral-600">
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

        <div className="lg:col-span-6 bg-white border border-neutral-300 rounded-xl p-4 flex flex-col justify-between shadow-2xs">
          <div>
            <h3 className="text-xs font-bold text-neutral-800 border-b border-neutral-200 pb-2.5 mb-3">
              Lectura ejecutiva dinámica
            </h3>
            <ul className="space-y-2 text-xs text-neutral-700">
              <li>
                <strong className="text-neutral-800">Fortaleza principal:</strong>{" "}
                {topStrength
                  ? `${topStrength.label} (${topStrength.avg?.toFixed(2)} / 5 en ${formatRespCount(topStrength.validCount)}).`
                  : "Aún no hay calificaciones válidas registradas."}
              </li>
              <li>
                <strong className="text-neutral-800">Oportunidad de mejora destacada:</strong>{" "}
                {topImprovement
                  ? `${topImprovement.option} (${topImprovement.pctOfValidRespondents}% de ${formatRespCount(analytics.attendeeImprovements.validRespondents)}).`
                  : "Sin respuestas de mejora registradas."}
              </li>
              <li>
                <strong className="text-neutral-800">Barrera principal de no participación:</strong>{" "}
                {topBarrier
                  ? `${topBarrier.option} (${topBarrier.pctOfValidRespondents}% de ${formatRespCount(analytics.barriers.validRespondents)}).`
                  : "Sin registros de no participación con motivo."}
              </li>
              <li>
                <strong className="text-neutral-800">Preferencia futura líder:</strong>{" "}
                {topContent
                  ? `${topContent.option} (${topContent.pctOfValidRespondents}% de ${formatRespCount(analytics.futureContents.validRespondents)}).`
                  : "Sin preferencias futuras registradas."}
              </li>
            </ul>
          </div>
          <p className="text-[10px] text-neutral-500 mt-4 pt-2 border-t border-neutral-200">
            Los participantes de "Asistí y expuse" ({analytics.modeCounts.ambos}) se contabilizan una vez en totales generales y participan en los análisis de asistentes y expositores.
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
      <div className="flex items-center gap-2 border-b border-neutral-300 pb-3">
        <button
          type="button"
          onClick={() => setSubTab("asistentes")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
            subTab === "asistentes"
              ? "bg-neutral-700 text-white border-neutral-700"
              : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-100"
          }`}
        >
          Asistentes ({formatRespCount(analytics.attendees.length)})
        </button>
        <button
          type="button"
          onClick={() => setSubTab("expositores")}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition ${
            subTab === "expositores"
              ? "bg-neutral-700 text-white border-neutral-700"
              : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-100"
          }`}
        >
          Expositores ({formatRespCount(analytics.exhibitors.length)})
        </button>
      </div>

      {subTab === "asistentes" ? (
        !analytics.attendeeEval.hasData ? (
          <div className="bg-white border border-neutral-300 rounded-xl p-6 text-xs text-neutral-500">
            No hay calificaciones válidas de asistentes en la selección actual.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
                <span className="text-[11px] text-neutral-600 font-semibold">Valoración promedio</span>
                <div className="text-2xl font-bold text-neutral-800 mt-1">
                  {analytics.attendeeEval.overallAvg?.toFixed(2)} / 5
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  {formatRespCount(analytics.attendeeEval.totalValidRatings)} · {formatRespCount(analytics.attendeeEval.totalNoApplies)} No aplica
                </p>
              </div>
              <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
                <span className="text-[11px] text-neutral-600 font-semibold">Aspecto mejor valorado</span>
                <div className="text-sm font-bold text-neutral-800 mt-1">
                  {analytics.attendeeEval.bestAspect?.label || "-"}
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  Promedio: {analytics.attendeeEval.bestAspect?.avg?.toFixed(2)} / 5
                </p>
              </div>
              <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
                <span className="text-[11px] text-neutral-600 font-semibold">Aspecto con menor valoración</span>
                <div className="text-sm font-bold text-neutral-800 mt-1">
                  {analytics.attendeeEval.worstAspect?.label || "-"}
                </div>
                <p className="text-[10px] text-neutral-500 mt-1">
                  Promedio: {analytics.attendeeEval.worstAspect?.avg?.toFixed(2)} / 5
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6">
                <HorizontalBarList
                  title="Ranking de los 8 aspectos evaluados"
                  subtitle="Promedio en escala 1–5 (excluye No aplica)"
                  validCount={analytics.attendeeEval.totalValidRatings}
                  items={analytics.attendeeEval.items
                    .filter((i) => i.avg !== null)
                    .map((i) => ({
                      label: i.label,
                      count: i.validCount,
                      pct: Math.round(((i.avg || 0) / 5) * 100)
                    }))}
                  unitMode="pct"
                />
              </div>
              <div className="lg:col-span-6">
                <StackedRatingChart
                  title="Distribución de calificaciones (1 a 5)"
                  validCount={analytics.attendeeEval.totalValidRatings}
                  noAppliesCount={analytics.attendeeEval.totalNoApplies}
                  criteria={analytics.attendeeEval.items}
                />
              </div>
            </div>

            {analytics.attendeeImprovements.hasData && (
              <HorizontalBarList
                title="Aspectos que deberían mejorarse (próxima edición)"
                subtitle="Porcentaje sobre encuestados válidos del bloque"
                validCount={analytics.attendeeImprovements.validRespondents}
                items={mappedImprovements}
                unitMode={unitMode}
                onToggleUnit={onToggleUnit}
              />
            )}
          </div>
        )
      ) : !analytics.exhibitorEval.hasData ? (
        <div className="bg-white border border-neutral-300 rounded-xl p-6 text-xs text-neutral-500">
          No hay calificaciones válidas de expositores en la selección actual.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
              <span className="text-[11px] text-neutral-600 font-semibold">Valoración promedio expositores</span>
              <div className="text-2xl font-bold text-neutral-800 mt-1">
                {analytics.exhibitorEval.overallAvg?.toFixed(2)} / 5
              </div>
              <p className="text-[10px] text-neutral-500 mt-1">
                {formatRespCount(analytics.exhibitorEval.totalValidRatings)} · {formatRespCount(analytics.exhibitorEval.totalNoApplies)} No aplica
              </p>
            </div>
            <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
              <span className="text-[11px] text-neutral-600 font-semibold">Mejor aspecto de exposición</span>
              <div className="text-sm font-bold text-neutral-800 mt-1">
                {analytics.exhibitorEval.bestAspect?.label || "-"}
              </div>
              <p className="text-[10px] text-neutral-500 mt-1">
                Promedio: {analytics.exhibitorEval.bestAspect?.avg?.toFixed(2)} / 5
              </p>
            </div>
            <div className="bg-white border border-neutral-300 rounded-xl p-4 shadow-2xs">
              <span className="text-[11px] text-neutral-600 font-semibold">Aspecto expositor a reforzar</span>
              <div className="text-sm font-bold text-neutral-800 mt-1">
                {analytics.exhibitorEval.worstAspect?.label || "-"}
              </div>
              <p className="text-[10px] text-neutral-500 mt-1">
                Promedio: {analytics.exhibitorEval.worstAspect?.avg?.toFixed(2)} / 5
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6">
              <HorizontalBarList
                title="Ranking de los 8 aspectos como expositor"
                validCount={analytics.exhibitorEval.totalValidRatings}
                items={analytics.exhibitorEval.items
                  .filter((i) => i.avg !== null)
                  .map((i) => ({
                    label: i.label,
                    count: i.validCount,
                    pct: Math.round(((i.avg || 0) / 5) * 100)
                  }))}
                unitMode="pct"
              />
            </div>
            <div className="lg:col-span-6">
              <StackedRatingChart
                title="Distribución de calificaciones de expositores"
                validCount={analytics.exhibitorEval.totalValidRatings}
                noAppliesCount={analytics.exhibitorEval.totalNoApplies}
                criteria={analytics.exhibitorEval.items}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {analytics.exhibitorSupport.hasData && (
              <div className="lg:col-span-6">
                <HorizontalBarList
                  title="Apoyo requerido para preparar y presentar"
                  validCount
