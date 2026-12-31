import type { z } from "zod";

import type { Home, OpenHome } from "../home/home.ts";
import type { Units } from "../plan/units.ts";

export type InTheWay = { id: string | null; name: string };
export type Refusal = { message: string; inTheWay: InTheWay | null };
export type Refused = { refusal: Refusal };
export type Change = { words: string; storey: number | null; ids: string[] };
export type HomeOutcome = Refused | { refusal: null; home: Home; change: Change };
export type ViewOutcome = Refused | { refusal: null; opened: OpenHome; change: Change };
export type LookOutcome<Answer> = Refused | { refusal: null; answer: Answer };
export type ActionOutcome<Answer> =
  | { kind: "refused"; refusal: Refusal }
  | { kind: "answered"; answer: Answer }
  | { kind: "changed"; opened: OpenHome; change: Change; hasEffect: boolean };

type Facts<Schema extends z.ZodType> = { description: string; input: Schema; isDestructive?: boolean };
type Rule<Schema extends z.ZodType, Subject, Outcome> = (subject: Subject, input: z.output<Schema>) => Outcome;
type HomeRule<Schema extends z.ZodType> = (home: Home, input: z.output<Schema>, units: Units) => HomeOutcome;
type Checked<Subject, Outcome> = (subject: Subject, input: unknown) => Outcome | Refused;
type Performed<Answer> = { perform: (opened: OpenHome, input: unknown) => ActionOutcome<Answer> };

export type Look<Schema extends z.ZodType, Answer> = Facts<Schema> & Performed<Answer> & { kind: "look" };
export type ViewChange<Schema extends z.ZodType> = Facts<Schema> &
  Performed<never> & { kind: "change"; isUndoable: false };
export type HomeChange<Schema extends z.ZodType> = Facts<Schema> &
  Performed<never> & {
    kind: "change";
    isUndoable: true;
    changeHome: (home: Home, input: unknown, units: Units) => HomeOutcome;
  };

export function defineLook<Schema extends z.ZodType, Answer>(
  facts: Facts<Schema>,
  rule: Rule<Schema, OpenHome, LookOutcome<Answer>>,
): Look<Schema, Answer> {
  const look = checked(facts.input, rule);
  return {
    ...facts,
    kind: "look",
    perform: (opened, input) => {
      const looked = look(opened, input);
      return looked.refusal
        ? { kind: "refused", refusal: looked.refusal }
        : { kind: "answered", answer: looked.answer };
    },
  };
}

export function defineViewChange<Schema extends z.ZodType>(
  facts: Facts<Schema>,
  rule: Rule<Schema, OpenHome, ViewOutcome>,
): ViewChange<Schema> {
  const change = checked(facts.input, rule);
  return {
    ...facts,
    kind: "change",
    isUndoable: false,
    perform: (opened, input) => {
      const changed = change(opened, input);
      return changed.refusal
        ? { kind: "refused", refusal: changed.refusal }
        : { ...changed, kind: "changed", hasEffect: changed.opened !== opened };
    },
  };
}

export function defineHomeChange<Schema extends z.ZodType>(
  facts: Facts<Schema>,
  rule: HomeRule<Schema>,
): HomeChange<Schema> {
  function changeHome(before: Home, wanted: unknown, units: Units): HomeOutcome {
    return checked(facts.input, (home: Home, input) => rule(home, input, units))(before, wanted);
  }
  return {
    ...facts,
    kind: "change",
    isUndoable: true,
    changeHome,
    perform: (opened, input) => {
      const changed = changeHome(opened.home, input, opened.view.units);
      if (changed.refusal) {
        return { kind: "refused", refusal: changed.refusal };
      }
      const { home, change } = changed;
      return { kind: "changed", opened: { ...opened, home }, change, hasEffect: home !== opened.home };
    },
  };
}

export function refuse(message: string, inTheWay: InTheWay | null = null): Refused {
  return { refusal: { message, inTheWay } };
}

function checked<Schema extends z.ZodType, Subject, Outcome>(
  schema: Schema,
  apply: Rule<Schema, Subject, Outcome>,
): Checked<Subject, Outcome> {
  return (subject, input) => {
    const { data, error } = schema.safeParse(input);
    return error ? refuse(describeWrongInput(error)) : apply(subject, data);
  };
}

function describeWrongInput({ issues }: z.ZodError): string {
  const problems = issues.map(({ path, message }) => (path.length > 0 ? `${path.join(".")}: ${message}` : message));
  return `That input is wrong. ${problems.join(". ")}`;
}
