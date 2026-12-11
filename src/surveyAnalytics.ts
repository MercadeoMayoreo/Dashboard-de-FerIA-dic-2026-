/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  FerIASurveyRow,
  ParticipationMode,
  BLOQUE_A_CRITERIOS,
  BLOQUE_A_MEJORAS,
  BLOQUE_B_CRITERIOS,
  BLOQUE_B_APOYOS,
  BLOQUE_B_APORTES,
  BLOQUE_C_BARRERAS,
  BLOQUE_D_CONTENIDOS,
  BLOQUE_D_RECURSOS
} from "./data";
import { getQuestionValue, normalizeCompact, normalizeText } from "./googleService";

export interface CriterionMetric {
  label: string;
  avg: number | null;
  validCount: number;
  noAppliesCount: number;
  missingCount: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

export interface OptionMetric {
  option: string;
  count: number;
  pctOfValidRespondents: number;
  otherDetails: string[];
}

export interface MultiSelectResult {
  options: OptionMetric[];
  validRespondents: number;
  totalSelections: number;
  hasData: boolean;
  inconsistencyCount: number;
}

export function isIgnoredPlaceholderValue(val: string): boolean {
  const norm = normalizeText(val || "");
  if (!norm) return true;
  return (
    norm === "true" ||
    norm === "false" ||
    norm === "na" ||
    norm === "n a" ||
    norm === "no aplica" ||
    norm === "-" ||
    norm === "sin respuesta"
  );
}

export function parseRating1To5(val: string): number | null {
  const clean = (val || "").trim();
  if (!clean || isIgnoredPlaceholderValue(clean)) return null;

  const leading = clean.match(/^([1-5])(?:\s*[-=.)]|\s|$)/);
  if (leading) return parseInt(leading[1], 10);

  const solo = clean.match(/^([1-5])$/);
  if (solo) return parseInt(solo[1], 10);

  return null;
}

export function isNoAppliesValue(val: string): boolean {
  const norm = normalizeText(val || "");
  return norm.includes("no aplica") || norm === "n a" || norm === "na";
}

export function isAffirmative(val: string): boolean {
  const norm = normalizeText(val || "");
  return norm === "si" || norm.startsWith("si ") || norm.startsWith("siempre");
}

export function evaluateCriteria(
  rows: FerIASurveyRow[],
  criteria: readonly string[],
  questionPrefixHint: string
): {
  items: CriterionMetric[];
  overallAvg: number | null;
  totalValidRatings: number;
  totalNoApplies: number;
  bestAspect: CriterionMetric | null;
  worstAspect: CriterionMetric | null;
  hasData: boolean;
} {
  const items: CriterionMetric[] = criteria.map((criterion) => {
    const dist: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0
    };
    let validCount = 0;
    let noAppliesCount = 0;
    let missingCount = 0;
    let sum = 0;

    const critCompact = normalizeCompact(criterion);
    const hintCompact = normalizeCompact(questionPrefixHint);

    rows.forEach((row) => {
      let matchedRaw = "";
      for (const [k, v] of Object.entries(row.raw || {})) {
        const kc = normalizeCompact(k);
        if (kc.includes(critCompact) && (!hintCompact || kc.includes(hintCompact))) {
          matchedRaw = String(v ?? "").trim();
          break;
        }
      }
      if (!matchedRaw) {
        matchedRaw = getQuestionValue(row, `[${criterion}]`);
      }

      if (!matchedRaw) {
        missingCount += 1;
        return;
      }
      if (isNoAppliesValue(matchedRaw)) {
        noAppliesCount += 1;
        return;
      }
      if (isIgnoredPlaceholderValue(matchedRaw)) {
        missingCount += 1;
        return;
      }

      const rating = parseRating1To5(matchedRaw);
      if (rating !== null && rating >= 1 && rating <= 5) {
        validCount += 1;
        sum += rating;
        dist[rating as 1 | 2 | 3 | 4 | 5] += 1;
      } else {
        missingCount += 1;
      }
    });

    return {
      label: criterion,
      avg: validCount > 0 ? Number((sum / validCount).toFixed(2)) : null,
      validCount,
      noAppliesCount,
      missingCount,
      distribution: dist
    };
  });

  const ranked = [...items]
    .filter((i) => i.avg !== null && i.validCount > 0)
    .sort((a, b) => (b.avg ?? 0) - (a.avg ?? 0));

  const totalValidRatings = items.reduce((acc, i) => acc + i.validCount, 0);
  const totalNoApplies = items.reduce((acc, i) => acc + i.noAppliesCount, 0);
  const weightedSum = items.reduce(
    (acc, i) => acc + (i.avg !== null ? i.avg * i.validCount : 0),
    0
  );

  return {
    items,
    overallAvg:
      totalValidRatings > 0 ? Number((weightedSum / totalValidRatings).toFixed(2)) : null,
    totalValidRatings,
    totalNoApplies,
    bestAspect: ranked.length > 0 ? ranked[0] : null,
    worstAspect: ranked.length > 0 ? ranked[ranked.length - 1] : null,
    hasData: totalValidRatings > 0
  };
}

