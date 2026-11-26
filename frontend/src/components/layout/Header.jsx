import { useLocation } from "react-router-dom";
import { getRouteMeta } from "../../routes/routeMeta";
import { BellIcon, MenuIcon } from "../ui/Icons";
import "./Header.css";

function Header({ onOpenMobileMenu }) {
  const { pathname } = useLocation();
  const routeMeta = getRouteMeta(pathname);

  return (
    <header className="app-header">
      <div className="app-header__left">
        <button
          type="button"
          className="app-header__menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu de navegação"
        >
          <MenuIcon width={20} height={20} />
        </button>

        <div className="app-header__titles">
          <h1 className="app-header__title">{routeMeta.title}</h1>
          {routeMeta.subtitle && (
            <p className="app-header__subtitle">{routeMeta.subtitle}</p>
          )}
        </div>
      </div>

      <div className="app-header__actions">
        <button
          type="button"
          className="app-header__icon-btn"
          aria-label="Notificações"
          title="Notificações"
        >
          <BellIcon width={19} height={19} />
        </button>
      </div>
    </header>
  );
}

export default Header;
