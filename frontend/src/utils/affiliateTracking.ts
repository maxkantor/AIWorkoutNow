/**
 * GA4 affiliate click tracking.
 * Fires "affiliate_click" event when user clicks an affiliate link.
 */

export type AffiliatePlacement = 'post_workout' | 'workout_type_page';
export type AffiliateLinkType = 'dp' | 'search';

export interface AffiliateClickPayload {
  provider: 'amazon';
  itemTitle: string;
  category: string;
  placement: AffiliatePlacement;
  workoutType: string;
  equipmentAvailable: string;
  /** Real ASIN, or null when the link is a search. */
  item_id: string | null;
  link_type: AffiliateLinkType;
}

export interface BackendAffiliateClick {
  deviceId: string;
  asin: string | null;
  workoutId: string;
  linkText: string;
  searchQuery: string;
  category: string;
  placement: AffiliatePlacement;
  linkType: AffiliateLinkType;
}

export function buildAffiliateClickRecords(input: {
  itemTitle: string;
  category: string;
  placement: AffiliatePlacement;
  workoutType: string;
  equipmentAvailable: string;
  asin: string | null;
  searchQuery: string;
  linkType: AffiliateLinkType;
  deviceId: string;
  workoutId: string;
  linkText: string;
}): { ga4: AffiliateClickPayload; backend: BackendAffiliateClick } {
  const ga4: AffiliateClickPayload = {
    provider: 'amazon',
    itemTitle: input.itemTitle,
    category: input.category,
    placement: input.placement,
    workoutType: input.workoutType,
    equipmentAvailable: input.equipmentAvailable,
    item_id: input.asin,
    link_type: input.linkType,
  };
  return {
    ga4,
    backend: {
      deviceId: input.deviceId,
      asin: input.asin,
      workoutId: input.workoutId,
      linkText: input.linkText,
      searchQuery: input.searchQuery,
      category: input.category,
      placement: input.placement,
      linkType: input.linkType,
    },
  };
}

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
  }
}

export function trackAffiliateClickGA4(payload: AffiliateClickPayload): void {
  if (typeof window === 'undefined' || !window.gtag) return;
  try {
    window.gtag('event', 'affiliate_click', payload);
  } catch {
    // Silently ignore tracking errors
  }
}
