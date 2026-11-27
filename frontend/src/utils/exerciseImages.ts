/**
 * Demonstration photos from the free-exercise-db library, plus original
 * diagrams for movements that library does not contain.
 *
 * Matching is exact after normalization (and a short alias list for names the
 * library spells differently). A longer or different variation is never used,
 * and there is no stock-photo fallback. If nothing verified matches, the
 * exercise is shown with instructions only.
 */

import exerciseDbIndex from '../data/exerciseDbIndex.json';

const FREE_EXERCISE_CDN =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

export type ExerciseImageRole = 'start' | 'finish' | 'demonstration';

export interface ExerciseImage {
  url: string;
  role: ExerciseImageRole;
}

type ExerciseDbEntry = {
  id: string;
  name: string;
  images: string[];
};

type EquipmentBucket = 'bodyweight' | 'dumbbell' | 'gym';

const DB = exerciseDbIndex as ExerciseDbEntry[];

const STOP = new Set(['a', 'an', 'the', 'of', 'with', 'on', 'and', 'to', 'into', 'for', 'your', 'or']);

const IRREGULAR: Record<string, string> = {
  pushups: 'pushup',
  pullups: 'pullup',
  situps: 'situp',
  crunches: 'crunch',
  lunges: 'lunge',
  squats: 'squat',
  presses: 'press',
  bridges: 'bridge',
  climbers: 'climber',
  dips: 'dip',
};

/** Names the library spells differently. Bucket limits which workouts may use the alias. */
const ALIAS_SOURCES: { name: string; id: string; bucket?: EquipmentBucket }[] = [
  { name: 'push-up', id: 'Pushups' },
  { name: 'plank', id: 'Plank' },
  { name: 'squat', id: 'Bodyweight_Squat', bucket: 'bodyweight' },
  { name: 'squat', id: 'Dumbbell_Squat', bucket: 'dumbbell' },
  { name: 'lunge', id: 'Bodyweight_Walking_Lunge', bucket: 'bodyweight' },
  { name: 'lunge', id: 'Dumbbell_Lunges', bucket: 'dumbbell' },
  { name: 'glute bridge', id: 'Butt_Lift_Bridge' },
  { name: 'hip bridge', id: 'Butt_Lift_Bridge' },
  { name: 'donkey kick', id: 'Glute_Kickback' },
  { name: 'glute kickback', id: 'Glute_Kickback' },
  { name: 'mountain climber', id: 'Mountain_Climbers' },
  { name: 'russian twist', id: 'Russian_Twist' },
  { name: 'dead bug', id: 'Dead_Bug' },
  { name: 'sit-up', id: 'Sit-Up' },
  { name: 'crunch', id: 'Crunches' },
  { name: 'superman', id: 'Superman' },
  { name: 'bench dip', id: 'Bench_Dips' },
  { name: 'tricep dip', id: 'Bench_Dips', bucket: 'bodyweight' },
  { name: 'dip', id: 'Bench_Dips', bucket: 'bodyweight' },
  { name: 'inverted row', id: 'Bodyweight_Mid_Row' },
  { name: 'bodyweight row', id: 'Bodyweight_Mid_Row' },
  { name: 'walking lunge', id: 'Bodyweight_Walking_Lunge', bucket: 'bodyweight' },
  { name: 'forward lunge', id: 'Bodyweight_Walking_Lunge', bucket: 'bodyweight' },
  { name: 'forward lunge', id: 'Dumbbell_Lunges', bucket: 'dumbbell' },
  { name: 'reverse lunge', id: 'reverse-lunge' },
  { name: 'reverse lunge', id: 'Dumbbell_Rear_Lunge', bucket: 'dumbbell' },
  { name: 'rear lunge', id: 'reverse-lunge' },
  { name: 'rear lunge', id: 'Dumbbell_Rear_Lunge', bucket: 'dumbbell' },
  { name: 'bicycle crunch', id: 'Air_Bike' },
  { name: 'wall sit', id: 'wall-sit' },
  { name: 'jumping jack', id: 'jumping-jack' },
  { name: 'burpee', id: 'burpee' },
  { name: 'high knees', id: 'high-knees' },
  { name: 'chin up', id: 'Chin-Up' },
  { name: 'chin ups', id: 'Chin-Up' },
];

