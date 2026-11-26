import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./components/layout/MainLayout";
import Dashboard from "./pages/Dashboard/Dashboard";
import Quartos from "./pages/Quartos/Quartos";
import Hospedes from "./pages/Hospedes/Hospedes";
import Reservas from "./pages/Reservas/Reservas";
import Servicos from "./pages/Servicos/Servicos";
import TiposQuarto from "./pages/TiposQuarto/TiposQuarto";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/quartos" element={<Quartos />} />
          <Route path="/hospedes" element={<Hospedes />} />
          <Route path="/reservas" element={<Reservas />} />
          <Route path="/servicos" element={<Servicos />} />
          <Route path="/tipos-quarto" element={<TiposQuarto />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
