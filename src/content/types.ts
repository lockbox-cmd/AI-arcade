export type Tier = 1 | 2 | 3 | 4;

export type RegionId =
  | 'origins'
  | 'mlbasics'
  | 'data'
  | 'neural'
  | 'training'
  | 'vision'
  | 'language'
  | 'llms'
  | 'genai'
  | 'agents'
  | 'ethics'
  | 'frontier';

export interface Term {
  id: string;
  term: string;
  tier: Tier;
  /** Precise definition. Should not contain the term itself (it is masked anyway). */
  def: string;
  /** Plain-words version / analogy. */
  simple: string;
  /** A concrete example of the concept in the wild. */
  example: string;
  related: string[];
  region: RegionId;
}

export interface AuthoredMC {
  kind: 'mc';
  id: string;
  tier: Tier;
  prompt: string;
  correct: string;
  wrong: string[];
  explain: string;
  termId?: string;
  region: RegionId;
}

export interface AuthoredTF {
  kind: 'tf';
  id: string;
  tier: Tier;
  prompt: string;
  answer: boolean;
  explain: string;
  termId?: string;
  region: RegionId;
}

export type Authored = AuthoredMC | AuthoredTF;

export interface Lore {
  title: string;
  text: string;
}

export interface Region {
  id: RegionId;
  name: string;
  icon: string;
  color: string;
  blurb: string;
  terms: Term[];
  questions: Authored[];
  lore: Lore[];
}

/** A question ready to be shown to a player. */
export interface PlayQuestion {
  id: string;
  kind: 'mc' | 'tf';
  tier: Tier;
  region: RegionId;
  prompt: string;
  /** Small label above the prompt, e.g. "Which term matches?" */
  label: string;
  choices: string[];
  answerIndex: number;
  explain: string;
  termId?: string;
}

// ---------- authoring helpers (positional to keep content files compact) ----------

type RawTerm = Omit<Term, 'region'>;
type RawMC = Omit<AuthoredMC, 'region' | 'id'> & { id?: string };
type RawTF = Omit<AuthoredTF, 'region' | 'id'> & { id?: string };

export function t(
  id: string,
  tier: Tier,
  term: string,
  def: string,
  simple: string,
  example: string,
  related: string[] = [],
): RawTerm {
  return { id, tier, term, def, simple, example, related };
}

/** Multiple choice: the correct answer is given first; choices are shuffled at play time. */
export function mc(
  tier: Tier,
  prompt: string,
  correct: string,
  wrong: string[],
  explain: string,
  termId?: string,
): RawMC {
  return { kind: 'mc', tier, prompt, correct, wrong, explain, termId };
}

export function tf(tier: Tier, prompt: string, answer: boolean, explain: string, termId?: string): RawTF {
  return { kind: 'tf', tier, prompt, answer, explain, termId };
}

export function defineRegion(r: {
  id: RegionId;
  name: string;
  icon: string;
  color: string;
  blurb: string;
  terms: RawTerm[];
  questions: (RawMC | RawTF)[];
  lore: Lore[];
}): Region {
  return {
    ...r,
    terms: r.terms.map((x) => ({ ...x, region: r.id })),
    questions: r.questions.map((q, i) => ({ ...q, id: q.id ?? `${r.id}:q${i}`, region: r.id }) as Authored),
  };
}