/**
 * Original diagrams for movements the photo library does not contain.
 * Bicycle crunches use the library's Air Bike photos, which show that movement.
 * Dumbbell reverse lunges use Dumbbell Rear Lunge, verified as a reverse lunge.
 */
const ORIGINALS: Record<string, ExerciseImage[]> = {
  'reverse-lunge': pair('reverse-lunge'),
  'wall-sit': pair('wall-sit'),
  'jumping-jack': pair('jumping-jack'),
  'burpee': pair('burpee'),
  'high-knees': pair('high-knees'),
};

function pair(id: string): ExerciseImage[] {
  return [
    { url: `/images/exercises/${id}-start.svg`, role: 'start' },
    { url: `/images/exercises/${id}-finish.svg`, role: 'finish' },
  ];
}

/** Exact folded exercise titles in other languages, mapped to the English name. */
const PHRASE_SOURCES: [string, string][] = [
  ['flexiones', 'push-up'],
  ['flexiones de brazos', 'push-up'],
  ['sentadilla', 'squat'],
  ['sentadillas', 'squat'],
  ['sentadilla en la pared', 'wall sit'],
  ['sentadilla en pared', 'wall sit'],
  ['sentadilla isometrica', 'wall sit'],
  ['zancada', 'lunge'],
  ['zancadas', 'lunge'],
  ['zancada inversa', 'reverse lunge'],
  ['zancadas inversas', 'reverse lunge'],
  ['zancada hacia atras', 'reverse lunge'],
  ['estocada', 'lunge'],
  ['estocada inversa', 'reverse lunge'],
  ['plancha', 'plank'],
  ['escalador', 'mountain climber'],
  ['escaladores', 'mountain climber'],
  ['abdominales en bicicleta', 'bicycle crunch'],
  ['abdominal bicicleta', 'bicycle crunch'],
  ['crunch bicicleta', 'bicycle crunch'],
  ['saltos de tijera', 'jumping jack'],
  ['salto de tijera', 'jumping jack'],
  ['burpee', 'burpee'],
  ['burpees', 'burpee'],
  ['rodillas altas', 'high knees'],
  ['puente de gluteos', 'glute bridge'],
  ['puente de gluteo', 'glute bridge'],
  ['отжимание', 'push-up'],
  ['отжимания', 'push-up'],
  ['приседание', 'squat'],
  ['приседания', 'squat'],
  ['приседания у стены', 'wall sit'],
  ['приседание у стены', 'wall sit'],
  ['выпад', 'lunge'],
  ['выпады', 'lunge'],
  ['обратный выпад', 'reverse lunge'],
  ['обратные выпады', 'reverse lunge'],
  ['планка', 'plank'],
  ['альпинист', 'mountain climber'],
  ['скручивания велосипед', 'bicycle crunch'],
  ['велосипед', 'bicycle crunch'],
  ['прыжки с разведением рук и ног', 'jumping jack'],
  ['берпи', 'burpee'],
  ['бёрпи', 'burpee'],
  ['высокие колени', 'high knees'],
  ['पुश अप', 'push-up'],
  ['स्क्वाट', 'squat'],
  ['वॉल सिट', 'wall sit'],
  ['लंज', 'lunge'],
  ['रिवर्स लंज', 'reverse lunge'],
  ['प्लैंक', 'plank'],
  ['माउंटेन क्लाइंबर', 'mountain climber'],
  ['बाइसिकल क्रंच', 'bicycle crunch'],
  ['जंपिंग जैक', 'jumping jack'],
  ['बर्पी', 'burpee'],
  ['हाई नीज', 'high knees'],
  ['俯卧撑', 'push-up'],
  ['深蹲', 'squat'],
  ['靠墙静蹲', 'wall sit'],
  ['靠墙深蹲', 'wall sit'],
  ['弓步', 'lunge'],
  ['反向弓步', 'reverse lunge'],
  ['后撤弓步', 'reverse lunge'],
  ['平板支撑', 'plank'],
  ['登山者', 'mountain climber'],
  ['自行车卷腹', 'bicycle crunch'],
  ['开合跳', 'jumping jack'],
  ['波比跳', 'burpee'],
  ['波比', 'burpee'],
  ['高抬腿', 'high knees'],
];

