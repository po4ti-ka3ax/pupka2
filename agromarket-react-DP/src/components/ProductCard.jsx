import { Link } from 'react-router-dom';
import AddToCartButton from './AddToCartButton';
import StockEditor from './StockEditor';

// onStockSaved передаётся только владельцу товара (или админу) — тогда видно редактор остатка
export default function ProductCard({ product, onDelete, onStockSaved, featured }) {
  return (
    <article
      className={featured ? 'card card--featured' : 'card'}
      data-testid="product-card"
    >
      {featured && <span className="badge">Товар недели</span>}
      <img src={product.image} alt={product.name} />
      <h3>
        <Link to={`/products/${product.id}`}>{product.name}</Link>
      </h3>
      {product.category && <p className="category">{product.category}</p>}
      <p>{product.price} тг</p>
      {/* «Нет в наличии» теперь показывает сама кнопка (AddToCartButton) */}
      {/* <button
        onClick={() => onAdd && onAdd(product)}
        disabled={isOutOfStock}
      >
        В корзину
      </button> */}

      <AddToCartButton product={product} /> 
      {onStockSaved && <StockEditor product={product} onSaved={onStockSaved} />}
      {onDelete && (
        <button type="button" className="danger" onClick={() => onDelete(product)}>
          Удалить
        </button>
      )}
    </article>
  );
}
