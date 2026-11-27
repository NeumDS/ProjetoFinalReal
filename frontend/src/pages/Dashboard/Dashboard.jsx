import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import {
  AlertCircleIcon,
  ChartPieIcon,
  CheckCircleIcon,
  GuestsIcon,
  KeyIcon,
  RefreshIcon,
  ReservationsIcon,
  RoomsIcon,
} from "../../components/ui/Icons";
import "./Dashboard.css";

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatCurrency(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  return currencyFormatter.format(Number(value));
}

function createInitialResourceState() {
  return {
    data: [],
    loaded: false,
    error: false,
  };
}

function Dashboard() {
  const [quartosState, setQuartosState] = useState(createInitialResourceState);
  const [hospedesState, setHospedesState] = useState(createInitialResourceState);
  const [reservasState, setReservasState] = useState(createInitialResourceState);
  const [carregando, setCarregando] = useState(true);

  const carregarDados = useCallback(async () => {
    setCarregando(true);

    const [quartosResult, hospedesResult, reservasResult] =
      await Promise.allSettled([
        api.get("/quartos"),
        api.get("/hospedes"),
        api.get("/reservas"),
      ]);

    const toResourceState = (result) => {
      if (result.status === "fulfilled") {
        const payload = Array.isArray(result.value?.data)
          ? result.value.data
          : [];
        return { data: payload, loaded: true, error: false };
      }
      return { data: [], loaded: false, error: true };
    };

    setQuartosState(toResourceState(quartosResult));
    setHospedesState(toResourceState(hospedesResult));
    setReservasState(toResourceState(reservasResult));
    setCarregando(false);
  }, []);

  useEffect(() => {
    let ativo = true;

    Promise.allSettled([
      api.get("/quartos"),
      api.get("/hospedes"),
      api.get("/reservas"),
    ]).then(([quartosResult, hospedesResult, reservasResult]) => {
      if (!ativo) return;

      const toResourceState = (result) => {
        if (result.status === "fulfilled") {
          const payload = Array.isArray(result.value?.data)
            ? result.value.data
            : [];
          return { data: payload, loaded: true, error: false };
        }
        return { data: [], loaded: false, error: true };
      };

      setQuartosState(toResourceState(quartosResult));
      setHospedesState(toResourceState(hospedesResult));
      setReservasState(toResourceState(reservasResult));
      setCarregando(false);
    });

    return () => {
      ativo = false;
    };
  }, []);

  const failedEndpoints = useMemo(() => {
    const failed = [];
    if (quartosState.error) failed.push("Quartos");
    if (hospedesState.error) failed.push("Hóspedes");
    if (reservasState.error) failed.push("Reservas");
    return failed;
  }, [quartosState.error, hospedesState.error, reservasState.error]);

  const metrics = useMemo(() => {
    const quartos = quartosState.data;
    const totalQuartos = quartos.length;
    const quartosDisponiveis = quartos.filter(
      (q) => q.status === "DISPONIVEL"
    ).length;
    const quartosOcupados = quartos.filter(
      (q) => q.status === "OCUPADO"
    ).length;
    const taxaOcupacao =
      totalQuartos > 0
        ? `${((quartosOcupados / totalQuartos) * 100)
            .toFixed(1)
            .replace(/\.0$/, "")}%`
        : "0%";

    return [
      {
        id: "total-quartos",
        label: "Total de quartos",
        value: quartosState.loaded ? totalQuartos : "—",
        hint: "Unidades cadastradas",
        icon: RoomsIcon,
        tone: "blue",
      },
      {
        id: "quartos-disponiveis",
        label: "Quartos disponíveis",
        value: quartosState.loaded ? quartosDisponiveis : "—",
        hint: "Prontos para hospedagem",
        icon: CheckCircleIcon,
        tone: "green",
      },
      {
        id: "quartos-ocupados",
        label: "Quartos ocupados",
        value: quartosState.loaded ? quartosOcupados : "—",
        hint: "Em uso no momento",
        icon: KeyIcon,
        tone: "amber",
      },
      {
        id: "total-hospedes",
        label: "Total de hóspedes",
        value: hospedesState.loaded ? hospedesState.data.length : "—",
        hint: "Hóspedes cadastrados",
        icon: GuestsIcon,
        tone: "indigo",
      },
      {
        id: "total-reservas",
        label: "Total de reservas",
        value: reservasState.loaded ? reservasState.data.length : "—",
        hint: "Reservas ativas",
        icon: ReservationsIcon,
        tone: "slate",
      },
      {
        id: "taxa-ocupacao",
        label: "Taxa de ocupação",
        value: quartosState.loaded ? taxaOcupacao : "—",
        hint: "Ocupação sobre o total",
        icon: ChartPieIcon,
        tone: "teal",
      },
    ];
  }, [quartosState, hospedesState, reservasState]);

  const quartosById = useMemo(() => {
    const map = new Map();
    for (const quarto of quartosState.data) {
      map.set(quarto.id, quarto);
    }
    return map;
  }, [quartosState.data]);

  const hospedesById = useMemo(() => {
    const map = new Map();
    for (const hospede of hospedesState.data) {
      map.set(hospede.id, hospede);
    }
    return map;
  }, [hospedesState.data]);

  const recentReservas = useMemo(() => {
    return [...reservasState.data]
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
      .slice(0, 5);
  }, [reservasState.data]);

  return (
    <section className="page-section dashboard">
      <div className="dashboard__toolbar">
        <p className="dashboard__toolbar-text">
          {carregando
            ? "Carregando indicadores..."
            : "Indicadores atualizados com os dados do sistema."}
        </p>

        <button
          type="button"
          className="dashboard__refresh-btn"
          onClick={carregarDados}
          disabled={carregando}
        >
          <RefreshIcon
            width={16}
            height={16}
            className={carregando ? "dashboard__spin" : ""}
          />
          <span>Atualizar</span>
        </button>
      </div>

      {!carregando && failedEndpoints.length > 0 && (
        <div className="dashboard__alert" role="alert">
          <div className="dashboard__alert-content">
            <AlertCircleIcon width={18} height={18} />
            <span>
              Não foi possível carregar os dados de:{" "}
              <strong>{failedEndpoints.join(", ")}</strong>. Os demais
              indicadores permanecem disponíveis.
            </span>
          </div>
          <button
            type="button"
            className="dashboard__alert-btn"
            onClick={carregarDados}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <div className="dashboard__kpi-grid">
        {metrics.map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.id}
              className="surface-card dashboard__kpi-card"
            >
              <div className="dashboard__kpi-header">
                <span className="dashboard__kpi-label">{item.label}</span>
                <span
                  className={`dashboard__kpi-icon dashboard__kpi-icon--${item.tone}`}
                >
                  <Icon width={19} height={19} />
                </span>
              </div>

              <div className="dashboard__kpi-value">
                {carregando ? (
                  <span className="dashboard__skeleton" aria-hidden="true" />
                ) : (
                  item.value
                )}
              </div>

              <p className="dashboard__kpi-hint">{item.hint}</p>
            </article>
          );
        })}
      </div>

      <article className="surface-card dashboard__summary-card">
        <div className="dashboard__summary-header">
          <div>
            <h2 className="page-card-title">Resumo das reservas ativas</h2>
            <p className="dashboard__summary-subtitle">
              Últimos registros ativos retornados pelo sistema
            </p>
          </div>
          <Link to="/reservas" className="dashboard__summary-link">
            Ver reservas
          </Link>
        </div>

        {carregando ? (
          <p className="dashboard__empty">Carregando reservas...</p>
        ) : reservasState.error ? (
          <p className="dashboard__empty dashboard__empty--error">
            Não foi possível carregar o resumo das reservas.
          </p>
        ) : recentReservas.length === 0 ? (
          <p className="dashboard__empty">Nenhuma reserva ativa no momento.</p>
        ) : (
          <div className="dashboard__table-wrap">
            <table className="dashboard__table">
              <thead>
                <tr>
                  <th>Reserva</th>
                  <th>Hóspede</th>
                  <th>Quarto</th>
                  <th>Diárias</th>
                  <th>Valor da diária</th>
                </tr>
              </thead>
              <tbody>
                {recentReservas.map((reserva) => {
                  const hospede = hospedesById.get(reserva.hospedeId);
                  const quarto = quartosById.get(reserva.quartoId);

                  return (
                    <tr key={reserva.id}>
                      <td className="dashboard__cell-id">#{reserva.id}</td>
                      <td>
                        {hospede?.nome ??
                          (reserva.hospedeId != null
                            ? `Hóspede #${reserva.hospedeId}`
                            : "—")}
                      </td>
                      <td>
                        {quarto?.numero != null
                          ? `Quarto ${quarto.numero}`
                          : reserva.quartoId != null
                            ? `Quarto #${reserva.quartoId}`
                            : "—"}
                      </td>
                      <td>
                        {reserva.diasTotais != null
                          ? `${reserva.diasTotais} ${
                              reserva.diasTotais === 1 ? "dia" : "dias"
                            }`
                          : "—"}
                      </td>
                      <td className="dashboard__cell-currency">
                        {formatCurrency(reserva.valorDiaria)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}

export default Dashboard;
