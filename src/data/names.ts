// Without accents and in lower case, to compare them with what people type.

/** After these, a word with a capital is a name even if there is a period in between: "Dra. Ibarra". */
export const shortTitles = ["dr", "dra", "sr", "sra", "srta", "lic", "ing", "arq", "mtro", "mtra", "prof", "av", "col"];

/** Words with a capital that nobody has to give. */
export const knownNames = new Set([
  ...shortTitles,
  ...["doctor", "doctora", "senor", "senora", "senorita", "licenciado", "licenciada", "ingeniero", "ingeniera"],
  ...["don", "dona", "colonia", "calle", "avenida", "usted", "ud", "tu", "dios", "internet"],
  ...["mexico", "ciudad", "estado", "republica", "mexicana", "whatsapp", "google", "maps", "facebook", "instagram"],
  ...["messenger", "zoom", "gmail", "android", "iphone", "apple", "chrome", "check", "up", "covid"],
  ...["navidad", "ano", "nuevo", "semana", "santa", "reyes", "pascua"],
  ...["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo", "enero", "febrero", "marzo", "abril"],
  ...["mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre", "espanol", "ingles"],
]);