const byId = new Map<string, ExerciseDbEntry>();
const byStem = new Map<string, ExerciseDbEntry[]>();

const aliases = new Map<string, Partial<Record<EquipmentBucket | 'any', string>>>();

for (const entry of DB) {
  byId.set(entry.id, entry);
  const key = stemKey(entry.name);
  const list = byStem.get(key);
  if (list) list.push(entry);
  else byStem.set(key, [entry]);
}

for (const source of ALIAS_SOURCES) {
  if (!byId.has(source.id) && !ORIGINALS[source.id]) continue;
  const key = stemKey(source.name);
  const current = aliases.get(key) ?? {};
  current[source.bucket ?? 'any'] = source.id;
  aliases.set(key, current);
}

export function equipmentBucket(equipment?: string): EquipmentBucket {
  const value = (equipment || '').toLowerCase();
  if (value.includes('dumbbell')) return 'dumbbell';
  if (value.includes('gym')) return 'gym';
  return 'bodyweight';
}

function fold(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_/\\-]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PHRASES = new Map(PHRASE_SOURCES.map(([phrase, english]) => [fold(phrase), english]));

function toEnglish(name: string): string {
  const folded = fold(name);
  return PHRASES.get(folded) ?? name;
}

function normalize(name: string): string {
  return name
    .toLowerCase()
    .replace(/[_/\\-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemToken(token: string): string {
  if (IRREGULAR[token]) return IRREGULAR[token];
  if (/(ches|shes|sses|xes|zes)$/.test(token) && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 4) return token.slice(0, -1);
  return token;
}

function stemKey(name: string): string {
  let normalized = normalize(name);
  normalized = normalized.replace(/\bpush ups?\b/g, 'pushup');
  normalized = normalized.replace(/\bpull ups?\b/g, 'pullup');
  normalized = normalized.replace(/\bsit ups?\b/g, 'situp');
  normalized = normalized.replace(/\bbody weight\b/g, 'bodyweight');
  const tokens = normalized
    .split(' ')
    .filter((token) => token && !STOP.has(token))
    .map(stemToken);
  return [...new Set(tokens)].sort().join(' ');
}

function pickShortest(entries: ExerciseDbEntry[]): ExerciseDbEntry {
  return [...entries].sort((a, b) => a.name.length - b.name.length || a.id.length - b.id.length)[0];
}

/**
 * Library id for this exercise name, or null when no verified photo exists.
 */
const HOLD_IDS = new Set(['Plank', 'wall-sit']);

export function resolveExerciseId(exerciseName: string, equipment?: string): string | null {
  const key = stemKey(toEnglish(exerciseName || ''));
  if (!key) return null;

  const exact = byStem.get(key);
  if (exact?.length) return pickShortest(exact).id;

  const alias = aliases.get(key);
  if (!alias) return null;
  const bucket = equipmentBucket(equipment);
  const id = alias[bucket] || alias.any;
  if (!id) return null;
  return byId.has(id) || ORIGINALS[id] ? id : null;
}

/** Timed holds stay holds after the exercise name is translated. */
export function isHoldExercise(name: string, equipment?: string): boolean {
  const id = resolveExerciseId(name, equipment);
  if (id && HOLD_IDS.has(id)) return true;
  const folded = fold(toEnglish(name));
  return /\b(plank|wall sit|dead hang|hollow hold|isometric|static hold)\b/.test(folded) || /\bhold\b/.test(folded);
}

function toImages(entry: ExerciseDbEntry): ExerciseImage[] {
  const urls: string[] = [];
  for (const relative of entry.images || []) {
    const url = `${FREE_EXERCISE_CDN}/${relative}`;
    if (!urls.includes(url)) urls.push(url);
    if (urls.length === 2) break;
  }
  if (urls.length === 2) {
    return [
      { url: urls[0], role: 'start' },
      { url: urls[1], role: 'finish' },
    ];
  }
  if (urls.length === 1) return [{ url: urls[0], role: 'demonstration' }];
  return [];
}

export function getExerciseImages(exerciseName: string, equipment?: string): ExerciseImage[] {
  const id = resolveExerciseId(exerciseName, equipment);
  if (!id) return [];
  if (ORIGINALS[id]) return ORIGINALS[id];
  const entry = byId.get(id);
  return entry ? toImages(entry) : [];
}
