/**
 * Amazon Associates link builder.
 *
 * The tracking ID comes only from GET /amazon-associate-tag, which reads
 * SSM /aiworkoutnow/amazon-associate-id. There is no hardcoded tag.
 * A missing, malformed, or rejected ID is omitted from the URL.
 * The cached value refreshes 5 minutes after it was fetched.
 */

import { getAmazonAssociateTag } from '../services/api';

export const AFFILIATE_TAG_REFRESH_MS = 5 * 60 * 1000;

/** Required US Associates disclosure. Kept in English in every locale. */
export const AMAZON_ASSOCIATE_DISCLOSURE = 'As an Amazon Associate I earn from qualifying purchases.';

const REJECTED_TAGS = new Set(['a27a1e1fq1ncs-20', 'aiworkoutnow-20']);
const TAG_PATTERN = /^[A-Za-z0-9]{2,40}-20$/;

let cachedTag: string | null = null;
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
    return Promise.resolve(cachedTag);
  }
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const tag = normalizeAffiliateTag(await getAmazonAssociateTag());
      cachedTag = tag;
      if (!tag) {
        console.warn(
          '[AffiliateConfig] No verified Amazon tracking ID. Links omit the tag until SSM /aiworkoutnow/amazon-associate-id contains a valid Associates tag. Refresh interval: 5 minutes.'
        );
      }
    } catch (error) {
      cachedTag = null;
      console.warn('[AffiliateConfig] Failed to read the Amazon tracking ID. Links omit the tag.', error);
    } finally {
      fetchedAt = Date.now();
      hasFetched = true;
      inFlight = null;
    }
    return cachedTag;
  })();
  return inFlight;
}

/** Cached tracking ID, or null when links must not carry a tag. */
export function getAffiliateTag(): string | null {
  return cachedTag;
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
