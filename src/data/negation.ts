// How people say that a time does not work for them. Without accents and in lower case, because the
// text is compared that way. docs/understand.md says what these lists miss.

/** They rule out the time next to them: "el jueves no puedo", "no me queda el jueves". */
export const cannot = [
  ...["no puedo", "no podre", "no podria", "no podemos", "no podremos", "no podriamos", "tampoco puedo"],
  ...["no voy a poder", "no vamos a poder", "no se puede", "no se podra", "no se va a poder", "no es posible"],
  ...["no me queda", "no nos queda", "no me conviene", "no me acomoda", "no me sirve", "no me funciona"],
  ...["no me da tiempo", "no me late", "no me viene bien", "no me es posible", "no alcanzo", "no llego"],
  ...["no voy", "no vamos", "no voy a ir", "no voy a estar", "no estoy", "no estare", "no quiero", "no quisiera"],
  ...["no tengo tiempo", "no tengo chance", "imposible", "se me complica", "se me dificulta", "se me hace dificil"],
];

/** After one of those, they say that it is about something else: "no puedo dormir desde el lunes". */
export const aboutSomethingElse = [
  ...["dormir", "respirar", "caminar", "comer", "tragar", "mover", "moverme", "ver", "hablar", "levantarme"],
  ...["pararme", "sentarme", "concentrarme", "entrar", "abrir", "pagar", "encontrar", "creer", "faltar", "fallar"],
  ...["cancelar", "cambiar", "perder", "seguro", "segura", "bien", "claro", "duda", "de otra"],
  // "No puedo más que el jueves" is only that Thursday.
  ...["mas que", "otro dia"],
];

/** "El jueves tengo junta y no puedo ir": after one of these, it is still about the time. */
export const coming = ["ir", "asistir", "pasar", "llegar", "venir", "acudir", "salir"];

/** Right before a time, they rule it out: "ni el jueves", "que no sea el jueves". */
export const notThis = ["ni", "no es", "no era", "no sea", "excepto", "salvo", "menos"];

/** Before "no el jueves" or "menos el jueves" they change what it says: "¿por qué no el jueves?" */
export const notReally = [...["por que", "porque", "como", "o", "mas o", "al", "por lo", "cuando", "ni mas ni"]];

/** Between a time and "no": "el jueves la verdad no puedo". */
export const beforeNo = ["yo", "la verdad", "pues", "de plano", "creo que", "ya", "casi", "tambien"];
/** After "el jueves no", when nothing else follows. */
export const afterNo = ["gracias", "por favor", "doctora", "doctor", "senorita", "senora", "senor", "disculpe"];

/** They start another idea, even without a comma: "el jueves no puedo pero el viernes sí". */
export const newIdea = [
  ...["pero", "mejor", "sino", "aunque", "entonces", "porque", "prefiero", "puede ser", "que tal", "si puedo"],
  ...["solo", "solamente", "unicamente", "nada mas", "nomas"],
];
