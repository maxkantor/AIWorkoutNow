/**
 * Curated Amazon product targets. ASINs are category recommendations.
 * Availability is not claimed here; a failed SiteStripe check sets asin to null.
 * No prices, ratings, sizes, colors, or flavors belong in app copy.
 */

import { buildAmazonProductUrl, buildAmazonSearchUrl } from './amazonAffiliate';

export type AffiliateLinkType = 'dp' | 'search';

export interface ApprovedAffiliateProduct {
  id: string;
  category: string;
  searchQuery: string;
  asin: string | null;
}

/** The nine product links plus the Running Shoes search fallback. */
export const APPROVED_AFFILIATE_PRODUCTS: ApprovedAffiliateProduct[] = [
  { id: 'resistance-bands', category: 'Resistance Bands Set', searchQuery: 'Resistance Bands Set', asin: 'B01AVDVHTI' },
  { id: 'yoga-mat', category: 'Non-Slip Yoga Mat', searchQuery: 'Non-Slip Yoga Mat', asin: 'B07X2WMP1Y' },
  { id: 'foam-roller', category: 'Foam Roller', searchQuery: 'Foam Roller', asin: 'B0040EGNIU' },
  { id: 'adjustable-dumbbells', category: 'Adjustable Dumbbells Set', searchQuery: 'Adjustable Dumbbells', asin: 'B00A21NRNO' },
  { id: 'lifting-gloves', category: 'Lifting Gloves & Grips', searchQuery: 'Workout Gloves', asin: 'B01GT2O5IK' },
  { id: 'protein-shaker', category: 'Protein Shaker Bottle', searchQuery: 'Protein Shaker Bottle', asin: 'B0B1375HLR' },
  { id: 'electrolyte-powder', category: 'Electrolyte Powder', searchQuery: 'Electrolyte Powder', asin: 'B0BQ4G7LY8' },
  { id: 'running-shoes', category: 'Running Shoes', searchQuery: 'Running Shoes', asin: null },
  { id: 'whey-protein', category: 'Whey Protein Powder', searchQuery: 'Whey Protein Powder', asin: 'B000QSNYGI' },
  { id: 'knee-sleeves', category: 'Knee Sleeves', searchQuery: 'Knee Sleeves', asin: 'B00SW2OB30' },
];

const BY_ID = new Map(APPROVED_AFFILIATE_PRODUCTS.map((product) => [product.id, product]));

/** Workout-type placeholders that share an approved product. Unlisted placeholders stay searches. */
const PLACEHOLDER_IDS: Record<string, string> = {
  __AMAZON_LINK_RESISTANCE_BANDS__: 'resistance-bands',
  __AMAZON_LINK_RESISTANCE_BANDS_STRENGTH__: 'resistance-bands',
  __AMAZON_LINK_YOGA_MAT__: 'yoga-mat',
  __AMAZON_LINK_EXERCISE_MAT__: 'yoga-mat',
  __AMAZON_LINK_ADJUSTABLE_DUMBBELLS__: 'adjustable-dumbbells',
  __AMAZON_LINK_DUMBBELL_SET__: 'adjustable-dumbbells',
  __AMAZON_LINK_WHEY_PROTEIN__: 'whey-protein',
  __AMAZON_LINK_ELECTROLYTE_POWDER__: 'electrolyte-powder',
  __AMAZON_LINK_PROTEIN_SHAKER__: 'protein-shaker',
};

export function approvedAsin(id: string): string | null {
  return BY_ID.get(id)?.asin ?? null;
}

export function approvedSearchQuery(id: string, fallback: string): string {
  return BY_ID.get(id)?.searchQuery ?? fallback;
}

export interface ResolvedAffiliateLink {
  href: string;
  linkType: AffiliateLinkType;
  asin: string | null;
  searchQuery: string;
  category: string;
}

export function resolveAffiliateLink(
  input: { id?: string; searchQuery: string; asin?: string | null },
  tag: string | null
): ResolvedAffiliateLink {
  const asin = input.asin ?? null;
  const productUrl = asin ? buildAmazonProductUrl(asin, tag) : null;
  if (productUrl) {
    return {
      href: productUrl,
      linkType: 'dp',
      asin,
      searchQuery: input.searchQuery,
      category: input.id || input.searchQuery,
    };
  }
  return {
    href: buildAmazonSearchUrl(input.searchQuery, tag),
    linkType: 'search',
    asin: null,
    searchQuery: input.searchQuery,
    category: input.id || input.searchQuery,
  };
}

export function resolvePlaceholderLink(
  placeholder: string,
  productName: string,
  tag: string | null
): ResolvedAffiliateLink {
  const id = PLACEHOLDER_IDS[placeholder.trim()];
  const approved = id ? BY_ID.get(id) : undefined;
  if (approved) {
    return resolveAffiliateLink(
      { id: approved.id, searchQuery: approved.searchQuery, asin: approved.asin },
      tag
    );
  }
  return resolveAffiliateLink({ id: productName, searchQuery: productName || 'fitness equipment', asin: null }, tag);
}

export function approvedAffiliateHrefs(tag: string): { category: string; href: string; linkType: AffiliateLinkType }[] {
  return APPROVED_AFFILIATE_PRODUCTS.map((product) => {
    const link = resolveAffiliateLink(product, tag);
    return { category: product.category, href: link.href, linkType: link.linkType };
  });
}
