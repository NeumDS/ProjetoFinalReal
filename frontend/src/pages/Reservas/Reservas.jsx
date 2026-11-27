
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../../services/api";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  TrashIcon,
  PaymentsIcon,
  ServicesIcon,
} from "../../components/ui/Icons";
import "./Reservas.css";

/* ── Constantes ── */

const STATUS_FINANCEIRO = [
  { value: "PENDENTE", label: "Pendente", tone: "amber" },
  { value: "PARCIALMENTE_PAGA", label: "Parcialmente paga", tone: "blue" },
  { value: "PAGA", label: "Paga", tone: "green" },
];

const STATUS_META = Object.fromEntries(
  STATUS_FINANCEIRO.map((s) => [s.value, s])
);

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
});

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

function formatCurrency(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  return currencyFormatter.format(Number(value));
}

function formatDate(value) {
  if (!value) return "—";

  const parts = String(value).split("-");

  if (parts.length === 3) {
    const d = new Date(
      Number(parts[0]),
      Number(parts[1]) - 1,
      Number(parts[2])
    );

    if (!Number.isNaN(d.getTime())) return dateFormatter.format(d);
  }

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return "—";

  return dateFormatter.format(d);
}

function formatDateTime(value) {
  if (!value) return "—";

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) return "—";

  return dateTimeFormatter.format(d);
}

