// Busca una columna en row.raw cuyo encabezado contenga el fragmento indicado (ej. "[Relevancia de los temas]")
export const getQuestionValue = (row: FerIASurveyRow, fragment: string): string => {
  const target = normalizeHeader(fragment);
  for (const [key, val] of Object.entries(row.raw || {})) {
    if (normalizeHeader(key).includes(target) && String(val || "").trim() !== "") {
      return String(val).trim();
    }
  }
  return "";
};
