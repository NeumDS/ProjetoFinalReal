import { NavLink } from "react-router-dom";
import { APP_ROUTES } from "../../routes/routeMeta";
import { ChevronLeftIcon, CloseIcon } from "../ui/Icons";
import "./Sidebar.css";

function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
}) {
  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${collapsed ? "sidebar--collapsed" : ""} ${
          mobileOpen ? "sidebar--mobile-open" : ""
        }`}
        aria-label="Navegação principal"
      >
        <div className="sidebar__brand">
          {!collapsed && (
            <div className="sidebar__brand-identity">
              <span className="sidebar__brand-name">Gestor de Pousadas</span>
            </div>
          )}

          <button
            type="button"
            className="sidebar__collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
            title={collapsed ? "Expandir menu" : "Recolher menu"}
          >
            <ChevronLeftIcon
              width={18}
              height={18}
              className={`sidebar__collapse-icon ${
                collapsed ? "sidebar__collapse-icon--rotated" : ""
              }`}
            />
          </button>

          <button
            type="button"
            className="sidebar__mobile-close"
            onClick={onCloseMobile}
            aria-label="Fechar menu"
          >
            <CloseIcon width={18} height={18} />
          </button>
        </div>

        <nav className="sidebar__nav">
          {!collapsed && <span className="sidebar__section-label">Menu</span>}

          <ul className="sidebar__list">
            {APP_ROUTES.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.path} className="sidebar__item">
                  <NavLink
                    to={item.path}
                    onClick={onCloseMobile}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `sidebar__link ${isActive ? "sidebar__link--active" : ""}`
                    }
                  >
                    <span className="sidebar__link-icon">
                      <Icon width={19} height={19} />
                    </span>
                    {!collapsed && (
                      <span className="sidebar__link-label">{item.label}</span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar__footer">
          {!collapsed ? (
            <div className="sidebar__footer-info">
              <span className="sidebar__footer-title">Administração</span>
              <span className="sidebar__footer-subtitle">Painel Operacional</span>
            </div>
          ) : (
            <div className="sidebar__footer-dot" title="Painel Operacional" />
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
