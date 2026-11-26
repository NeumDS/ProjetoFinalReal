import { useState } from "react";
import { Outlet } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";
import "./MainLayout.css";

function MainLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div
      className={`main-layout ${
        sidebarCollapsed ? "main-layout--collapsed" : ""
      }`}
    >
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-layout__workspace">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="main-layout__content">
          <div className="main-layout__container">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
