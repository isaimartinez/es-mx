export const vosotrosWords = [
  ...["os", "vosotros", "vosotras", "vuestro", "vuestra", "vuestros", "vuestras"],
  ...["podéis", "tenéis", "queréis", "sois", "estáis", "habéis", "hacéis", "sabéis", "debéis", "necesitáis", "vais"],
  ...["venís", "decís", "preferís", "pedís", "salís", "escribís", "recibís", "vivís", "llegáis", "llamáis", "deseáis"],
  ...[
    "podáis",
    "tengáis",
    "queráis",
    "seáis",
    "estéis",
    "hayáis",
    "hagáis",
    "sepáis",
    "vengáis",
    "vayáis",
    "necesitéis",
  ],
  ...[
    "podréis",
    "tendréis",
    "seréis",
    "estaréis",
    "habréis",
    "haréis",
    "veréis",
    "recibiréis",
    "podríais",
    "querríais",
  ],
  ...[
    "tendríais",
    "deberíais",
    "veníais",
    "teníais",
    "queríais",
    "podíais",
    "estabais",
    "pedisteis",
    "hicisteis",
    "fuisteis",
    "tuvisteis",
    "recibisteis",
    "llegasteis",
  ],
  ...["llamasteis", "reservasteis", "enviasteis", "venid", "decid", "haced", "poned", "tened", "mirad", "llamad"],
  ...["escribid", "avisad", "confirmad", "esperad", "traed", "enviad", "salid", "pedid", "entrad", "pasad", "recordad"],
  ...["decidme", "decidnos", "avisadme", "avisadnos", "llamadme", "llamadnos", "escribidme", "escribidnos"],
  ...["enviadme", "enviadnos", "confirmadme", "confirmadnos", "sentaos", "acercaos", "quedaos", "registraos"],
];

/** What can follow "vale" at the start of a sentence when it means yes, besides a comma or the end. */
export const afterVale = ["perfecto", "gracias", "genial", "muy bien", "de acuerdo", "pues", "listo"];

export const cogerWords = [
  ...["coger", "coges", "coge", "cogemos", "cogéis", "cogen", "cogí", "cogiste", "cogió", "cogimos", "cogisteis"],
  ...["cogieron", "cogía", "cogían", "cogeré", "cogerás", "cogerá", "cogeremos", "cogerán", "cogería", "coja"],
  ...["cojas", "cojamos", "cojan", "coged", "cogido", "cogida", "cogidos", "cogidas", "cogiendo", "cogerlo"],
  ...["cogerla", "cogerlos", "cogerlas", "cogerse", "cogerle", "cogerte", "cógelo", "cógela", "cógelos", "cógelas"],
  ...["cójalo", "cójala", "cójalos", "cójalas", "cójanlo", "cójanla", "cogiéndolo", "cogiéndola"],
];

/** "Una mesa coja" is lame, not an order. */
export const beforeLameCoja = [
  ...["mesa", "silla", "pata", "pierna", "persona", "mujer", "niña", "señora", "perra", "gata", "yegua"],
  ...["está", "estaba", "es", "era", "quedó", "anda", "camina", "medio", "una", "la"],
];

/** After "coger", these make it "contestar". The owner asked for a warning there, not an error. */
export const phoneCalls = ["teléfono", "celular", "móvil", "llamada"];

/** Each group of forms with what people say in Mexico. */
export const spainVocabulary: readonly (readonly [words: readonly string[], mexican: string])[] = [
  [["aparcar", "aparca", "aparcan", "aparcas", "aparco", "aparcó", "aparque", "aparquen", "aparques"], "estacionar"],
  [["aparcado", "aparcada", "aparcados", "aparcadas", "aparcando", "aparcarse"], "estacionar"],
  [["aparcamiento", "aparcamientos"], "estacionamiento"],
  [["ordenador", "ordenadores"], "computadora"],
  [["zumo", "zumos"], "jugo"],
  [["patata", "patatas"], "papa"],
  [["melocotón", "melocotones"], "durazno"],
  [["fontanero", "fontaneros", "fontanera"], "plomero"],
  [["albarán", "albaranes"], "nota de entrega"],
  [["bañador", "bañadores"], "traje de baño"],
  [["chándal", "chándales"], "pants"],
  [["escayola", "escayolas", "escayolado", "escayolada"], "yeso"],
  [["una analítica", "analítica de sangre", "analíticas de sangre"], "análisis de sangre"],
  [["mando a distancia"], "control remoto"],
  [["vídeo", "vídeos"], "video"],
  [["parking", "parkings"], "estacionamiento"],
  [["dni"], "identificación oficial"],
  [
    ["ir a por", "voy a por", "va a por", "vaya a por", "pasar a por", "pase a por", "venir a por", "venga a por"],
    "por",
  ],
];

/** "Móvil" is a phone only as a noun: "unidad móvil" and "aplicación móvil" are fine. */
export const mobilePhone = {
  before: ["el", "del", "al", "un", "su", "tu", "mi", "los", "unos", "sus", "tus", "mis", "nuestro", "número de"],
  words: ["móvil", "móviles"],
  mexican: "celular",
};
