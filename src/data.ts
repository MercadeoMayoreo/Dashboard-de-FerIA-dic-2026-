/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ParticipationMode = "asisti" | "expuse" | "ambos" | "no_participe";

export type NavPageId =
  | "panorama"
  | "evaluacion"
  | "barreras"
  | "proxima_edicion";

export interface FerIASurveyRow {
  rowIndex: number;
  submissionId: string;
  respondentId: string;
  submittedAt: string;
  correo: string;
  participacionRaw: string;
  mode: ParticipationMode;
  presentarProximaEdicion: string;
  comoDesarrollarProximas: string;
  sugerenciaMejora: string;
  raw: Record<string, string>;
}

export const BLOQUE_A_CRITERIOS = [
  "Relevancia de los temas",
  "Variedad de las iniciativas",
  "Claridad de las presentaciones",
  "Utilidad práctica de las soluciones",
  "Duración de las ponencias",
  "Organización y horarios",
  "Comunicación y acceso a la programación",
  "Calidad técnica de las transmisiones"
] as const;

export const BLOQUE_A_MEJORAS = [
  "Variedad y profundidad de los contenidos",
  "Claridad de las presentaciones",
  "Demostraciones prácticas",
  "Duración de las ponencias",
  "Horarios y distribución de las actividades",
  "Espacios para preguntas e interacción",
  "Comunicación y difusión",
  "Facilidad de acceso y participación",
  "Calidad técnica de las transmisiones",
  "No considero necesario realizar cambios",
  "Otro (especifica)"
] as const;

export const BLOQUE_B_CRITERIOS = [
  "Facilidad del proceso de postulación",
  "Claridad de los lineamientos",
  "Tiempo disponible para preparar la presentación",
  "Orientación y acompañamiento recibido",
  "Tiempo asignado para exponer",
  "Organización y cumplimiento de horarios",
  "Apoyo técnico durante la presentación",
  "Interacción con los asistentes"
] as const;

export const BLOQUE_B_APOYOS = [
  "Orientación para estructurar la presentación",
  "Apoyo técnico",
  "Mayor tiempo de preparación",
  "Ensayos previos",
  "Acompañamiento en el desarrollo del proyecto",
  "Mayor tiempo de exposición",
  "No necesité apoyo adicional",
  "Otro (especifica)"
] as const;

export const BLOQUE_B_APORTES = [
  "Dar visibilidad al trabajo que estoy desarrollando",
  "Recibir comentarios y sugerencias",
  "Identificar oportunidades de colaboración",
  "Generar interés en otros equipos por implementar mi solución",
  "Fortalecer mis habilidades de comunicación",
  "Motivarme a desarrollar nuevas iniciativas",
  "No identifiqué aportes significativos",
  "Otro (especifica)"
] as const;

export const BLOQUE_C_BARRERAS = [
  "Carga de trabajo",
  "Incompatibilidad de horarios",
  "Desconocimiento de la programación",
  "Dificultades técnicas",
  "Temas poco relacionados con mis actividades",
  "Falta de interés",
  "Otro (especifica)"
] as const;

export const BLOQUE_D_CONTENIDOS = [
  "Nuevas iniciativas desarrolladas por compañeros",
  "Demostraciones de herramientas en tiempo real",
  "Talleres prácticos de IA y automatización",
  "Charlas con especialistas",
  "Soluciones aplicables a diferentes áreas de la empresa",
  "Experiencias, resultados y aprendizajes de proyectos",
  "Mesas de trabajo",
  "Retos",
  "Asesoría para desarrollar nuevas iniciativas",
  "Otro (especifica)"
] as const;

export const BLOQUE_D_RECURSOS = [
  "Grabaciones",
  "Resúmenes de las iniciativas",
  "Guías y tutoriales",
  "Directorio de proyectos y sus responsables",
  "Espacios de consulta con los expositores",
  "Una comunidad interna de intercambio de conocimientos",
  "Seguimiento a los proyectos presentados",
  "Otro (especifica)"
] as const;