export function evaluateMultiSelect(
  rows: FerIASurveyRow[],
  options: readonly string[],
  questionStem: string,
  maxAllowed?: number
): MultiSelectResult {
  const counts: Record<string, number> = {};
  const otherDetails: Record<string, string[]> = {};
  options.forEach((opt) => {
    counts[opt] = 0;
    otherDetails[opt] = [];
  });

  let validRespondents = 0;
  let inconsistencyCount = 0;
  const stemCompact = normalizeCompact(questionStem);

  rows.forEach((row) => {
    const selectedForRow = new Set<string>();

    for (const [colName, colVal] of Object.entries(row.raw || {})) {
      const valTrim = String(colVal ?? "").trim();
      if (!valTrim) continue;
      const colCompact = normalizeCompact(colName);
      if (!stemCompact || colCompact.includes(stemCompact)) {
        for (const opt of options) {
          const optCompact = normalizeCompact(opt);
          const optBase = normalizeCompact(opt.replace(/\(especifica\)/i, ""));
          const matchesOptionCol =
            colCompact.includes(optCompact) ||
            (optBase.length > 5 && colCompact.includes(optBase));

          if (matchesOptionCol) {
            const normVal = normalizeText(valTrim);
            const isExplicitFalse =
              normVal === "no" ||
              normVal === "false" ||
              normVal === "0" ||
              normVal === "no seleccionado" ||
              normVal === "no aplica";

            if (!isExplicitFalse) {
              selectedForRow.add(opt);
              if (normalizeCompact(opt).includes("otro") && !isIgnoredPlaceholderValue(valTrim)) {
                const lowerOpt = normalizeText(opt.replace(/\(especifica\)/i, ""));
                if (normalizeText(valTrim) !== lowerOpt && valTrim.length > 1) {
                  otherDetails[opt].push(valTrim);
                }
              }
            }
          }
        }
      }
    }

    const mainVal = getQuestionValue(row, questionStem);
    if (mainVal && !mainVal.startsWith("http") && !isIgnoredPlaceholderValue(mainVal)) {
      const tokens = mainVal
        .split(/\r?\n|;|,(?![^(]*\))/)
        .map((t) => t.trim())
        .filter((t) => Boolean(t) && !isIgnoredPlaceholderValue(t));

      tokens.forEach((tok) => {
        const tokCompact = normalizeCompact(tok);
        const matched = options.find((opt) => {
          const optCompact = normalizeCompact(opt);
          return tokCompact === optCompact || tokCompact.includes(optCompact);
        });
        if (matched) {
          selectedForRow.add(matched);
        } else if (tok.length > 1) {
          const otroKey = options.find((o) => normalizeCompact(o).includes("otro"));
          if (otroKey) {
            selectedForRow.add(otroKey);
            otherDetails[otroKey].push(tok);
          }
        }
      });
    }

    if (selectedForRow.size > 0) {
      validRespondents += 1;
      if (maxAllowed && selectedForRow.size > maxAllowed) {
        inconsistencyCount += 1;
      }
      selectedForRow.forEach((opt) => {
        counts[opt] = (counts[opt] || 0) + 1;
      });
    }
  });

  const orderedOptions: OptionMetric[] = options
    .map((option) => {
      const count = counts[option] || 0;
      return {
        option,
        count,
        pctOfValidRespondents:
          validRespondents > 0 ? Math.round((count / validRespondents) * 100) : 0,
        otherDetails: Array.from(new Set(otherDetails[option] || []))
      };
    })
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count);

  const totalSelections = orderedOptions.reduce((acc, i) => acc + i.count, 0);

  return {
    options: orderedOptions,
    validRespondents,
    totalSelections,
    hasData: orderedOptions.length > 0 && validRespondents > 0,
    inconsistencyCount
  };
}

