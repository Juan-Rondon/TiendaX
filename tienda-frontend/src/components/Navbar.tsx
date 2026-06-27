import { useCarrito } from '../context/CarritoContext';
import logo from '../assets/logo.svg';
import { formatCOP } from '../utils/formatCurrency';

type Props = {
  onCartClick: () => void;
  onHomeClick: () => void;
  onMenuClick: () => void;
  onAccountClick: () => void;
  accountName?: string;
};

function Navbar({ onCartClick, onHomeClick, onMenuClick, onAccountClick, accountName }: Props) {
  const { totalItems, total } = useCarrito();

  return (
    <header className="navbar">
      <button className="menu-button" type="button" onClick={onMenuClick} aria-label="Abrir menú">
        <span aria-hidden="true" />
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </button>

      <button type="button" className="navbar-brand-button" onClick={onHomeClick}>
        <img className="navbar-logo" src={logo} alt="Logo de TiendaX" />
        <h1 className="navbar-title">TiendaX</h1>
      </button>

      <div className="navbar-actions">
        <button
          className="account-button"
          type="button"
          onClick={onAccountClick}
          aria-label={accountName ? `Cuenta de ${accountName}` : 'Iniciar sesión'}
          title={accountName ? `Hola, ${accountName.split(' ')[0]}` : 'Iniciar sesión'}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 12.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <button className="cart-button" type="button" onClick={onCartClick} aria-label="Ver carrito">
          <span className="cart-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" role="img">
              <path
                d="M6.4 8.2h11.2l.85 10.2a2 2 0 0 1-2 2.2H7.55a2 2 0 0 1-2-2.2l.85-10.2Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M9 8.2V6.8a3 3 0 0 1 6 0v1.4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>

          {totalItems > 0 ? <span className="cart-badge">{totalItems}</span> : null}
        </button>

        <div className="navbar-carrito">
          <span>Carrito</span>
          <strong>{formatCOP(total)}</strong>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
