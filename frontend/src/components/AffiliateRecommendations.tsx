import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getAffiliateRecommendations, AffiliateProduct } from '../services/recommendations/affiliateRecommendations';
import type { WorkoutInputs } from '../services/recommendations/affiliateRecommendations';
import { buildAffiliateClickRecords, trackAffiliateClickGA4 } from '../utils/affiliateTracking';
import { trackAffiliateClick } from '../services/api';
import { getDeviceId } from '../utils/storage';
import { AMAZON_ASSOCIATE_DISCLOSURE, getAffiliateTag, initAffiliateTag } from '../utils/amazonAffiliate';
import './AffiliateRecommendations.css';

interface AffiliateRecommendationsProps {
  preferences: WorkoutInputs;
  workoutId: string;
  exerciseNames?: string[];
}

function AffiliateRecommendations({ preferences, workoutId, exerciseNames = [] }: AffiliateRecommendationsProps) {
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

  const products = getAffiliateRecommendations(preferences, exerciseNames, tag);

  if (products.length === 0) return null;

  const handleClick = (product: AffiliateProduct) => {
    const click = buildAffiliateClickRecords({
      itemTitle: t(product.titleKey),
      category: product.id,
      placement: 'post_workout',
      workoutType: preferences.workoutType,
      equipmentAvailable: preferences.equipment,
      asin: product.asin,
      searchQuery: product.searchQuery,
      linkType: product.linkType,
      deviceId: getDeviceId(),
      workoutId,
      linkText: product.id,
    });
    trackAffiliateClickGA4(click.ga4);
    trackAffiliateClick(click.backend);

    window.open(product.affiliateUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section className="affiliate-recommendations" aria-labelledby="affiliate-recommendations-heading">
      <h3 id="affiliate-recommendations-heading" className="affiliate-recommendations-title">
        {t('products.subtitle')}
      </h3>
      <div className="affiliate-recommendations-list" role="list">
        {products.map((product) => {
          const title = t(product.titleKey);
          return (
            <article key={product.id} className="affiliate-recommendations-card" role="listitem">
              {product.image ? (
                <img
                  className="affiliate-recommendations-image"
                  src={product.image}
                  alt=""
                  onError={(event) => {
                    event.currentTarget.style.display = 'none';
                  }}
                />
              ) : null}
              <p className={`affiliate-recommendations-badge affiliate-recommendations-badge--${product.relevance}`}>
                {t(product.relevance === 'required' ? 'products.required' : 'products.optional')}
              </p>
              <h4 className="affiliate-recommendations-card-title">{title}</h4>
              <p className="affiliate-recommendations-card-description">{t(product.descriptionKey)}</p>
              <p className="affiliate-recommendations-card-why">{t(product.whyKey)}</p>
              <a
                href={product.affiliateUrl}
                target="_blank"
                rel="sponsored noopener noreferrer"
                className="affiliate-recommendations-button"
                onClick={(e) => {
                  e.preventDefault();
                  handleClick(product);
                }}
                aria-label={t('products.ariaSearchOnAmazon', { title })}
              >
                {t('products.searchButton')}
              </a>
              {product.linkType === 'search' && (
                <p className="affiliate-recommendations-search-note">{t('products.searchNote')}</p>
              )}
            </article>
          );
        })}
      </div>
      {tag && (
        <p className="affiliate-recommendations-disclosure">
          <small>{AMAZON_ASSOCIATE_DISCLOSURE}</small>
        </p>
      )}
    </section>
  );
}

export default AffiliateRecommendations;
