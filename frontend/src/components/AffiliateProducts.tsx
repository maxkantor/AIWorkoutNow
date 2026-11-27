import { AMAZON_ASSOCIATE_DISCLOSURE, buildAmazonSearchUrl, getAffiliateTag } from '../utils/amazonAffiliate';
import './AffiliateProducts.css';

interface AffiliateProductsProps {
  workoutType: string;
}

/**
 * Unused legacy card. Category searches only. No invented ASINs or prices.
 */
function AffiliateProducts({ workoutType }: AffiliateProductsProps) {
  const productMap: Record<string, { name: string; query: string }[]> = {
    'full-body': [
      { name: 'Adjustable Dumbbells', query: 'Adjustable Dumbbells' },
      { name: 'Exercise Mat', query: 'Exercise Mat' },
      { name: 'Resistance Bands Set', query: 'Resistance Bands Set' },
    ],
    cardio: [
      { name: 'Jump Rope', query: 'Jump Rope' },
      { name: 'Foam Roller', query: 'Foam Roller' },
    ],
    strength: [
      { name: 'Adjustable Dumbbells', query: 'Adjustable Dumbbells' },
      { name: 'Adjustable Workout Bench', query: 'Adjustable Workout Bench' },
    ],
    yoga: [
      { name: 'Exercise Mat', query: 'Exercise Mat' },
    ],
  };

  const products = productMap[workoutType] || productMap['full-body'];
  const tag = getAffiliateTag();

  return (
    <div className="affiliate-products">
      <h3 className="affiliate-title">Recommended Equipment</h3>
      {tag && <p className="affiliate-disclosure">{AMAZON_ASSOCIATE_DISCLOSURE}</p>}
      <div className="products-grid">
        {products.map((product) => (
          <div key={product.query} className="product-card">
            <div className="product-info">
              <h4>{product.name}</h4>
              <span className="product-category">Equipment category</span>
            </div>
            <a
              href={buildAmazonSearchUrl(product.query, tag)}
              target="_blank"
              rel="sponsored noopener noreferrer"
              className="product-link"
            >
              Shop on Amazon
            </a>
            <p>Opens an Amazon search for this type of item, not a specific product page.</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AffiliateProducts;