export function buildSurveyAnalytics(rows: FerIASurveyRow[]) {
  const attendees = rows.filter((r) => r.mode === "asisti" || r.mode === "ambos");
  const exhibitors = rows.filter((r) => r.mode === "expuse" || r.mode === "ambos");
  const nonParticipants = rows.filter((r) => r.mode === "no_participe");

  const modeCounts: Record<ParticipationMode, number> = {
    asisti: rows.filter((r) => r.mode === "asisti").length,
    expuse: rows.filter((r) => r.mode === "expuse").length,
    ambos: rows.filter((r) => r.mode === "ambos").length,
    no_participe: nonParticipants.length
  };

  const participatedCount =
    modeCounts.asisti + modeCounts.expuse + modeCounts.ambos;
  const participatedPct =
    rows.length > 0 ? Math.round((participatedCount / rows.length) * 100) : 0;
  const nonParticipatedPct =
    rows.length > 0 ? Math.round((modeCounts.no_participe / rows.length) * 100) : 0;

  const attendeeEval = evaluateCriteria(
    attendees,
    BLOQUE_A_CRITERIOS,
    "aspectosdeferia"
  );
  const attendeeImprovements = evaluateMultiSelect(
    attendees,
    BLOQUE_A_MEJORAS,
    "aspectosdeberiamosmejorar",
    3
  );

  const exhibitorEval = evaluateCriteria(
    exhibitors,
    BLOQUE_B_CRITERIOS,
    "participacioncomoexpositor"
  );
  const exhibitorSupport = evaluateMultiSelect(
    exhibitors,
    BLOQUE_B_APOYOS,
    "apoyotehabriapermitido"
  );
  const exhibitorBenefits = evaluateMultiSelect(
    exhibitors,
    BLOQUE_B_APORTES,
    "aportopresentartuiniciativa"
  );

  const barriers = evaluateMultiSelect(
    nonParticipants,
    BLOQUE_C_BARRERAS,
    "factores te impidieron"
  );

  const futureContents = evaluateMultiSelect(
    rows,
    BLOQUE_D_CONTENIDOS,
    "gustaria encontrar en las proximas ediciones",
    4
  );
  const futureResources = evaluateMultiSelect(
    rows,
    BLOQUE_D_RECURSOS,
    "recursos te gustaria tener disponibles"
  );

  const interestedRows = rows.filter((r) => isAffirmative(r.presentarProximaEdicion));
  const needsSupportRows = rows.filter((r) => {
    const apoyo = getQuestionValue(r, "apoyo te habría permitido");
    const asesoria = getQuestionValue(r, "asesoría para desarrollar");
    const hasValidApoyo =
      Boolean(apoyo) &&
      !isIgnoredPlaceholderValue(apoyo) &&
      !normalizeText(apoyo).includes("no necesite");
    const hasValidAsesoria =
      Boolean(asesoria) && !isIgnoredPlaceholderValue(asesoria);
    return hasValidApoyo || hasValidAsesoria;
  });

  const nonPartInterested = nonParticipants.filter((r) =>
    isAffirmative(r.presentarProximaEdicion)
  );

  return {
    totalRows: rows.length,
    modeCounts,
    participatedCount,
    participatedPct,
    nonParticipatedPct,
    attendees,
    exhibitors,
    nonParticipants,
    attendeeEval,
    attendeeImprovements,
    exhibitorEval,
    exhibitorSupport,
    exhibitorBenefits,
    barriers,
    futureContents,
    futureResources,
    interestedCount: interestedRows.length,
    needsSupportCount: needsSupportRows.length,
    nonPartInterestedCount: nonPartInterested.length
  };
}
