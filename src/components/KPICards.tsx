/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { FerIASurveyRow, FERIA_EVAL_CRITERIA } from "../data";
import { getQuestionValue } from "../googleService";
import { Users, Star, Award, Sparkles } from "lucide-react";
import { motion } from "motion/react";

interface KPICardsProps {
  data: FerIASurveyRow[];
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

export default function KPICards({ data }: KPICardsProps) {
  const uniqueSubmissions = React.useMemo(() => {
    const seen = new Set<string>();
    return data.filter((row, index) => {
      const id = row.submissionId || `ROW-${index}`;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }, [data]);

  const stats = React.useMemo(() => {
    const totalLines = data.length;
    const totalUnique = uniqueSubmissions.length;

    // 1. Promedio general de evaluación ferIA (1-5)
    let scoreSum = 0;
    let scoreCount = 0;
    uniqueSubmissions.forEach((row) => {
      FERIA_EVAL_CRITERIA.forEach((criterion) => {
        const val = getQuestionValue(row, `[${criterion}]`);
        const score = parseScore1To5(val);
        if (score !== null) {
          scoreSum += score;
          scoreCount += 1;
        }
      });
    });
    const avgScore = scoreCount > 0 ? (scoreSum / scoreCount).toFixed(2) : "0.00";

    // 2. Forma de participación más frecuente
    const roleCounts: Record<string, number> = {};
    uniqueSubmissions.forEach((row) => {
      const role = (row.participacion || "Sin especificar").trim();
      roleCounts[role] = (roleCounts[role] || 0) + 1;
    });
    let topRole = "Sin datos";
    let topRoleCount = 0;
    Object.entries(roleCounts).forEach(([role, count]) => {
      if (count > topRoleCount) {
        topRoleCount = count;
        topRole = role;
      }
    });

    // 3. Interés en presentar iniciativa en próxima edición
    const interestedCount = uniqueSubmissions.filter((row) => {
      const ans = (row.presentarProximaEdicion || "").trim().toLowerCase();
      return ans === "sí" || ans === "si" || ans.startsWith("sí") || ans.startsWith("si");
    }).length;
    const interestedRate = totalUnique > 0 ? Math.round((interestedCount / totalUnique) * 100) : 0;

    return {
      totalLines,
      totalUnique,
      avgScore,
      scoreCount,
      topRole,
      topRoleCount,
      interestedCount,
      interestedRate
    };
  }, [data, uniqueSubmissions]);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0, transition: { type: "tween", duration: 0.25 } }
  };

  const cardsInfo = [
    {
      title: "Respuestas recibidas",
      value: stats.totalUnique,
      subtext: `${stats.totalLines} registros totales`,
      icon: <Users className="w-5 h-5 text-neutral-400" />,
      id: "kpi-respuestas-recibidas"
    },
    {
      title: "Promedio evaluación ferIA",
      value: `${stats.avgScore} / 5`,
      subtext: `${stats.scoreCount} calificaciones válidas (1–5)`,
      icon: <Star className="w-5 h-5 text-neutral-400" />,
      id: "kpi-promedio-feria"
    },
    {
      title: "Participación principal",
      value: stats.topRole,
      subtext: `${stats.topRoleCount} respuestas en este perfil`,
      icon: <Award className="w-5 h-5 text-neutral-400" />,
      id: "kpi-participacion-principal"
    },
    {
      title: "Presentar en próxima edición",
      value: `${stats.interestedRate}%`,
      subtext: `${stats.interestedCount} de ${stats.totalUnique} respondieron Sí`,
      icon: <Sparkles className="w-5 h-5 text-neutral-400" />,
      id: "kpi-proxima-edicion"
    }
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
      id="kpi-cards-grid"
    >
      {cardsInfo.map((card, idx) => (
        <motion.div
          key={idx}
          variants={itemVariants}
          id={card.id}
          className="bg-white p-4 flex flex-col justify-between h-28 border-0"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-[#1d1d1b] opacity-80">
              {card.title}
            </span>
            {card.icon}
          </div>
          <div className="my-1">
            <span className="text-2xl lg:text-3xl font-bold text-[#1d1d1b] tracking-tight truncate block">
              {card.value}
            </span>
          </div>
          <div className="text-[10px] text-neutral-500">
            {card.subtext}
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}
