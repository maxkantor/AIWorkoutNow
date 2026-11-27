import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { AffiliateProduct } from '../seo/workoutPlanLibrary';
import { AMAZON_ASSOCIATE_DISCLOSURE, buildAmazonSearchUrl, getAffiliateTag, initAffiliateTag } from '../utils/amazonAffiliate';
import './EquipmentRecommendations.css';

interface EquipmentRecommendationsProps {
  products: AffiliateProduct[];
  title?: string;
}

/** Amazon search URL. The tracking ID is added only when a verified tag is configured. */
function getAmazonHref(product: AffiliateProduct, tag: string | null): string {
  const placeholder = (product.amazonUrlPlaceholder || '').trim();
  if (placeholder.startsWith('https://') || placeholder.startsWith('http://')) {
    return placeholder;
  }
  return buildAmazonSearchUrl(product.name || 'fitness equipment', tag);
}

export default function EquipmentRecommendations({
  products,
  title,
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
        {products.map((product, i) => (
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
                href={getAmazonHref(product, tag)}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
                className="equipment-recommendations__link"
                title={t('products.ariaViewOnAmazon', { title: product.name, defaultValue: 'Opens Amazon search in a new tab' })}
              >
                {viewOnAmazon}
              </a>
            </div>
          </li>
        ))}
      </ul>
      {tag && <p className="equipment-recommendations__disclosure">{AMAZON_ASSOCIATE_DISCLOSURE}</p>}
    </section>
  );
}
