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
  exactAvg: number | null;
  avg: number | null;
  respondentCount: number;
  ratingEntriesCount: number;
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

function getUniqueRespondentKey(row: FerIASurveyRow, fallbackIndex: number): string {
  const mail = normalizeText(row.correo || "");
  if (mail && mail.includes("@")) return `mail:${mail}`;
  const respId = normalizeText(row.respondentId || "");
  if (respId) return `resp:${respId}`;
  const subId = normalizeText(row.submissionId || "");
  if (subId && !subId.startsWith("sub-")) return `sub:${subId}`;
  return `row:${row.rowIndex ?? fallbackIndex}`;
}

export function deduplicateRespondents(rows: FerIASurveyRow[]): FerIASurveyRow[] {
  const seen = new Set<string>();
  const unique: FerIASurveyRow[] = [];

  rows.forEach((row, idx) => {
    const key = getUniqueRespondentKey(row, idx);
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(row);
    }
  });

  return unique;
}

export function evaluateCriteria(
  uniqueRows: FerIASurveyRow[],
  criteria: readonly string[],
  questionPrefixHint: string
): {
  items: CriterionMetric[];
  respondentBaseCount: number;
  overallExactAvg: number | null;
  overallAvg: number | null;
  totalRatingEntries: number;
  totalNoApplies: number;
  bestAspects: CriterionMetric[];
  worstAspects: CriterionMetric[];
  hasData: boolean;
} {
  const respondentsWithAnyRating = new Set<string>();
  let totalRatingEntries = 0;
  let totalNoApplies = 0;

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

    uniqueRows.forEach((row, idx) => {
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
        totalNoApplies += 1;
        return;
      }
      if (isIgnoredPlaceholderValue(matchedRaw)) {
        missingCount += 1;
        return;
      }

      const rating = parseRating1To5(matchedRaw);
      if (rating !== null && rating >= 1 && rating <= 5) {
        validCount += 1;
        totalRatingEntries += 1;
        sum += rating;
        dist[rating as 1 | 2 | 3 | 4 | 5] += 1;
        respondentsWithAnyRating.add(getUniqueRespondentKey(row, idx));
      } else {
        missingCount += 1;
      }
    });

    const exactAvg = validCount > 0 ? sum / validCount : null;

    return {
      label: criterion,
      exactAvg,
      avg: exactAvg !== null ? Number(exactAvg.toFixed(2)) : null,
      respondentCount: validCount,
      ratingEntriesCount: validCount,
      noAppliesCount,
      missingCount,
      distribution: dist
    };
  });

  const ranked = [...items]
    .filter((i) => i.exactAvg !== null && i.respondentCount > 0)
    .sort((a, b) => (b.exactAvg ?? 0) - (a.exactAvg ?? 0));

  let bestAspects: CriterionMetric[] = [];
  let worstAspects: CriterionMetric[] = [];

  if (ranked.length > 0) {
    const maxExact = ranked[0].exactAvg as number;
    const minExact = ranked[ranked.length - 1].exactAvg as number;
    bestAspects = ranked.filter(
      (i) => i.exactAvg !== null && Math.abs((i.exactAvg as number) - maxExact) < 1e-9
    );
    worstAspects = ranked.filter(
      (i) => i.exactAvg !== null && Math.abs((i.exactAvg as number) - minExact) < 1e-9
    );
  }

  let overallExactSum = 0;
  let overallEntries = 0;
  items.forEach((i) => {
    if (i.exactAvg !== null && i.ratingEntriesCount > 0) {
      overallExactSum += i.exactAvg * i.ratingEntriesCount;
      overallEntries += i.ratingEntriesCount;
    }
  });

  const overallExactAvg = overallEntries > 0 ? overallExactSum / overallEntries : null;

  return {
    items,
    respondentBaseCount: respondentsWithAnyRating.size,
    overallExactAvg,
    overallAvg: overallExactAvg !== null ? Number(overallExactAvg.toFixed(2)) : null,
    totalRatingEntries,
    totalNoApplies,
    bestAspects,
    worstAspects,
    hasData: respondentsWithAnyRating.size > 0 && overallExactAvg !== null
  };
}

