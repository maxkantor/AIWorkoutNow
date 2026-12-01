/**
 * Deterministic recommendation engine for post-workout affiliate products.
 * Suggests at most three items that match the workout's equipment.
 * An approved ASIN becomes a product link. Everything else stays a search.
 */

import { approvedAsin, approvedSearchQuery, resolveAffiliateLink } from '../../utils/affiliateCatalog';

export type AffiliateRelevance = 'required' | 'optional';

export interface AffiliateProduct {
  id: string;
  titleKey: string;
  descriptionKey: string;
  whyKey: string;
  searchQuery: string;
  category: string;
  image: string;
  relevance: AffiliateRelevance;
  affiliateUrl: string;
  asin: string | null;
  linkType: 'dp' | 'search';
}

export interface WorkoutInputs {
  fitnessLevel: string;
  workoutType: string;
  duration: number;
  equipment: string;
  injuries: string[];
  goals: string[];
}

type CatalogItem = {
  titleKey: string;
  descriptionKey: string;
  whyKey: string;
  whyRequiredKey?: string;
  searchQuery: string;
  asin: string | null;
  category: string;
  image: string;
};

function item(id: string, searchQuery: string, whyRequired = false, withImage = true): CatalogItem {
  const key = id.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
  return {
    titleKey: `products.items.${key}.title`,
    descriptionKey: `products.items.${key}.description`,
    whyKey: `products.items.${key}.why`,
    whyRequiredKey: whyRequired ? `products.items.${key}.whyRequired` : undefined,
    searchQuery: approvedSearchQuery(id, searchQuery),
    asin: approvedAsin(id),
    category: id,
    image: withImage ? `/images/equipment/${id}.svg` : '',
  };
}

const PRODUCT_CATALOG: Record<string, CatalogItem> = {
  'resistance-bands': item('resistance-bands', 'Resistance Bands Set', true),
  'yoga-mat': item('yoga-mat', 'Exercise Mat'),
  'adjustable-dumbbells': item('adjustable-dumbbells', 'Adjustable Dumbbells'),
  'lifting-gloves': item('lifting-gloves', 'Workout Gloves'),
  kettlebell: item('kettlebell', 'Kettlebell'),
  'pull-up-bar': item('pull-up-bar', 'Pull Up Bar'),
  'jump-rope': item('jump-rope', 'Jump Rope'),
  'foam-roller': item('foam-roller', 'Foam Roller'),
  'adjustable-bench': item('adjustable-bench', 'Adjustable Workout Bench'),
  'medicine-ball': item('medicine-ball', 'Medicine Ball'),
  'suspension-trainer': item('suspension-trainer', 'Suspension Trainer'),
  'weighted-vest': item('weighted-vest', 'Weighted Vest'),
  'running-shoes': item('running-shoes', 'Running Shoes'),
  'knee-sleeves': item('knee-sleeves', 'Knee Sleeves'),
  'whey-protein': item('whey-protein', 'Whey Protein Powder', false, false),
  'electrolyte-powder': item('electrolyte-powder', 'Electrolyte Powder', false, false),
  'protein-shaker': item('protein-shaker', 'Protein Shaker Bottle', false, false),
};

function normalizeForMatch(str: string): string {
  return str.toLowerCase().trim();
}

function injuriesInclude(injuries: string[], term: string): boolean {
  const normalized = normalizeForMatch(term);
  return injuries.some((injury) => {
    const value = normalizeForMatch(injury);
    return value.includes(normalized) || normalized.includes(value);
  });
}

/**
 * Up to 3 category searches that match this workout. No filler items.
 * Bodyweight accessories stay optional. Search text is never stored as an ASIN.
 */
