// Left out because they are something else in Mexico: "pedí", "recibí", "elegí", "escribí" and
// "salí" are what I did, and "dale", "acá", "turno" and "plata" are common words, and so is
// "pileta", which is a sink.

export const voseoWords = [
  ...["vos", "sos", "podés", "tenés", "querés", "sabés", "hacés", "debés", "necesitás", "llamás", "mandás", "esperás"],
  ...["confirmás", "llegás", "pagás", "buscás", "preguntás", "avisás", "pensás", "creés", "traés", "ponés", "deseás"],
  ...["llevás", "pasás", "quedás", "recordás", "entendés", "podás", "tengás", "querás", "vengás"],
  ...["vení", "decí", "hacé", "poné", "tené", "mirá", "esperá", "llamá", "confirmá", "mandá", "pasá", "dejá", "tomá"],
  ...["llevá", "entrá", "avisá", "probá", "andá", "traé", "leé", "enviá", "completá", "ingresá", "seleccioná"],
  ...["revisá", "marcá", "recordá", "contá"],
  ...["escribinos", "escribime", "decime", "decinos", "contame", "contanos", "avisame", "avisanos", "llamame"],
  ...["llamanos", "mandame", "mandanos", "enviame", "envianos", "esperame", "esperanos", "confirmame"],
  ...["confirmanos", "contactanos", "respondeme", "fijate", "acercate", "registrate", "comunicate", "quedate"],
];

/** "Che" calls someone. "El Che" and "Che Guevara" do not have a comma after. */
export const callingWord = "che";

export const rioplatenseVocabulary: readonly (readonly [words: readonly string[], mexican: string])[] = [
  [["laburo", "laburos"], "trabajo"],
  [["laburar", "laburando", "laburan"], "trabajar"],
  [["pibe", "pibes", "piba", "pibas"], "chavo"],
  [["boludo", "boluda", "boludos", "boludas"], "güey"],
  [["quilombo", "quilombos"], "relajo"],
  [["bondi", "bondis"], "camión"],
  [["subte"], "metro"],
  [["heladera", "heladeras"], "refrigerador"],
  [["remera", "remeras"], "playera"],
  [["birome", "biromes"], "pluma"],
  [["guita"], "dinero"],
  [["nafta"], "gasolina"],
  [["frutilla", "frutillas"], "fresa"],
  [["palta", "paltas"], "aguacate"],
  [["ananá", "ananás"], "piña"],
];
