import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext.jsx";

function Header() {
  const { count } = useCart();
  const { user } = useAuth();

  return (
    <header className="site-header">
      <Link to="/" className="logo">🌾 АгроМаркет</Link>

      <nav>
        <ul className="nav-links">
          <li><a href="/#catalog">Каталог</a></li>
          <li><Link to="/farmers">Фермеры</Link></li>
          <li><a href="/#delivery">Доставка</a></li>
          <li><a href="/#contact">Контакты</a></li>
          {user && <li><Link to="/orders">Мои заказы</Link></li>}
          {/* покупателю ссылка не нужна: сервер всё равно ответит 403 */}
          {user?.role === "farmer" && <li><Link to="/farmer/orders">Заказы на мои товары</Link></li>}
        </ul>
      </nav>

      <Link to="/cart">Корзина ({count})</Link>
    </header>
  );
}

export default Header;
