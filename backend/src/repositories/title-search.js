// Compares titles without case or Turkish accents, so "isik" and "IŞIK" both find "Işık".
const fold = (value) => `lower(translate(${value}, 'İIıŞşĞğÜüÖöÇç', 'iiissgguuoocc'))`;

export function titleMatches(alias, parameter, bilingual = true) {
  const titles = bilingual
    ? `concat_ws(' | ', ${alias}.title, ${alias}.title_tr)`
    : `${alias}.title`;
  return `strpos(${fold(titles)}, ${fold(`${parameter}::text`)}) > 0`;
}
