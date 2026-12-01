/**
 * Prints the approved href table and both click payloads.
 * Run: npx tsx scripts/verify-affiliate-links.ts
 */
import { approvedAffiliateHrefs, resolvePlaceholderLink } from '../src/utils/affiliateCatalog.ts';
import { FALLBACK_AFFILIATE_TAG } from '../src/utils/amazonAffiliate.ts';
import { buildAffiliateClickRecords } from '../src/utils/affiliateTracking.ts';
import { getAffiliateRecommendations } from '../src/services/recommendations/affiliateRecommendations.ts';

const tag = 'maxkantorcook-20';

const expected = [
  ['Resistance Bands Set', 'https://www.amazon.com/dp/B01AVDVHTI?tag=maxkantorcook-20', 'dp'],
  ['Non-Slip Yoga Mat', 'https://www.amazon.com/dp/B07X2WMP1Y?tag=maxkantorcook-20', 'dp'],
  ['Foam Roller', 'https://www.amazon.com/dp/B0040EGNIU?tag=maxkantorcook-20', 'dp'],
  ['Adjustable Dumbbells Set', 'https://www.amazon.com/dp/B00A21NRNO?tag=maxkantorcook-20', 'dp'],
  ['Lifting Gloves & Grips', 'https://www.amazon.com/dp/B01GT2O5IK?tag=maxkantorcook-20', 'dp'],
  ['Protein Shaker Bottle', 'https://www.amazon.com/dp/B0B1375HLR?tag=maxkantorcook-20', 'dp'],
  ['Electrolyte Powder', 'https://www.amazon.com/dp/B0BQ4G7LY8?tag=maxkantorcook-20', 'dp'],
  ['Running Shoes', 'https://www.amazon.com/s?k=Running%20Shoes&tag=maxkantorcook-20', 'search'],
  ['Whey Protein Powder', 'https://www.amazon.com/dp/B000QSNYGI?tag=maxkantorcook-20', 'dp'],
  ['Knee Sleeves', 'https://www.amazon.com/dp/B00SW2OB30?tag=maxkantorcook-20', 'dp'],
] as const;

const rows = approvedAffiliateHrefs(tag);
let failed = false;

console.log('category\thref\tlinkType');
for (const row of expected) {
  const actual = rows.find((item) => item.category === row[0]);
  const ok = actual?.href === row[1] && actual.linkType === row[2];
  console.log(`${row[0]}\t${actual?.href ?? 'MISSING'}\t${actual?.linkType ?? ''}\t${ok ? 'OK' : 'FAIL'}`);
  if (!ok) failed = true;
}

const strengthBands = resolvePlaceholderLink('__AMAZON_LINK_RESISTANCE_BANDS_STRENGTH__', 'Resistance Bands', tag);
const dumbbells = resolvePlaceholderLink('__AMAZON_LINK_DUMBBELL_SET__', 'Dumbbell Set', tag);
const shoes = resolvePlaceholderLink('__AMAZON_LINK_RUNNING_SHOES_UNUSED__', 'Running Shoes', tag);
console.log(`placeholder bands\t${strengthBands.href}\t${strengthBands.linkType}\t${strengthBands.asin}`);
console.log(`placeholder dumbbells\t${dumbbells.href}\t${dumbbells.linkType}\t${dumbbells.asin}`);
console.log(`unmapped search\t${shoes.href}\t${shoes.linkType}\t${shoes.asin}`);
if (strengthBands.href !== expected[0][1] || dumbbells.href !== expected[3][1] || shoes.linkType !== 'search' || shoes.asin !== null) {
  failed = true;
}

if (FALLBACK_AFFILIATE_TAG !== 'maxkantorcook-20') {
  console.error(`fallback is ${FALLBACK_AFFILIATE_TAG}`);
  failed = true;
}

const cards = getAffiliateRecommendations(
  { fitnessLevel: 'intermediate', workoutType: 'strength', duration: 30, equipment: 'dumbbells', injuries: ['knee'], goals: [] },
  ['Dumbbell bench press'],
  tag
);
console.log('generated cards');
for (const card of cards) {
  console.log(`${card.id}\t${card.affiliateUrl}\t${card.linkType}\t${card.asin}`);
}
if (cards.length > 3) failed = true;
const dumbbellCard = cards.find((card) => card.id === 'adjustable-dumbbells');
if (!dumbbellCard || dumbbellCard.affiliateUrl !== expected[3][1] || dumbbellCard.asin !== 'B00A21NRNO') failed = true;

