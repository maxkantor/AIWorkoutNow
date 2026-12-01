/**
 * Amazon Associates link builder.
 *
 * GET /amazon-associate-tag is the source of truth. Product URLs receive that
 * runtime tag. FALLBACK_AFFILIATE_TAG is used only when that request fails.
 * The cached value refreshes 5 minutes after it was fetched.
 */

import { getAmazonAssociateTag } from '../services/api';

export const AFFILIATE_TAG_REFRESH_MS = 5 * 60 * 1000;

/** Required US Associates disclosure. Kept in English in every locale. */
export const AMAZON_ASSOCIATE_DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases.';

const REJECTED_TAGS = new Set(['a27a1e1fq1ncs-20', 'aiworkoutnow-20']);
const TAG_PATTERN = /^[A-Za-z0-9]{2,40}-20$/;

/** Used only when the tag request fails. Never interpolated at each call site. */
export const FALLBACK_AFFILIATE_TAG = 'maxkantorcook-20';

let cachedTag: string | null = null;
let fetchFailed = false;
let fetchedAt = 0;
let hasFetched = false;
let inFlight: Promise<string | null> | null = null;

export function normalizeAffiliateTag(raw: string | null | undefined): string | null {
  const value = (raw || '').trim();
  if (!value || REJECTED_TAGS.has(value.toLowerCase()) || !TAG_PATTERN.test(value)) return null;
  return value;
}

/**
 * Fetch the configured tracking ID. Safe to call more than once.
 * Returns null when affiliate links must be non-affiliate.
 */
export function initAffiliateTag(force = false): Promise<string | null> {
  if (!force && hasFetched && Date.now() - fetchedAt < AFFILIATE_TAG_REFRESH_MS) {
    return Promise.resolve(getAffiliateTag());
  }
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const tag = normalizeAffiliateTag(await getAmazonAssociateTag());
      cachedTag = tag;
      fetchFailed = false;
      if (!tag) {
        console.warn(
          '[AffiliateConfig] Amazon tracking ID was empty. Links omit the tag until SSM /aiworkoutnow/amazon-associate-id contains a valid Associates tag. Refresh interval: 5 minutes.'
        );
      }
    } catch (error) {
      cachedTag = null;
      fetchFailed = true;
      console.warn('[AffiliateConfig] Failed to read the Amazon tracking ID. Using the fallback tag.', error);
    } finally {
      fetchedAt = Date.now();
      hasFetched = true;
      inFlight = null;
    }
    return getAffiliateTag();
  })();
  return inFlight;
}

/** Runtime tag. The fallback is returned only after the tag request has failed. */
export function getAffiliateTag(): string | null {
  if (cachedTag) return cachedTag;
  if (fetchFailed) return FALLBACK_AFFILIATE_TAG;
  return null;
}

export function buildAmazonSearchUrl(query: string, affiliateTag?: string | null): string {
  const tag = affiliateTag === undefined ? getAffiliateTag() : normalizeAffiliateTag(affiliateTag);
  const base = `https://www.amazon.com/s?k=${encodeURIComponent(query)}`;
  return tag ? `${base}&tag=${encodeURIComponent(tag)}` : base;
}

/** Product URL for a real ASIN. Search text is never accepted as an ASIN. */
export function buildAmazonProductUrl(asin: string, affiliateTag?: string | null): string | null {
  if (!/^B[A-Za-z0-9]{9}$/.test(asin)) return null;
  const tag = affiliateTag === undefined ? getAffiliateTag() : normalizeAffiliateTag(affiliateTag);
  const base = `https://www.amazon.com/dp/${asin}`;
  return tag ? `${base}?tag=${encodeURIComponent(tag)}` : base;
}
