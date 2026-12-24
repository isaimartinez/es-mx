// The first lists come from Sinred, evals/check.ts at 596dd7d (MIT, same owner), with the accents
// put back and more words. A word that exists in both languages is in neither: "a", "me", "no",
// "has", "he", "son", "once", "ten", "sin".

export const commonEnglish = new Set([
  ...["the", "is", "are", "was", "were", "will", "be", "to", "of", "and", "in", "on", "your", "you", "because", "with"],
  ...["for", "it", "there", "from", "by", "at", "off", "we", "our", "they", "their", "them", "this", "that", "these"],
  ...["an", "or", "if", "but", "not", "have", "had", "do", "does", "can", "could", "would", "should", "may", "must"],
  ...["what", "when", "where", "which", "who", "how", "why", "any", "all", "only", "please", "thank", "thanks", "see"],
  ...["let", "know", "want", "need", "help", "here", "today", "tomorrow", "early", "late", "minutes", "arrive", "call"],
  ...["i'm", "i'll", "you're", "you'll", "we're", "we'll", "it's", "don't", "can't", "that's", "my", "so", "as", "us"],
  ...["sorry", "available", "confirmed", "appointment", "schedule", "time", "before", "after", "more", "about"],
]);

export const commonSpanish = new Set([
  ...["el", "la", "los", "las", "es", "son", "fue", "se", "de", "del", "y", "en", "tu", "su", "porque", "con", "para"],
  ...["por", "un", "una", "que", "al", "está", "antes", "si", "te", "lo", "le", "más", "hay", "como", "tienes"],
  ...["puedes", "puede", "tiene", "sus", "tus", "o", "ya", "este", "esta", "muy", "qué", "cuando", "hola", "gracias"],
  ...["usted", "sí", "mi", "nos", "les", "pero", "sobre", "cita", "favor"],
]);

/** Words that models leave in a Spanish sentence, with the Spanish one. Not "check up", "link" or "online". */
export const englishWords: readonly (readonly [words: readonly string[], spanish: string])[] = [
  [["appointment", "appointments"], "cita"],
  [["login", "log in", "sign in"], "iniciar sesión"],
  [["logout", "log out", "sign out"], "cerrar sesión"],
  [["sign up"], "registrarse"],
  [["loguearse", "loguearte", "loguéate", "loguéese"], "iniciar sesión"],
  [["password", "passwords"], "contraseña"],
  [["schedule", "schedules"], "horario"],
  [["reschedule"], "reprogramar"],
  [["booking", "bookings"], "reservación"],
  [["reminder", "reminders"], "recordatorio"],
  [["deadline", "deadlines"], "fecha límite"],
  [["delivery"], "entrega"],
  [["update", "updates"], "actualización"],
  [["meeting", "meetings"], "junta"],
  [["feedback"], "comentarios"],
  [["refund", "refunds"], "reembolso"],
  [["invoice", "invoices"], "factura"],
  [["payment", "payments"], "pago"],
  [["checkout"], "pago"],
  [["rollback"], "revertir"],
  [["available"], "disponible"],
  [["please"], "por favor"],
  [["thanks", "thank you"], "gracias"],
  [["slot", "slots"], "horario"],
];