const strengthSupplements = getAffiliateRecommendations(
  { fitnessLevel: 'intermediate', workoutType: 'strength', duration: 30, equipment: 'gym', injuries: [], goals: ['strength'] },
  [],
  tag
);
const cardioSupplements = getAffiliateRecommendations(
  { fitnessLevel: 'intermediate', workoutType: 'endurance', duration: 30, equipment: 'gym', injuries: [], goals: [] },
  [],
  tag
);
console.log('picker supplements');
for (const card of [...strengthSupplements, ...cardioSupplements]) {
  console.log(`${card.id}\t${card.relevance}\t${card.affiliateUrl}\t${card.asin}`);
}
const expectOptional = (list: typeof strengthSupplements, id: string, href: string) => {
  const card = list.find((item) => item.id === id);
  if (!card || card.relevance !== 'optional' || card.affiliateUrl !== href || list.length > 3) failed = true;
};
expectOptional(strengthSupplements, 'whey-protein', 'https://www.amazon.com/dp/B000QSNYGI?tag=maxkantorcook-20');
expectOptional(strengthSupplements, 'protein-shaker', 'https://www.amazon.com/dp/B0B1375HLR?tag=maxkantorcook-20');
expectOptional(cardioSupplements, 'electrolyte-powder', 'https://www.amazon.com/dp/B0BQ4G7LY8?tag=maxkantorcook-20');
if (strengthSupplements.some((card) => card.relevance === 'required') || cardioSupplements.some((card) => card.relevance === 'required')) {
  failed = true;
}

const wheyLink = resolvePlaceholderLink('__AMAZON_LINK_WHEY_PROTEIN__', 'Whey Protein Powder', tag);
const electrolyteLink = resolvePlaceholderLink('__AMAZON_LINK_ELECTROLYTE_POWDER__', 'Electrolyte Powder', tag);
const shakerLink = resolvePlaceholderLink('__AMAZON_LINK_PROTEIN_SHAKER__', 'Protein Shaker Bottle', tag);
console.log(`placeholder whey\t${wheyLink.href}`);
console.log(`placeholder electrolyte\t${electrolyteLink.href}`);
console.log(`placeholder shaker\t${shakerLink.href}`);
if (wheyLink.href !== 'https://www.amazon.com/dp/B000QSNYGI?tag=maxkantorcook-20') failed = true;
if (electrolyteLink.href !== 'https://www.amazon.com/dp/B0BQ4G7LY8?tag=maxkantorcook-20') failed = true;
if (shakerLink.href !== 'https://www.amazon.com/dp/B0B1375HLR?tag=maxkantorcook-20') failed = true;

const generated = buildAffiliateClickRecords({
  itemTitle: 'Adjustable Dumbbells Set',
  category: 'adjustable-dumbbells',
  placement: 'post_workout',
  workoutType: 'strength',
  equipmentAvailable: 'dumbbells',
  asin: 'B00A21NRNO',
  searchQuery: 'Adjustable Dumbbells',
  linkType: 'dp',
  deviceId: 'device-local',
  workoutId: 'workout-1',
  linkText: 'adjustable-dumbbells',
});
const typePage = buildAffiliateClickRecords({
  itemTitle: 'Running Shoes',
  category: 'running-shoes',
  placement: 'workout_type_page',
  workoutType: 'endurance',
  equipmentAvailable: 'minimal',
  asin: null,
  searchQuery: 'Running Shoes',
  linkType: 'search',
  deviceId: 'device-local',
  workoutId: 'endurance',
  linkText: 'Running Shoes',
});
console.log('GA4 post_workout');
console.log(JSON.stringify(generated.ga4));
console.log('POST post_workout');
console.log(JSON.stringify(generated.backend));
console.log('GA4 workout_type_page');
console.log(JSON.stringify(typePage.ga4));
console.log('POST workout_type_page');
console.log(JSON.stringify(typePage.backend));

const ga4Text = JSON.stringify(generated.ga4) + JSON.stringify(typePage.ga4);
if (ga4Text.includes('device') || ga4Text.includes('@') || !('item_id' in generated.ga4) || generated.ga4.link_type !== 'dp') {
  failed = true;
}
if (generated.backend.asin !== 'B00A21NRNO' || typePage.backend.asin !== null || typePage.ga4.item_id !== null) {
  failed = true;
}
if (JSON.stringify(rows).includes('B0F4JNT8F5') || JSON.stringify(rows).includes('aiworkoutnow-20')) {
  failed = true;
}

if (failed) {
  console.error('affiliate link verification failed');
  process.exit(1);
}
console.log('affiliate link verification passed');