export function getAffiliateRecommendations(
  inputs: WorkoutInputs,
  exerciseNames: string[] = [],
  affiliateTag?: string | null
): AffiliateProduct[] {
  const equipment = normalizeForMatch(inputs.equipment || '');
  const workoutType = normalizeForMatch(inputs.workoutType || '');
  const exercises = exerciseNames.join(' ').toLowerCase();
  const gym = equipment.includes('gym');
  const bodyweight =
    !gym &&
    !equipment.includes('dumbbell') &&
    !equipment.includes('resistance') &&
    (equipment.includes('minimal') || equipment.includes('bodyweight') || equipment === '' || equipment.includes('none'));
  const mentions = (pattern: RegExp) => pattern.test(exercises);
  const picked: { id: string; relevance: AffiliateRelevance }[] = [];
  const added = new Set<string>();

  const add = (id: string, relevance: AffiliateRelevance) => {
    if (added.has(id) || !PRODUCT_CATALOG[id]) return;
    added.add(id);
    picked.push({ id, relevance });
  };

  if (!gym && (equipment.includes('dumbbell') || mentions(/dumbbell/))) add('adjustable-dumbbells', 'required');
  if (!gym && (equipment.includes('resistance') || mentions(/\bband/))) add('resistance-bands', 'required');
  if (!gym && mentions(/kettlebell/)) add('kettlebell', 'required');
  if (!gym && mentions(/pull-?\s?ups?|chin-?\s?ups?|pullups?|chinups?/)) add('pull-up-bar', 'required');
  if (mentions(/jump\s?rope|skipping rope/)) add('jump-rope', 'required');
  if (mentions(/medicine ball|med ball/)) add('medicine-ball', 'required');
  if (!gym && mentions(/suspension trainer|\btrx\b/)) add('suspension-trainer', 'required');
  if (!gym && mentions(/\bbench\b/)) add('adjustable-bench', 'required');
  if (mentions(/weighted vest|weight vest/)) add('weighted-vest', 'required');
  if (mentions(/foam roll/)) add('foam-roller', 'optional');
  if (injuriesInclude(inputs.injuries || [], 'knee')) add('knee-sleeves', 'optional');
  if (equipment.includes('dumbbell') || mentions(/dumbbell/)) add('lifting-gloves', 'optional');
  if (mentions(/\b(run|jog|sprint)\b/) && /cardio|run|endurance/.test(`${workoutType} ${exercises}`)) {
    add('running-shoes', 'optional');
  }
  const hasRequired = picked.some((entry) => entry.relevance === 'required');
  if (mentions(/push|plank|crunch|sit-?up|burpee|bridge|floor/) || (!hasRequired && bodyweight)) {
    add('yoga-mat', 'optional');
  }
  if (!hasRequired && bodyweight) add('resistance-bands', 'optional');

  const goals = (inputs.goals || []).join(' ').toLowerCase();
  const context = `${workoutType} ${goals}`;
  const strengthContext = /strength|muscle|hypertrophy|\bpower\b/.test(context);
  const cardioContext = /cardio|hiit|endurance|stamina|conditioning/.test(context) || mentions(/\b(run|jog|sprint)\b/);
  if (strengthContext) {
    add('whey-protein', 'optional');
    add('protein-shaker', 'optional');
  }
  if (cardioContext) add('electrolyte-powder', 'optional');

  const ordered = [
    ...picked.filter((entry) => entry.relevance === 'required'),
    ...picked.filter((entry) => entry.relevance === 'optional'),
  ].slice(0, 3);

  return ordered.map(({ id, relevance }) => {
    const product = PRODUCT_CATALOG[id];
    const whyKey = relevance === 'required' && product.whyRequiredKey ? product.whyRequiredKey : product.whyKey;
    const link = resolveAffiliateLink(
      { id, searchQuery: product.searchQuery, asin: product.asin },
      affiliateTag ?? null
    );
    return {
      id,
      titleKey: product.titleKey,
      descriptionKey: product.descriptionKey,
      whyKey,
      searchQuery: link.searchQuery,
      category: product.category,
      image: product.image,
      relevance,
      affiliateUrl: link.href,
      asin: link.asin,
      linkType: link.linkType,
    };
  });
}
