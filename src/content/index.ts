import origins from './regions/origins';
import mlbasics from './regions/mlbasics';
import data from './regions/data';
import neural from './regions/neural';
import training from './regions/training';
import vision from './regions/vision';
import language from './regions/language';
import llms from './regions/llms';
import genai from './regions/genai';
import agents from './regions/agents';
import ethics from './regions/ethics';
import frontier from './regions/frontier';
import type { Authored, Region, RegionId, Term } from './types';

/** Campaign order. */
export const REGIONS: Region[] = [origins, mlbasics, data, neural, training, vision, language, llms, genai, agents, ethics, frontier];

export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r])) as Record<RegionId, Region>;

export const ALL_TERMS: Term[] = REGIONS.flatMap((r) => r.terms);
export const TERM_BY_ID: Record<string, Term> = Object.fromEntries(ALL_TERMS.map((t) => [t.id, t]));
export const ALL_AUTHORED: Authored[] = REGIONS.flatMap((r) => r.questions);

export * from './types';
