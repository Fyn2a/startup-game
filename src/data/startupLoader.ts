import { DIRECTIONS } from '../game/map/pathfinder';
import { getCityMap, type CityMapDefinition } from '../game/map/cityMap';
import type { CityId, Facing, StartupProfile, StartupStage } from '../types/startup';

const DATA_FILES: Record<CityId, string> = {
  silicon_valley: 'startups.json',
  riyadh: 'riyadh-startups.json',
};
const STAGES: readonly StartupStage[] = [
  'Garage/Bootstrapped', 'Seed', 'Series A', 'Series B', 'Early Stage', 'Growth', 'National Anchor', 'Foundation',
];
const FACINGS: readonly Facing[] = ['down', 'up', 'left', 'right'];
const TEXT_FIELDS = [
  'id', 'companyName', 'oneLinePitch', 'industry', 'valleySpot', 'teamSize', 'keyProblem',
  'greeting', 'systemPrompt', 'offlineFallback',
] as const satisfies readonly (keyof StartupProfile)[];

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

/** Everything wrong with one entry, as "field: reason" lines. Empty means it is a StartupProfile, but for the city. */
function findProblems(entry: unknown, { zones, isWalkable }: CityMapDefinition): string[] {
  if (!isObject(entry)) return ['must be an object'];
  const problems: string[] = [];
  const text = (source: Json, field: string, path = field): void => {
    if (!isText(source[field])) problems.push(`${path}: must be non-empty text`);
  };
  const oneOf = (value: unknown, options: readonly string[], path: string): void => {
    if (!options.includes(value as string)) problems.push(`${path}: must be one of ${options.join(', ')}`);
  };
  const list = (field: string, min: number, max: number, check: (item: Json, path: string) => void): void => {
    const items = entry[field];
    if (!Array.isArray(items) || items.length < min || items.length > max) {
      const range = max === Infinity ? `at least ${min}` : `${min} to ${max}`;
      problems.push(`${field}: must be a list of ${range} item(s)`);
      return;
    }
    items.forEach((item: unknown, i) => {
      const path = `${field}[${i}]`;
      if (isObject(item)) check(item, path);
      else problems.push(`${path}: must be an object`);
    });
  };

  for (const field of TEXT_FIELDS) text(entry, field);
  oneOf(entry.stage, STAGES, 'stage');
  oneOf(entry.zoneId, zones.map(({ id }) => id), 'zoneId');
  list('starterQuestions', 2, 3, (item, path) => {
    text(item, 'question', `${path}.question`);
    text(item, 'offlineAnswer', `${path}.offlineAnswer`);
  });
  list('offlineTopics', 1, Infinity, (item, path) => {
    text(item, 'response', `${path}.response`);
    if (!Array.isArray(item.keywords) || item.keywords.length === 0 || !item.keywords.every(isText)) {
      problems.push(`${path}.keywords: must be a non-empty list of text`);
    }
  });

  const { founder } = entry;
  if (!isObject(founder)) {
    problems.push('founder: must be an object');
    return problems;
  }
  for (const field of ['name', 'role', 'spriteVariant']) text(founder, field, `founder.${field}`);
  oneOf(founder.facing, FACINGS, 'founder.facing');
  const { tileX: x, tileY: y } = founder;
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isInteger(x) || !Number.isInteger(y)) {
    problems.push('founder.tileX/tileY: must be whole numbers');
  } else if (!isWalkable(x, y)) {
    problems.push(`founder.tileX/tileY: (${x}, ${y}) is off the map or blocked`);
  } else if (!DIRECTIONS.some((d) => isWalkable(x + d.x, y + d.y))) {
    problems.push(`founder.tileX/tileY: (${x}, ${y}) has no free tile beside it to talk from`);
  }
  return problems;
}

/** Keep the entries that are valid in the city, and explain each rejected one in the console. */
export function validateStartups(data: unknown, cityId: CityId): StartupProfile[] {
  const file = DATA_FILES[cityId];
  const city = getCityMap(cityId);
  if (!Array.isArray(data)) {
    console.error(`[${file}] The file must contain a list of startups.`);
    return [];
  }
  const valid: StartupProfile[] = [];
  data.forEach((entry: unknown, i) => {
    const problems = findProblems(entry, city);
    if (problems.length === 0) {
      const { id, founder } = entry as StartupProfile;
      if (valid.some((other) => other.id === id)) problems.push(`id: "${id}" is already used`);
      if (valid.some((other) => other.founder.tileX === founder.tileX && other.founder.tileY === founder.tileY)) {
        problems.push(`founder.tileX/tileY: (${founder.tileX}, ${founder.tileY}) is already taken`);
      }
    }
    if (problems.length === 0) {
      valid.push({ ...(entry as StartupProfile), cityId });
      return;
    }
    const name = isObject(entry) && isText(entry.companyName) ? ` (${entry.companyName})` : '';
    console.error(`[${file}] Skipping entry ${i + 1}${name}:\n  - ${problems.join('\n  - ')}`);
  });
  return valid;
}

/** Never rejects: without usable data the city is still explorable, just empty. */
export async function loadStartups(cityId: CityId): Promise<StartupProfile[]> {
  const file = DATA_FILES[cityId];
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}data/${file}`, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return validateStartups(await response.json(), cityId);
  } catch (error) {
    console.error(`[${file}] Could not be loaded:`, error);
    return [];
  }
}
