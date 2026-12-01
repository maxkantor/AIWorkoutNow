import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AffiliateProduct } from '../seo/workoutPlanLibrary';
import { AMAZON_ASSOCIATE_DISCLOSURE, getAffiliateTag, initAffiliateTag } from '../utils/amazonAffiliate';
import { resolvePlaceholderLink, type ResolvedAffiliateLink } from '../utils/affiliateCatalog';
import { buildAffiliateClickRecords, trackAffiliateClickGA4 } from '../utils/affiliateTracking';
import { trackAffiliateClick } from '../services/api';
import { getDeviceId } from '../utils/storage';
import './EquipmentRecommendations.css';

interface EquipmentRecommendationsProps {
  products: AffiliateProduct[];
  title?: string;
  workoutType?: string;
  equipmentAvailable?: string;
  workoutId?: string;
}

function resolveEquipmentLink(product: AffiliateProduct, tag: string | null): ResolvedAffiliateLink {
  const placeholder = (product.amazonUrlPlaceholder || '').trim();
  if (placeholder.startsWith('https://') || placeholder.startsWith('http://')) {
    return {
      href: placeholder,
      linkType: placeholder.includes('/dp/') ? 'dp' : 'search',
      asin: null,
      searchQuery: product.name || 'fitness equipment',
      category: product.category || product.name,
    };
  }
  return resolvePlaceholderLink(placeholder, product.name || 'fitness equipment', tag);
}

export default function EquipmentRecommendations({
  products,
  title,
  workoutType = '',
  equipmentAvailable = '',
  workoutId = '',
}: EquipmentRecommendationsProps) {
  const { t } = useTranslation();
  const [tag, setTag] = useState<string | null>(getAffiliateTag());

  useEffect(() => {
    let alive = true;
    initAffiliateTag().then((value) => {
      if (alive) setTag(value);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!products || products.length === 0) return null;
  const sectionTitle = title ?? t('pages.workoutPlan.sectionEquipment', { defaultValue: 'Equipment recommendations' });
  const viewOnAmazon = t('products.searchButton', { defaultValue: 'Shop on Amazon' });

  return (
    <section className="equipment-recommendations" aria-labelledby="equipment-recommendations-heading">
      <h2 id="equipment-recommendations-heading" className="equipment-recommendations__title">
        {sectionTitle}
      </h2>
      <ul className="equipment-recommendations__list">
        {products.map((product, i) => {
          const link = resolveEquipmentLink(product, tag);
          return (
          <li key={i} className="equipment-recommendations__card">
            <div className="equipment-recommendations__card-inner">
              {product.badge && (
                <span className="equipment-recommendations__badge" aria-hidden="true">
                  {product.badge}
                </span>
              )}
              <h3 className="equipment-recommendations__name">{product.name}</h3>
              <p className="equipment-recommendations__description">{product.description}</p>
              <a
                href={link.href}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="equipment-recommendations__link"
                title={t('products.ariaViewOnAmazon', { title: product.name, defaultValue: 'Opens Amazon in a new tab' })}
                onClick={() => {
                  const click = buildAffiliateClickRecords({
                    itemTitle: product.name,
                    category: link.category,
                    placement: 'workout_type_page',
                    workoutType,
                    equipmentAvailable,
                    asin: link.asin,
                    searchQuery: link.searchQuery,
                    linkType: link.linkType,
                    deviceId: getDeviceId(),
                    workoutId: workoutId || workoutType,
                    linkText: product.name,
                  });
                  trackAffiliateClickGA4(click.ga4);
                  trackAffiliateClick(click.backend);
                }}
              >
                {viewOnAmazon}
              </a>
            </div>
          </li>
          );
        })}
      </ul>
      {tag && <p className="equipment-recommendations__disclosure">{AMAZON_ASSOCIATE_DISCLOSURE}</p>}
    </section>
  );
}