export function evaluateMultiSelect(
  uniqueRows: FerIASurveyRow[],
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

  uniqueRows.forEach((row) => {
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

function rowRequiresSupportForInitiative(row: FerIASurveyRow): boolean {
  for (const [colName, colVal] of Object.entries(row.raw || {})) {
    const cleanVal = String(colVal ?? "").trim();
    if (!cleanVal || isIgnoredPlaceholderValue(cleanVal)) continue;

    const colNorm = normalizeText(colName);
    const valNorm = normalizeText(cleanVal);

    const isInitiativeAccompanimentField =
      (colNorm.includes("acompanamiento") || colNorm.includes("asesoria")) &&
      (colNorm.includes("iniciativa") ||
        colNorm.includes("presentar") ||
        colNorm.includes("proxima") ||
        colNorm.includes("edicion"));

    if (isInitiativeAccompanimentField) {
      const isNegativeOrNoNeed =
        valNorm === "no" ||
        valNorm.startsWith("no ") ||
        valNorm.includes("no requiero") ||
        valNorm.includes("no necesito");

      if (!isNegativeOrNoNeed) {
        return true;
      }
    }

    if (
      valNorm.includes("acompanamiento") &&
      (valNorm.includes("iniciativa") ||
        valNorm.includes("presentar") ||
        valNorm.includes("proxima")) &&
      !valNorm.startsWith("no ") &&
      !valNorm.includes("no requiero") &&
      !valNorm.includes("no necesito")
    ) {
      return true;
    }
  }

  return false;
}

export function buildSurveyAnalytics(rows: FerIASurveyRow[]) {
  const uniqueRespondents = deduplicateRespondents(rows);

  const attendees = uniqueRespondents.filter(
    (r) => r.mode === "asisti" || r.mode === "ambos"
  );
  const exhibitors = uniqueRespondents.filter(
    (r) => r.mode === "expuse" || r.mode === "ambos"
  );
  const nonParticipants = uniqueRespondents.filter(
    (r) => r.mode === "no_participe"
  );

  const modeCounts: Record<ParticipationMode, number> = {
    asisti: uniqueRespondents.filter((r) => r.mode === "asisti").length,
    expuse: uniqueRespondents.filter((r) => r.mode === "expuse").length,
    ambos: uniqueRespondents.filter((r) => r.mode === "ambos").length,
    no_participe: nonParticipants.length
  };

  const participatedCount =
    modeCounts.asisti + modeCounts.expuse + modeCounts.ambos;
  const participatedPct =
    uniqueRespondents.length > 0
      ? Math.round((participatedCount / uniqueRespondents.length) * 100)
      : 0;
  const nonParticipatedPct =
    uniqueRespondents.length > 0
      ? Math.round((modeCounts.no_participe / uniqueRespondents.length) * 100)
      : 0;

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
    uniqueRespondents,
    BLOQUE_D_CONTENIDOS,
    "gustaria encontrar en las proximas ediciones",
    4
  );
  const futureResources = evaluateMultiSelect(
    uniqueRespondents,
    BLOQUE_D_RECURSOS,
    "recursos te gustaria tener disponibles"
  );

  const interestedRows = uniqueRespondents.filter((r) =>
    isAffirmative(r.presentarProximaEdicion)
  );
  const needsSupportRows = uniqueRespondents.filter(rowRequiresSupportForInitiative);
  const nonPartInterested = nonParticipants.filter((r) =>
    isAffirmative(r.presentarProximaEdicion)
  );

  const validSuggestions = uniqueRespondents
    .map((r) => r.sugerenciaMejora)
    .filter((s) => !isIgnoredPlaceholderValue(s));

  return {
    totalRespondents: uniqueRespondents.length,
    uniqueRespondents,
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
    nonPartInterestedCount: nonPartInterested.length,
    validSuggestionsCount: validSuggestions.length
  };
}