function extractErrorMessage(error, fallback) {
  const data = error?.response?.data;

  if (data && typeof data === "object") {
    if (typeof data.mensagem === "string" && data.mensagem.trim()) {
      return data.mensagem;
    }

    if (typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  }

  if (typeof data === "string" && data.trim()) {
    return data;
  }

  if (typeof error?.message === "string" && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

function toISODate(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

/* ── Componente de data no padrão brasileiro ── */

function DateInputBR({ value, onChange, ...props }) {
  function formatBR(date) {
    return date ? date.split("-").reverse().join("/") : "";
  }

  function converterParaISO(texto) {
    const digits = texto.replace(/\D/g, "");

    if (digits.length !== 8) return null;

    const dia = Number(digits.slice(0, 2));
    const mes = Number(digits.slice(2, 4));
    const ano = Number(digits.slice(4, 8));

    const data = new Date(ano, mes - 1, dia);

    const dataValida =
      data.getFullYear() === ano &&
      data.getMonth() === mes - 1 &&
      data.getDate() === dia;

    if (!dataValida) return null;

    return `${digits.slice(4, 8)}-${digits.slice(2, 4)}-${digits.slice(0, 2)}`;
  }

  const [texto, setTexto] = useState(formatBR(value));

  useEffect(() => {
    setTexto(formatBR(value));
  }, [value]);

  function handleChange(e) {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 8);

    let formatted = digits;

    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }

    setTexto(formatted);

    const iso = converterParaISO(formatted);

    if (iso) {
      e.target.setCustomValidity("");
      onChange(iso);
    } else {
      e.target.setCustomValidity(
        "Informe uma data válida no formato DD/MM/AAAA."
      );
    }
  }

  function handleBlur(e) {
    const iso = converterParaISO(texto);

    if (!iso) {
      setTexto(formatBR(value));
      e.target.setCustomValidity("");
    }
  }

  return (
    <input
      {...props}
      type="text"
      inputMode="numeric"
      placeholder="DD/MM/AAAA"
      maxLength={10}
      pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
      value={texto}
      onChange={handleChange}
      onBlur={handleBlur}
    />
  );
}

/* ── Componente principal ── */

function Reservas() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [reservas, setReservas] = useState([]);
  const [hospedes, setHospedes] = useState([]);
  const [quartos, setQuartos] = useState([]);
  const [tiposQuarto, setTiposQuarto] = useState([]);
  const [servicos, setServicos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [feedback, setFeedback] = useState(null);

  /* Filtros */
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("");
  const [filtroDataInicio, setFiltroDataInicio] = useState("");
  const [filtroDataFim, setFiltroDataFim] = useState("");

  /* Modal de form (criar / editar) */
  const [modalFormAberto, setModalFormAberto] = useState(false);
  const [reservaEditando, setReservaEditando] = useState(null);
  const [form, setForm] = useState({
    hospedeId: "",
    quartoId: "",
    dataCheckIn: "",
    dataCheckOut: "",
  });
  const [formErro, setFormErro] = useState("");
  const [salvandoForm, setSalvandoForm] = useState(false);

  /* Modal de detalhes */
  const [reservaDetalhe, setReservaDetalhe] = useState(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);

  /* Modal de exclusão */
  const [reservaExcluindo, setReservaExcluindo] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [exclusaoErro, setExclusaoErro] = useState("");

  /* ── Carregamento de dados ── */

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErroCarregamento("");

    const [reservasRes, hospedesRes, quartosRes, tiposRes, servicosRes] =
      await Promise.allSettled([
        api.get("/reservas"),
        api.get("/hospedes"),
        api.get("/quartos"),
        api.get("/tipos-quarto"),
        api.get("/servicos"),
      ]);

    if (reservasRes.status === "fulfilled") {
      setReservas(
        Array.isArray(reservasRes.value?.data) ? reservasRes.value.data : []
      );
    } else {
      setReservas([]);
      setErroCarregamento(
        extractErrorMessage(
          reservasRes.reason,
          "Não foi possível carregar as reservas."
        )
      );
    }

    if (hospedesRes.status === "fulfilled") {
      setHospedes(
        Array.isArray(hospedesRes.value?.data) ? hospedesRes.value.data : []
      );
    }

    if (quartosRes.status === "fulfilled") {
      setQuartos(
        Array.isArray(quartosRes.value?.data) ? quartosRes.value.data : []
      );
    }

    if (tiposRes.status === "fulfilled") {
      setTiposQuarto(
        Array.isArray(tiposRes.value?.data) ? tiposRes.value.data : []
      );
    }

    if (servicosRes.status === "fulfilled") {
      setServicos(
        Array.isArray(servicosRes.value?.data) ? servicosRes.value.data : []
      );
    }

    setCarregando(false);
  }, []);

  useEffect(() => {
    let ativo = true;

    Promise.allSettled([
      api.get("/reservas"),
      api.get("/hospedes"),
      api.get("/quartos"),
      api.get("/tipos-quarto"),
      api.get("/servicos"),
    ]).then(([reservasRes, hospedesRes, quartosRes, tiposRes, servicosRes]) => {
      if (!ativo) return;

      if (reservasRes.status === "fulfilled") {
        const lista = Array.isArray(reservasRes.value?.data)
          ? reservasRes.value.data
          : [];

        setReservas(lista);
        setErroCarregamento("");

        const idParam = searchParams.get("reservaId");
        const idNum = Number(idParam);

        if (idParam && Number.isFinite(idNum) && idNum > 0) {
          const encontrada = lista.find((r) => r.id === idNum);

          if (encontrada) {
            setReservaDetalhe(encontrada);
            setCarregandoDetalhe(true);

            api
              .get(`/reservas/${encontrada.id}`)
              .then((response) => {
                if (ativo) setReservaDetalhe(response.data);
              })
              .catch(() => {})
              .finally(() => {
                if (ativo) setCarregandoDetalhe(false);
              });
          }
        }
      } else {
        setReservas([]);
        setErroCarregamento(
          extractErrorMessage(
            reservasRes.reason,
            "Não foi possível carregar as reservas."
          )
        );
      }

      if (hospedesRes.status === "fulfilled") {
        setHospedes(
          Array.isArray(hospedesRes.value?.data) ? hospedesRes.value.data : []
        );
      }

      if (quartosRes.status === "fulfilled") {
        setQuartos(
          Array.isArray(quartosRes.value?.data) ? quartosRes.value.data : []
        );
      }

      if (tiposRes.status === "fulfilled") {
        setTiposQuarto(
          Array.isArray(tiposRes.value?.data) ? tiposRes.value.data : []
        );
      }

      if (servicosRes.status === "fulfilled") {
        setServicos(
          Array.isArray(servicosRes.value?.data) ? servicosRes.value.data : []
        );
      }

      setCarregando(false);
    });

    return () => {
      ativo = false;
    };
  }, [searchParams]);

  /* ── Maps de lookup ── */

  const hospedesById = useMemo(() => {
    const map = new Map();
    for (const h of hospedes) map.set(h.id, h);
    return map;
  }, [hospedes]);

  const quartosById = useMemo(() => {
    const map = new Map();
    for (const q of quartos) map.set(q.id, q);
    return map;
  }, [quartos]);

  const tiposQuartoById = useMemo(() => {
    const map = new Map();
    for (const t of tiposQuarto) map.set(t.id, t);
    return map;
  }, [tiposQuarto]);

  const servicosById = useMemo(() => {
    const map = new Map();
    for (const s of servicos) map.set(s.id, s);
    return map;
  }, [servicos]);

  /* ── Filtragem ── */

  const reservasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    return [...reservas]
      .filter((r) => {
        if (filtroStatus && r.statusFinanceiro !== filtroStatus) return false;

        if (filtroDataInicio) {
          const checkIn = toISODate(r.dataCheckIn);
          if (checkIn < filtroDataInicio) return false;
        }

        if (filtroDataFim) {
          const checkOut = toISODate(r.dataCheckOut);
          if (checkOut > filtroDataFim) return false;
        }

        if (termo) {
          const hospede = hospedesById.get(r.hospedeId);
          const quarto = quartosById.get(r.quartoId);
          const nomeHospede = (hospede?.nome ?? "").toLowerCase();
          const numQuarto = String(quarto?.numero ?? "");
          const idStr = String(r.id);

          if (
            !nomeHospede.includes(termo) &&
            !numQuarto.includes(termo) &&
            !idStr.includes(termo)
          ) {
            return false;
          }
        }

        return true;
      })
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  }, [
    reservas,
    busca,
    filtroStatus,
    filtroDataInicio,
    filtroDataFim,
    hospedesById,
    quartosById,
  ]);

  /* ── KPIs ── */

  const resumo = useMemo(() => {
    const total = reservasFiltradas.length;

    const valorTotalGeral = reservasFiltradas.reduce(
      (acc, r) => acc + Number(r.valorTotal || 0),
      0
    );

    const valorPagoGeral = reservasFiltradas.reduce(
      (acc, r) => acc + Number(r.valorPago || 0),
      0
    );

    const saldoRestanteGeral = reservasFiltradas.reduce(
      (acc, r) => acc + Number(r.saldoRestante || 0),
      0
    );

    return { total, valorTotalGeral, valorPagoGeral, saldoRestanteGeral };
  }, [reservasFiltradas]);

  /* ── Modal Form: criar / editar ── */

  const abrirModalNovo = () => {
    setReservaEditando(null);

    setForm({
      hospedeId: "",
      quartoId: "",
      dataCheckIn: "",
      dataCheckOut: "",
    });

    setFormErro("");
    setModalFormAberto(true);
  };

  const abrirModalEditar = async (reserva) => {
    setFormErro("");
    setReservaEditando(reserva);

    setForm({
      hospedeId: reserva.hospedeId != null ? String(reserva.hospedeId) : "",
      quartoId: reserva.quartoId != null ? String(reserva.quartoId) : "",
      dataCheckIn: toISODate(reserva.dataCheckIn),
      dataCheckOut: toISODate(reserva.dataCheckOut),
    });

    setModalFormAberto(true);

    try {
      const response = await api.get(`/reservas/${reserva.id}`);
      const atual = response.data;

      setReservaEditando(atual);

      setForm({
        hospedeId: atual.hospedeId != null ? String(atual.hospedeId) : "",
        quartoId: atual.quartoId != null ? String(atual.quartoId) : "",
        dataCheckIn: toISODate(atual.dataCheckIn),
        dataCheckOut: toISODate(atual.dataCheckOut),
      });
    } catch {
      /* mantém dados da listagem */
    }
  };

  const fecharModalForm = () => {
    if (salvandoForm) return;

    setModalFormAberto(false);
    setReservaEditando(null);
    setFormErro("");
  };

  const handleSalvarReserva = async (e) => {
    e.preventDefault();
    setFormErro("");

    const hospedeIdNum = Number(form.hospedeId);
    const quartoIdNum = Number(form.quartoId);

    if (!form.hospedeId || Number.isNaN(hospedeIdNum) || hospedeIdNum <= 0) {
      setFormErro("Selecione um hóspede válido.");
      return;
    }

    if (!form.quartoId || Number.isNaN(quartoIdNum) || quartoIdNum <= 0) {
      setFormErro("Selecione um quarto válido.");
      return;
    }

    if (!form.dataCheckIn) {
      setFormErro("Informe a data de check-in.");
      return;
    }

    if (!form.dataCheckOut) {
      setFormErro("Informe a data de check-out.");
      return;
    }

    const payload = {
      hospedeId: hospedeIdNum,
      quartoId: quartoIdNum,
      dataCheckIn: form.dataCheckIn,
      dataCheckOut: form.dataCheckOut,
    };

    setSalvandoForm(true);

    try {
      if (reservaEditando) {
        await api.put(`/reservas/${reservaEditando.id}`, payload);

        setFeedback({
          type: "success",
          message: `Reserva #${reservaEditando.id} atualizada com sucesso.`,
        });
      } else {
        const response = await api.post("/reservas", payload);
        const criada = response.data;

        setFeedback({
          type: "success",
          message: `Reserva #${criada?.id ?? ""} cadastrada com sucesso.`,
        });
      }

      setModalFormAberto(false);
      setReservaEditando(null);

      await carregarDados();
    } catch (error) {
      setFormErro(
        extractErrorMessage(
          error,
          "Não foi possível salvar a reserva. Verifique os dados informados."
        )
      );
    } finally {
      setSalvandoForm(false);
    }
  };

  /* ── Modal de detalhes ── */

  const abrirDetalhe = async (reserva) => {
    setReservaDetalhe(reserva);
    setCarregandoDetalhe(true);

    try {
      const response = await api.get(`/reservas/${reserva.id}`);
      setReservaDetalhe(response.data);
    } catch {
      /* mantém dados da listagem */
    } finally {
      setCarregandoDetalhe(false);
    }
  };

  const fecharDetalhe = () => {
    setReservaDetalhe(null);
    setCarregandoDetalhe(false);
  };

  /* ── Modal de exclusão ── */

  const abrirModalExclusao = (reserva) => {
    setExclusaoErro("");
    setReservaExcluindo(reserva);
  };

  const fecharModalExclusao = () => {
    if (excluindo) return;

    setReservaExcluindo(null);
    setExclusaoErro("");
  };

  const handleConfirmarExclusao = async () => {
    if (!reservaExcluindo) return;

    setExcluindo(true);
    setExclusaoErro("");

    const idExcluido = reservaExcluindo.id;

    try {
      await api.delete(`/reservas/${idExcluido}`);

      setReservaExcluindo(null);

      setFeedback({
        type: "success",
        message: `Reserva #${idExcluido} excluída com sucesso.`,
      });

      await carregarDados();
    } catch (error) {
      setExclusaoErro(
        extractErrorMessage(error, "Não foi possível excluir a reserva.")
      );
    } finally {
      setExcluindo(false);
    }
  };

  /* ── Helpers de lookup para renderização ── */

  function getNomeHospede(hospedeId) {
    const h = hospedesById.get(hospedeId);
    return h?.nome ?? `Hóspede #${hospedeId ?? "—"}`;
  }

  function getNumeroQuarto(quartoId) {
    const q = quartosById.get(quartoId);

    return q?.numero != null ? String(q.numero) : `#${quartoId ?? "—"}`;
  }

  function getTipoQuartoDoQuarto(quartoId) {
    const q = quartosById.get(quartoId);

    if (!q) return null;

    return tiposQuartoById.get(q.tipoQuartoID) ?? null;
  }

  /* ── Render ── */

  return (
    <section className="page-section reservas">
      {/* ── Toolbar ── */}
      <div className="reservas__toolbar">
        <div className="reservas__toolbar-actions">
          <button
            type="button"
            className="reservas__btn reservas__btn--primary"
            onClick={abrirModalNovo}
          >
            <PlusIcon width={16} height={16} />
            <span>Nova reserva</span>
          </button>
        </div>

        <button
          type="button"
          className="reservas__btn reservas__btn--ghost"
          onClick={() => carregarDados()}
          disabled={carregando}
        >
          <RefreshIcon
            width={16}
            height={16}
            className={carregando ? "reservas__spin" : ""}
          />
          <span>Atualizar</span>
        </button>
      </div>

      {/* ── Feedback ── */}
      {feedback && (
        <div
          className={`reservas__alert ${
            feedback.type === "success"
              ? "reservas__alert--success"
              : "reservas__alert--error"
          }`}
          role="status"
        >
          <div className="reservas__alert-content">
            {feedback.type === "success" ? (
              <CheckCircleIcon width={18} height={18} />
            ) : (
              <AlertCircleIcon width={18} height={18} />
            )}
            <span>{feedback.message}</span>
          </div>

          <div className="reservas__alert-actions">
            <button
              type="button"
              className="reservas__alert-close"
              onClick={() => setFeedback(null)}
              aria-label="Fechar aviso"
            >
              <CloseIcon width={16} height={16} />
            </button>
          </div>
        </div>
      )}

      {/* ── Erro de carregamento ── */}
      {erroCarregamento && (
        <div className="reservas__alert reservas__alert--error" role="alert">
          <div className="reservas__alert-content">
            <AlertCircleIcon width={18} height={18} />
            <span>{erroCarregamento}</span>
          </div>

          <button
            type="button"
            className="reservas__alert-btn"
            onClick={() => carregarDados()}
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* ── KPIs ── */}
      <div className="reservas__kpi-grid">
        <article className="surface-card surface-card--compact reservas__kpi-card">
          <span className="reservas__kpi-label">Reservas listadas</span>
          <strong className="reservas__kpi-value">
            {carregando ? "—" : resumo.total}
          </strong>
          <span className="reservas__kpi-hint">
            Registros ativos conforme filtros
          </span>
        </article>

        <article className="surface-card surface-card--compact reservas__kpi-card">
          <span className="reservas__kpi-label">Valor total</span>
          <strong className="reservas__kpi-value reservas__kpi-value--blue">
            {carregando ? "—" : formatCurrency(resumo.valorTotalGeral)}
          </strong>
          <span className="reservas__kpi-hint">
            Soma das reservas filtradas
          </span>
        </article>

        <article className="surface-card surface-card--compact reservas__kpi-card">
          <span className="reservas__kpi-label">Total pago</span>
          <strong className="reservas__kpi-value reservas__kpi-value--green">
            {carregando ? "—" : formatCurrency(resumo.valorPagoGeral)}
          </strong>
          <span className="reservas__kpi-hint">Pagamentos aprovados</span>
        </article>

        <article className="surface-card surface-card--compact reservas__kpi-card">
          <span className="reservas__kpi-label">Saldo restante</span>
          <strong className="reservas__kpi-value reservas__kpi-value--amber">
            {carregando ? "—" : formatCurrency(resumo.saldoRestanteGeral)}
          </strong>
          <span className="reservas__kpi-hint">Valores a receber</span>
        </article>
      </div>

      {/* ── Tabela principal ── */}
      <article className="surface-card">
        <div className="reservas__card-header">
          <div>
            <h2 className="page-card-title">Listagem de reservas</h2>
            <p className="reservas__card-subtitle">
              Consulte, cadastre, edite ou exclua reservas da pousada
            </p>
          </div>

          <div className="reservas__filters">
            <input
              type="search"
              className="reservas__search-input"
              placeholder="Buscar hóspede, quarto ou ID..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar reserva"
            />

            <select
              className="reservas__select"
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              aria-label="Filtrar por situação financeira"
            >
              <option value="">Todas as situações</option>
              {STATUS_FINANCEIRO.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>

            <DateInputBR
              className="reservas__select"
              value={filtroDataInicio}
              onChange={setFiltroDataInicio}
              aria-label="Data de início do período"
              title="Check-in a partir de"
            />

            <DateInputBR
              className="reservas__select"
              value={filtroDataFim}
              onChange={setFiltroDataFim}
              aria-label="Data de fim do período"
              title="Check-out até"
            />

            {(filtroStatus || filtroDataInicio || filtroDataFim || busca) && (
              <button
                type="button"
                className="reservas__btn reservas__btn--ghost"
                onClick={() => {
                  setBusca("");
                  setFiltroStatus("");
                  setFiltroDataInicio("");
                  setFiltroDataFim("");
                }}
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {carregando ? (
          <p className="reservas__empty">Carregando reservas...</p>
        ) : reservasFiltradas.length === 0 ? (
          <p className="reservas__empty">
            Nenhuma reserva encontrada para os filtros selecionados.
          </p>
        ) : (
          <div className="reservas__table-wrap">
            <table className="reservas__table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Hóspede</th>
                  <th>Quarto</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Diárias</th>
                  <th>Valor total</th>
                  <th>Valor pago</th>
                  <th>Saldo restante</th>
                  <th>Situação</th>
                  <th className="reservas__col-actions">Ações</th>
                </tr>
              </thead>

              <tbody>
                {reservasFiltradas.map((reserva) => {
                  const statusMeta = STATUS_META[reserva.statusFinanceiro] ?? {
                    label: reserva.statusFinanceiro || "—",
                    tone: "slate",
                  };

                  return (
                    <tr
                      key={reserva.id}
                      className="reservas__row--clickable"
                      onClick={() => abrirDetalhe(reserva)}
                    >
                      <td className="reservas__cell-id">#{reserva.id}</td>
                      <td>{getNomeHospede(reserva.hospedeId)}</td>
                      <td>{getNumeroQuarto(reserva.quartoId)}</td>
                      <td>{formatDate(reserva.dataCheckIn)}</td>
                      <td>{formatDate(reserva.dataCheckOut)}</td>
                      <td>{reserva.diasTotais ?? "—"}</td>

                      <td className="reservas__cell-currency">
                        {formatCurrency(reserva.valorTotal)}
                      </td>

                      <td className="reservas__cell-currency">
                        {formatCurrency(reserva.valorPago)}
                      </td>

                      <td className="reservas__cell-currency">
                        {formatCurrency(reserva.saldoRestante)}
                      </td>

                      <td>
                        <span
                          className={`reservas__status-badge reservas__status-badge--${statusMeta.tone}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>

                      <td className="reservas__col-actions">
                        <div
                          className="reservas__row-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="reservas__icon-btn"
                            onClick={() => abrirModalEditar(reserva)}
                            title="Editar reserva"
                            aria-label={`Editar reserva #${reserva.id}`}
                          >
                            <EditIcon width={16} height={16} />
                          </button>

                          <button
                            type="button"
                            className="reservas__icon-btn reservas__icon-btn--danger"
                            onClick={() => abrirModalExclusao(reserva)}
                            title="Excluir reserva"
                            aria-label={`Excluir reserva #${reserva.id}`}
                          >
                            <TrashIcon width={16} height={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {/* ══════════════════════════════════════════
          Modal — Criar / Editar reserva
         ══════════════════════════════════════════ */}
      {modalFormAberto && (
        <div
          className="reservas__modal-backdrop"
          onClick={fecharModalForm}
          role="presentation"
        >
          <div
            className="reservas__modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-reserva-titulo"
          >
            <div className="reservas__modal-header">
              <div>
                <h3
                  id="modal-reserva-titulo"
                  className="reservas__modal-title"
                >
                  {reservaEditando
                    ? `Editar reserva #${reservaEditando.id}`
                    : "Nova reserva"}
                </h3>

                <p className="reservas__modal-subtitle">
                  {reservaEditando
                    ? "Atualize os dados da reserva. As regras de negócio são validadas pelo backend."
                    : "Preencha os dados abaixo. O backend calculará diárias e valores automaticamente."}
                </p>
              </div>

              <button
                type="button"
                className="reservas__modal-close"
                onClick={fecharModalForm}
                aria-label="Fechar modal"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <form onSubmit={handleSalvarReserva} className="reservas__form">
              {formErro && (
                <div
                  className="reservas__alert reservas__alert--error"
                  role="alert"
                >
                  <div className="reservas__alert-content">
                    <AlertCircleIcon width={18} height={18} />
                    <span>{formErro}</span>
                  </div>
                </div>
              )}

              <div className="reservas__field">
                <label htmlFor="reserva-hospede">Hóspede</label>

                {hospedes.length > 0 ? (
                  <select
                    id="reserva-hospede"
                    value={form.hospedeId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        hospedeId: e.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Selecione um hóspede</option>

                    {hospedes.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.nome} — CPF: {h.cpf}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="reserva-hospede"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="ID do hóspede"
                    value={form.hospedeId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        hospedeId: e.target.value,
                      }))
                    }
                    required
                  />
                )}
              </div>

              <div className="reservas__field">
                <label htmlFor="reserva-quarto">Quarto</label>

                {quartos.length > 0 ? (
                  <select
                    id="reserva-quarto"
                    value={form.quartoId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        quartoId: e.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Selecione um quarto</option>

                    {quartos.map((q) => {
                      const tipo = tiposQuartoById.get(q.tipoQuartoID);

                      return (
                        <option key={q.id} value={q.id}>
                          Quarto {q.numero}
                          {tipo ? ` — ${tipo.nome}` : ""}
                          {` (${q.status ?? "—"})`}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <input
                    id="reserva-quarto"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="ID do quarto"
                    value={form.quartoId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        quartoId: e.target.value,
                      }))
                    }
                    required
                  />
                )}
              </div>

              <div className="reservas__field-row">
                <div className="reservas__field">
                  <label htmlFor="reserva-checkin">Check-in</label>

                  <DateInputBR
                    id="reserva-checkin"
                    value={form.dataCheckIn}
                    onChange={(valor) =>
                      setForm((prev) => ({
                        ...prev,
                        dataCheckIn: valor,
                      }))
                    }
                    required
                  />
                </div>

                <div className="reservas__field">
                  <label htmlFor="reserva-checkout">Check-out</label>

                  <DateInputBR
                    id="reserva-checkout"
                    value={form.dataCheckOut}
                    onChange={(valor) =>
                      setForm((prev) => ({
                        ...prev,
                        dataCheckOut: valor,
                      }))
                    }
                    required
                  />
                </div>
              </div>

              <div className="reservas__modal-footer">
                <button
                  type="button"
                  className="reservas__btn reservas__btn--ghost"
                  onClick={fecharModalForm}
                  disabled={salvandoForm}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="reservas__btn reservas__btn--primary"
                  disabled={salvandoForm}
                >
                  {salvandoForm
                    ? "Salvando..."
                    : reservaEditando
                      ? "Salvar alterações"
                      : "Cadastrar reserva"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          Modal — Visualização detalhada
         ══════════════════════════════════════════ */}
      {reservaDetalhe && (
        <div
          className="reservas__modal-backdrop"
          onClick={fecharDetalhe}
          role="presentation"
        >
          <div
            className="reservas__modal reservas__modal--lg"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-detalhe-titulo"
          >
            <div className="reservas__modal-header">
              <div>
                <h3
                  id="modal-detalhe-titulo"
                  className="reservas__modal-title"
                >
                  Reserva #{reservaDetalhe.id}
                </h3>

                <p className="reservas__modal-subtitle">
                  Detalhes completos da reserva
                  {carregandoDetalhe && " — atualizando..."}
                </p>
              </div>

              <button
                type="button"
                className="reservas__modal-close"
                onClick={fecharDetalhe}
                aria-label="Fechar detalhes"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            {/* Dados do hóspede */}
            <p className="reservas__detail-section-title">Hóspede</p>

            <div className="reservas__detail-grid reservas__detail-grid--3col">
              <div>
                <span>Nome</span>
                <strong>{getNomeHospede(reservaDetalhe.hospedeId)}</strong>
              </div>

              <div>
                <span>CPF</span>
                <strong>
                  {hospedesById.get(reservaDetalhe.hospedeId)?.cpf ?? "—"}
                </strong>
              </div>

              <div>
                <span>Idade</span>
                <strong>
                  {hospedesById.get(reservaDetalhe.hospedeId)?.idade ?? "—"}
                </strong>
              </div>
            </div>

            {/* Dados do quarto */}
            <p className="reservas__detail-section-title">Quarto</p>

            <div className="reservas__detail-grid reservas__detail-grid--3col">
              <div>
                <span>Número</span>
                <strong>{getNumeroQuarto(reservaDetalhe.quartoId)}</strong>
              </div>

              <div>
                <span>Tipo</span>
                <strong>
                  {getTipoQuartoDoQuarto(reservaDetalhe.quartoId)?.nome ?? "—"}
                </strong>
              </div>

              <div>
                <span>Status do quarto</span>
                <strong>
                  {quartosById.get(reservaDetalhe.quartoId)?.status ?? "—"}
                </strong>
              </div>
            </div>

            {/* Período e valores */}
            <p className="reservas__detail-section-title">
              Hospedagem e financeiro
            </p>

            <div className="reservas__detail-grid reservas__detail-grid--3col">
              <div>
                <span>Check-in</span>
                <strong>{formatDate(reservaDetalhe.dataCheckIn)}</strong>
              </div>

              <div>
                <span>Check-out</span>
                <strong>{formatDate(reservaDetalhe.dataCheckOut)}</strong>
              </div>

              <div>
                <span>Diárias</span>
                <strong>{reservaDetalhe.diasTotais ?? "—"}</strong>
              </div>

              <div>
                <span>Valor da diária</span>
                <strong>{formatCurrency(reservaDetalhe.valorDiaria)}</strong>
              </div>

              <div>
                <span>Valor total da hospedagem</span>
                <strong>{formatCurrency(reservaDetalhe.valorTotal)}</strong>
              </div>

              <div>
                <span>Situação financeira</span>
                <strong>
                  {STATUS_META[reservaDetalhe.statusFinanceiro]?.label ??
                    reservaDetalhe.statusFinanceiro ??
                    "—"}
                </strong>
              </div>

              <div>
                <span>Valor total pago</span>
                <strong className="reservas__detail-highlight">
                  {formatCurrency(reservaDetalhe.valorPago)}
                </strong>
              </div>

              <div>
                <span>Saldo restante</span>
                <strong>{formatCurrency(reservaDetalhe.saldoRestante)}</strong>
              </div>
            </div>

            {/* Serviços adicionais */}
            <p className="reservas__detail-section-title">
              Serviços adicionais
            </p>

            {reservaDetalhe.servicos && reservaDetalhe.servicos.length > 0 ? (
              <div className="reservas__table-wrap">
                <table className="reservas__detail-mini-table">
                  <thead>
                    <tr>
                      <th>Serviço</th>
                      <th>Qtd</th>
                      <th>Valor unit.</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>

                  <tbody>
                    {reservaDetalhe.servicos.map((sv) => (
                      <tr key={sv.id}>
                        <td>
                          {servicosById.get(sv.servicoId)?.nome ??
                            `Serviço #${sv.servicoId}`}
                        </td>
                        <td>{sv.quantidade ?? "—"}</td>
                        <td>{formatCurrency(sv.valorUnitario)}</td>
                        <td>{formatCurrency(sv.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="reservas__empty" style={{ padding: "4px 0" }}>
                Nenhum serviço adicional vinculado.
              </p>
            )}

            {/* Pagamentos */}
            <p className="reservas__detail-section-title">
              Pagamentos realizados
            </p>

            {reservaDetalhe.pagamentos &&
            reservaDetalhe.pagamentos.length > 0 ? (
              <div className="reservas__table-wrap">
                <table className="reservas__detail-mini-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Valor</th>
                      <th>Data</th>
                      <th>Forma</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {reservaDetalhe.pagamentos.map((pg) => (
                      <tr key={pg.id}>
                        <td>#{pg.id}</td>
                        <td>{formatCurrency(pg.valor)}</td>
                        <td>{formatDateTime(pg.dataPagamento)}</td>
                        <td>{pg.formaPagamento ?? "—"}</td>
                        <td>{pg.statusPagamento ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="reservas__empty" style={{ padding: "4px 0" }}>
                Nenhum pagamento registrado.
              </p>
            )}

            {/* Atalhos */}
            <div className="reservas__detail-link-row">
              <a
                className="reservas__detail-link"
                href={`/pagamentos?reservaId=${reservaDetalhe.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  const id = reservaDetalhe.id;
                  fecharDetalhe();
                  navigate(`/pagamentos?reservaId=${id}`);
                }}
              >
                <PaymentsIcon width={14} height={14} />
                <span>Ir para Pagamentos</span>
              </a>

              <a
                className="reservas__detail-link"
                href={`/reserva-servicos?reservaId=${reservaDetalhe.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  const id = reservaDetalhe.id;
                  fecharDetalhe();
                  navigate(`/reserva-servicos?reservaId=${id}`);
                }}
              >
                <ServicesIcon width={14} height={14} />
                <span>Ir para Serviços da Reserva</span>
              </a>
            </div>

            <div className="reservas__modal-footer">
              <button
                type="button"
                className="reservas__btn reservas__btn--ghost"
                onClick={fecharDetalhe}
              >
                Fechar
              </button>

              <button
                type="button"
                className="reservas__btn reservas__btn--primary"
                onClick={() => {
                  fecharDetalhe();
                  abrirModalEditar(reservaDetalhe);
                }}
              >
                Editar reserva
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════
          Modal — Excluir reserva
         ══════════════════════════════════════════ */}
      {reservaExcluindo && (
        <div
          className="reservas__modal-backdrop"
          onClick={fecharModalExclusao}
          role="presentation"
        >
          <div
            className="reservas__modal reservas__modal--sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-excluir-reserva-titulo"
          >
            <div className="reservas__modal-header">
              <div>
                <h3
                  id="modal-excluir-reserva-titulo"
                  className="reservas__modal-title"
                >
                  Excluir reserva #{reservaExcluindo.id}
                </h3>

                <p className="reservas__modal-subtitle">
                  Esta ação desativa a reserva no sistema.
                </p>
              </div>

              <button
                type="button"
                className="reservas__modal-close"
                onClick={fecharModalExclusao}
                aria-label="Fechar modal"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <div className="reservas__form">
              {exclusaoErro && (
                <div
                  className="reservas__alert reservas__alert--error"
                  role="alert"
                >
                  <div className="reservas__alert-content">
                    <AlertCircleIcon width={18} height={18} />
                    <span>{exclusaoErro}</span>
                  </div>
                </div>
              )}

              <p className="reservas__confirm-text">
                Confirma a exclusão da reserva{" "}
                <strong>#{reservaExcluindo.id}</strong> do hóspede{" "}
                <strong>{getNomeHospede(reservaExcluindo.hospedeId)}</strong>,
                quarto{" "}
                <strong>{getNumeroQuarto(reservaExcluindo.quartoId)}</strong>?
              </p>

              <div className="reservas__modal-footer">
                <button
                  type="button"
                  className="reservas__btn reservas__btn--ghost"
                  onClick={fecharModalExclusao}
                  disabled={excluindo}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className="reservas__btn reservas__btn--danger"
                  onClick={handleConfirmarExclusao}
                  disabled={excluindo}
                >
                  {excluindo ? "Excluindo..." : "Excluir reserva"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Reservas;