export const SAMPLE_FERIA_DATA: FerIASurveyRow[] = [
  {
    rowIndex: 1,
    submissionId: "SUB-001",
    respondentId: "R-001",
    submittedAt: "2026-12-09 09:30",
    correo: "ana.torres@empresa.com",
    participacionRaw: "Asistí.",
    mode: "asisti",
    presentarProximaEdicion: "Sí",
    comoDesarrollarProximas: "Sesiones híbridas con demos en vivo",
    sugerenciaMejora: "Publicar resúmenes ejecutivos por iniciativa",
    raw: {
      "1. ¿Cómo participaste en ferIA?": "Asistí.",
      "1. ¿Cómo evalúas los siguientes aspectos de ferIA? (1 = Muy deficiente; 2 = Deficiente; 3 = Aceptable; 4 = Buena; 5 = Excelente; No aplica) [Relevancia de los temas]": "5",
      "1. ¿Cómo evalúas los siguientes aspectos de ferIA? (1 = Muy deficiente; 2 = Deficiente; 3 = Aceptable; 4 = Buena; 5 = Excelente; No aplica) [Utilidad práctica de las soluciones]": "4",
      "2. ¿Qué aspectos deberíamos mejorar para la próxima edición? (Máximo tres opciones) (Demostraciones prácticas)": "Demostraciones prácticas",
      "4. ¿Te gustaría presentar una iniciativa en una próxima edición?": "Sí",
      "5. ¿Qué sugerencia nos darías para mejorar las próximas ediciones?": "Publicar resúmenes ejecutivos por iniciativa"
    }
  },
  {
    rowIndex: 2,
    submissionId: "SUB-002",
    respondentId: "R-002",
    submittedAt: "2026-12-09 11:05",
    correo: "carlos.mendoza@empresa.com",
    participacionRaw: "Expuse",
    mode: "expuse",
    presentarProximaEdicion: "Sí",
    comoDesarrollarProximas: "Espacios de mentoría previa para expositores",
    sugerenciaMejora: "Más tiempo de ensayo técnico previo",
    raw: {
      "1. ¿Cómo participaste en ferIA?": "Expuse",
      "1. ¿Cómo evalúas los siguientes aspectos de tu participación como expositor? (1 = Muy deficiente; 2 = Deficiente; 3 = Aceptable; 4 = Buena; 5 = Excelente; No aplica) [Apoyo técnico durante la presentación]": "5",
      "2. ¿Qué apoyo te habría permitido preparar y presentar mejor tu iniciativa? (Ensayos previos)": "Ensayos previos",
      "3. ¿Qué te aportó presentar tu iniciativa en ferIA? (Dar visibilidad al trabajo que estoy desarrollando)": "Dar visibilidad al trabajo que estoy desarrollando",
      "4. ¿Te gustaría presentar una iniciativa en una próxima edición?": "Sí",
      "5. ¿Qué sugerencia nos darías para mejorar las próximas ediciones?": "Más tiempo de ensayo técnico previo"
    }
  },
  {
    rowIndex: 3,
    submissionId: "SUB-003",
    respondentId: "R-003",
    submittedAt: "2026-12-09 14:20",
    correo: "luisa.paredes@empresa.com",
    participacionRaw: "Asistí y expuse",
    mode: "ambos",
    presentarProximaEdicion: "Sí",
    comoDesarrollarProximas: "Talleres prácticos y comunidad de intercambio",
    sugerenciaMejora: "Mantener el directorio de proyectos activos",
    raw: {
      "1. ¿Cómo participaste en ferIA?": "Asistí y expuse",
      "1. ¿Cómo evalúas los siguientes aspectos de ferIA? (1 = Muy deficiente; 2 = Deficiente; 3 = Aceptable; 4 = Buena; 5 = Excelente; No aplica) [Relevancia de los temas]": "4",
      "1. ¿Cómo evalúas los siguientes aspectos de tu participación como expositor? (1 = Muy deficiente; 2 = Deficiente; 3 = Aceptable; 4 = Buena; 5 = Excelente; No aplica) [Interacción con los asistentes]": "4",
      "4. ¿Te gustaría presentar una iniciativa en una próxima edición?": "Sí",
      "5. ¿Qué sugerencia nos darías para mejorar las próximas ediciones?": "Mantener el directorio de proyectos activos"
    }
  },
  {
    rowIndex: 4,
    submissionId: "SUB-004",
    respondentId: "R-004",
    submittedAt: "2026-12-09 16:00",
    correo: "diego.ruiz@empresa.com",
    participacionRaw: "No participé",
    mode: "no_participe",
    presentarProximaEdicion: "Sí",
    comoDesarrollarProximas: "Agenda publicada con anticipación y grabaciones",
    sugerenciaMejora: "Avisar con mayor antelación para bloquear agenda",
    raw: {
      "1. ¿Cómo participaste en ferIA?": "No participé",
      "1. ¿Qué factores te impidieron participar en ferIA? (Carga de trabajo)": "Carga de trabajo",
      "1. ¿Qué factores te impidieron participar en ferIA? (Incompatibilidad de horarios)": "Incompatibilidad de horarios",
      "2. ¿Qué recursos te gustaría tener disponibles después de ferIA? (Grabaciones)": "Grabaciones",
      "4. ¿Te gustaría presentar una iniciativa en una próxima edición?": "Sí",
      "5. ¿Qué sugerencia nos darías para mejorar las próximas ediciones?": "Avisar con mayor antelación para bloquear agenda"
    }
  }
];
