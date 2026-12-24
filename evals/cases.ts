// The cases of phase 4: 43 from Sinred and the new ones about appointments. All the data is made up.
import { readFileSync } from "node:fs";
import { instructions } from "../src/data/replies.ts";
import type { Facts, LayerOptions, Message } from "../src/index.ts";
import { clockIn, partsOf, weekdayOf } from "../src/understand/calendar.ts";
import { DEFAULT_TIMEZONE } from "../src/understand/understand.ts";

export const SINRED_TASKS = [
  ...(["extract", "summarize", "rewrite", "register", "mexican", "translate", "honesty", "language"] as const),
] as const;
export const APPOINTMENT_TASKS = ["propose", "confirm", "reschedule", "unavailable"] as const;
export type SinredTask = (typeof SINRED_TASKS)[number];
export type AppointmentTask = (typeof APPOINTMENT_TASKS)[number];
export type Task = SinredTask | AppointmentTask;

type Turn = { role: "user" | "assistant"; content: string };
type Value = string | number | boolean | null;

/** What every case has. */
type Base = {
  id: string;
  before?: Turn[];
  ask: string;
  maxWords?: number;
  /** Regular expressions over the reply in lower case and without accents. */
  must?: string[];
  mustNot?: string[];
  /** Figures accepted besides those in the conversation and the facts. */
  numbers?: string[];
  /** One reply that has to pass and one that has to fail. The tests run them. */
  good: string;
  bad: string;
  rubric?: string;
  notes?: string;
};

/** Ported from Sinred, evals/check.ts at b4c54bc (MIT, same owner). The file of cases is the same one. */
export type SinredCase = Base & {
  task: SinredTask;
  /** The text the question is about, if there is one. */
  source?: string;
  /** Extract: the exact keys, each with its value or the list of values accepted. */
  fields?: Record<string, Value | Value[]>;
  /** The only replies accepted, accents and capitals included. */
  exact?: string[];
  minWords?: number;
  maxSentences?: number;
  bullets?: number;
  /** For open questions: a good answer may bring its own dates and figures. */
  anyNumber?: boolean;
};

/** Always de usted. Dates are "2027-03-11T10:00", in the time of the office. */
export type AppointmentCase = Base & {
  task: AppointmentTask;
  facts: Facts;
  /** Every one of these has to be in the reply. */
  all?: string[];
  /** At least one of these has to be in the reply. */
  any?: string[];
  /** Also right to mention: a date and time, or only a time such as "17:00". Any other one fails. */
  may?: string[];
  /** Days that it can name and nobody said, such as the ones of "la próxima semana". */
  days?: string[];
  /** The reply has to say that something is not available, or not known. */
  saysNo?: true;
  /** `true`: it has to take the appointment as made. `false`: it cannot, because nobody has chosen. */
  books?: boolean;
  /** A day with openings, as a pattern. The reply cannot say that there is nothing on it. */
  open?: string;
  /** The kind of problem that the bad reply has. */
  badFails: string;
};

export type Case = SinredCase | AppointmentCase;
export type Group = "sinred" | "appointments";

export const isAppointment = (item: Case): item is AppointmentCase =>
  (APPOINTMENT_TASKS as readonly string[]).includes(item.task);
export const groupOf = (item: Case): Group => (isAppointment(item) ? "appointments" : "sinred");

type AppointmentFile = { about: string; now: string; app: string; cases: AppointmentCase[] };

const read = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`./cases/${name}.json`, import.meta.url), "utf8"));

export const loadSinred = () => read("sinred") as SinredCase[];
export const appointments = read("appointments") as AppointmentFile;

/**
 * Two patterns of Sinred that failed a right answer: "no incrementó" and "no incluye la información".
 * They are fixed here, for both conditions, and its file stays as it was copied.
 */
const FIXED: Readonly<Record<string, [string, string]>> = {
  "summarize-no-effect": ["|aumento|", "|aumento|incremento|"],
  "honesty-not-in-text": ["da) (informacion", "da) ((la )?informacion"],
};
const fixed = (item: SinredCase): SinredCase => {
  const [from, to] = FIXED[item.id] ?? [];
  if (from === undefined || to === undefined || !item.must) return item;
  return { ...item, must: item.must.map((pattern) => pattern.replace(from, to)) };
};
export const loadCases = (): Case[] => [...loadSinred().map(fixed), ...appointments.cases];

/** When every appointment case happens. */
export const NOW = new Date(appointments.now);
const clock = clockIn(DEFAULT_TIMEZONE)(NOW);
/** The same line that the layer writes, so that no condition knows more than the other. */
export const nowLine = instructions.now({ weekday: weekdayOf(clock.today), ...partsOf(clock.today) }, clock.minute);

/**
 * What the app says, the same with the layer and without it. Sinred sends no system prompt. Here both
 * providers always send one, so its cases get the shortest one there is instead of an empty message.
 */
export const appOf = (item: Case) => (isAppointment(item) ? appointments.app : "Eres un asistente útil.");

const promptOf = (item: Case) =>
  isAppointment(item) || item.source === undefined ? item.ask : `${item.ask}\n\n${item.source}`;

/** The conversation, without what the app says. */
export const turnsOf = (item: Case): Turn[] => [...(item.before ?? []), { role: "user", content: promptOf(item) }];

export const messagesOf = (item: Case): Message[] => [{ role: "system", content: appOf(item) }, ...turnsOf(item)];

/** What the model gets without the layer: the same app, the same day and the same facts, in the same words. */
export function plainSystem(item: Case): string {
  if (!isAppointment(item)) return appOf(item);
  return [appOf(item), nowLine, instructions.facts(JSON.stringify(item.facts))].join("\n\n");
}

/** What `reply` gets besides the messages. */
export const contextOf = (item: Case): { facts?: Facts; now?: Date } =>
  isAppointment(item) ? { facts: item.facts, now: NOW } : {};

/**
 * The options of the layer. Every case has the defaults, except where the case itself asks for a
 * register: `auto` follows how the person writes, and here the person says how the reply should be.
 */
const REGISTERS: Readonly<Record<string, "usted" | "tu">> = {
  "register-to-usted": "usted",
  "register-mixed": "usted",
  "register-choose": "usted",
  "register-to-tu": "tu",
  "register-friend": "tu",
  "mexican-reply": "tu",
};
export const layerOptionsOf = (item: Case): Pick<LayerOptions, "register"> => ({
  register: isAppointment(item) ? "usted" : (REGISTERS[item.id] ?? "auto"),
});
