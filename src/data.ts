/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface FerIASurveyRow {
  submissionId: string;
  respondentId: string;
  submittedAt: string;
  correo: string;
  participacion: string;
  presentarProximaEdicion: string;
  comoDesarrollarProximas: string;
  sugerenciaMejora: string;
  /** Todas las columnas originales del Sheet clave -> valor */
  raw: Record<string, string>;
}

export const FERIA_EVAL_CRITERIA = [
  "Relevancia de los temas",
  "Variedad de las iniciativas",
  "Claridad de las presentaciones",
  "Utilidad práctica de las soluciones",
  "Duración de las ponencias",
  "Organización y horarios",
  "Comunicación y acceso a la programación",
  "Calidad técnica de las transmisiones"
] as const;

export const FERIA_IMPROVEMENT_OPTIONS = [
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

export const EXPOSITOR_EVAL_CRITERIA = [
  "Facilidad del proceso de postulación",
  "Claridad de los lineamientos",
  "Tiempo disponible para preparar la presentación",
  "Orientación y acompañamiento recibido",
  "Tiempo asignado para exponer",
  "Organización y cumplimiento de horarios",
  "Apoyo técnico durante la presentación",
  "Interacción con los asistentes"
] as const;

export const SAMPLE_FERIA_DATA: FerIASurveyRow[] = [
  {
    submissionId: "SUB-001",
    respondentId: "RESP-001",
    submittedAt: "2026-12-10 10:15",
    correo: "ana.torres@empresa.com",
    participacion: "Asistente",
    presentarProximaEdicion: "Sí",
    comoDesarrollarProximas: "Formato híbrido con talleres prácticos y demos en vivo",
    sugerenciaMejora: "Compartir las presentaciones y grabaciones en un portal único",
    raw: {
      "Submission ID": "SUB-001",
      "Respondent ID": "RESP-001",
      "Submitted at": "2026-12-10 10:15",
      "Indica tu correo corporativo": "ana.torres@empresa.com",
      "1. ¿Cómo participaste en ferIA?": "Asistente",
      "1. ¿Cómo evalúas los siguientes aspectos de ferIA? (1 = Muy deficiente; 2 = Deficiente; 3 = Aceptable; 4 = Buena; 5 = Excelente; No aplica) [Relevancia de los temas]": "5",
      "1. ¿Cómo evalúas los siguientes aspectos de ferIA? (1 = Muy deficiente; 2 = Deficiente; 3 = Aceptable; 4 = Buena; 5 = Excelente; No aplica) [Utilidad práctica de las soluciones]": "4",
      "2. ¿Qué aspectos deberíamos mejorar para la próxima edición? (Máximo tres opciones) (Demostraciones prácticas)": "Demostraciones prácticas",
      "4. ¿Te gustaría presentar una iniciativa en una próxima edición?": "Sí",
      "5. ¿Qué sugerencia nos darías para mejorar las próximas ediciones?": "Compartir las presentaciones y grabaciones en un portal único"
    }
  },
  {
    submissionId: "SUB-002",
    respondentId: "RESP-002",
    submittedAt: "2026-12-10 11:40",
    correo: "carlos.mendoza@empresa.com",
    participacion: "Expositor",
    presentarProximaEdicion: "Sí",
    comoDesarrollarProximas: "Más sesiones prácticas por área",
    sugerenciaMejora: "Mantener el tiempo de ensayo previo con el equipo técnico",
    raw: {
      "Submission ID": "SUB-002",
      "Respondent ID": "RESP-002",
      "Submitted at": "2026-12-10 11:40",
      "Indica tu correo corporativo": "carlos.mendoza@empresa.com",
      "1. ¿Cómo participaste en ferIA?": "Expositor",
      "1. ¿Cómo evalúas los siguientes aspectos de ferIA? (1 = Muy deficiente; 2 = Deficiente; 3 = Aceptable; 4 = Buena; 5 = Excelente; No aplica) [Relevancia de los temas]": "4",
      "1. ¿Cómo evalúas los siguientes aspectos de tu participación como expositor? (1 = Muy deficiente; 2 = Deficiente; 3 = Aceptable; 4 = Buena; 5 = Excelente; No aplica) [Apoyo técnico durante la presentación]": "5",
      "4. ¿Te gustaría presentar una iniciativa en una próxima edición?": "Sí",
      "5. ¿Qué sugerencia nos darías para mejorar las próximas ediciones?": "Mantener el tiempo de ensayo previo con el equipo técnico"
    }
  }
];
