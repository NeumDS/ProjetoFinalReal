import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CloseIcon,
  EditIcon,
  PaymentsIcon,
  PlusIcon,
  RefreshIcon,
  TrashIcon,
} from "../../components/ui/Icons";
import "./Pagamentos.css";

const FORMAS_PAGAMENTO = [
  { value: "PIX", label: "PIX" },
  { value: "DINHEIRO", label: "Dinheiro" },
  { value: "DEBITO", label: "Débito" },
  { value: "CREDITO", label: "Crédito" },
];

const STATUS_PAGAMENTO = [
  { value: "APROVADO", label: "Aprovado", tone: "green" },
  { value: "PENDENTE", label: "Pendente", tone: "amber" },
  { value: "RECUSADO", label: "Recusado", tone: "red" },
  { value: "ESTORNADO", label: "Estornado", tone: "slate" },
];

const FORMA_LABELS = Object.fromEntries(
  FORMAS_PAGAMENTO.map((item) => [item.value, item.label])
);

const STATUS_META = Object.fromEntries(
  STATUS_PAGAMENTO.map((item) => [item.value, item])
);

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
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

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateTimeFormatter.format(date);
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

function Pagamentos() {
  const [pagamentos, setPagamentos] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [filtroReservaId, setFiltroReservaId] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("");
  const [filtroForma, setFiltroForma] = useState("");

  const [modalFormAberto, setModalFormAberto] = useState(false);
  const [pagamentoEditando, setPagamentoEditando] = useState(null);
  const [form, setForm] = useState({
    reservaId: "",
    valor: "",
    formaPagamento: "PIX",
    statusPagamento: "APROVADO",
  });
  const [formErro, setFormErro] = useState("");
  const [salvandoForm, setSalvandoForm] = useState(false);

  const [modalIntegralAberto, setModalIntegralAberto] = useState(false);
  const [integralForm, setIntegralForm] = useState({
    reservaId: "",
    formaPagamento: "PIX",
  });
  const [integralErro, setIntegralErro] = useState("");
  const [salvandoIntegral, setSalvandoIntegral] = useState(false);

  const [pagamentoExcluindo, setPagamentoExcluindo] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [exclusaoErro, setExclusaoErro] = useState("");

  const carregarDados = useCallback(
    async (reservaFiltro = filtroReservaId) => {
      setCarregando(true);
      setErroCarregamento("");

      const pagamentosUrl = reservaFiltro
        ? `/pagamentos/reserva/${reservaFiltro}`
        : "/pagamentos";

      const [pagamentosResult, reservasResult] = await Promise.allSettled([
        api.get(pagamentosUrl),
        api.get("/reservas"),
      ]);

      if (pagamentosResult.status === "fulfilled") {
        setPagamentos(
          Array.isArray(pagamentosResult.value?.data)
            ? pagamentosResult.value.data
            : []
        );
      } else {
        setPagamentos([]);
        setErroCarregamento(
          extractErrorMessage(
            pagamentosResult.reason,
            "Não foi possível carregar os pagamentos."
          )
        );
      }

      if (reservasResult.status === "fulfilled") {
        setReservas(
          Array.isArray(reservasResult.value?.data)
            ? reservasResult.value.data
            : []
        );
      }

      setCarregando(false);
    },
    [filtroReservaId]
  );

  useEffect(() => {
    let ativo = true;
    const pagamentosUrl = filtroReservaId
      ? `/pagamentos/reserva/${filtroReservaId}`
      : "/pagamentos";

    Promise.allSettled([api.get(pagamentosUrl), api.get("/reservas")]).then(
      ([pagamentosResult, reservasResult]) => {
        if (!ativo) return;

        if (pagamentosResult.status === "fulfilled") {
          setPagamentos(
            Array.isArray(pagamentosResult.value?.data)
              ? pagamentosResult.value.data
              : []
          );
          setErroCarregamento("");
        } else {
          setPagamentos([]);
          setErroCarregamento(
            extractErrorMessage(
              pagamentosResult.reason,
              "Não foi possível carregar os pagamentos."
            )
          );
        }

        if (reservasResult.status === "fulfilled") {
          setReservas(
            Array.isArray(reservasResult.value?.data)
              ? reservasResult.value.data
              : []
          );
        }

        setCarregando(false);
      }
    );

    return () => {
      ativo = false;
    };
  }, [filtroReservaId]);

  const reservasById = useMemo(() => {
    const map = new Map();
    for (const reserva of reservas) {
      map.set(reserva.id, reserva);
    }
    return map;
  }, [reservas]);

  const pagamentosFiltrados = useMemo(() => {
    return [...pagamentos]
      .filter((item) => {
        if (filtroStatus && item.statusPagamento !== filtroStatus) {
          return false;
        }
        if (filtroForma && item.formaPagamento !== filtroForma) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  }, [pagamentos, filtroStatus, filtroForma]);

  const resumo = useMemo(() => {
    const totalRegistros = pagamentosFiltrados.length;
    const totalAprovado = pagamentosFiltrados
      .filter((p) => p.statusPagamento === "APROVADO")
      .reduce((acc, p) => acc + Number(p.valor || 0), 0);
    const totalPendente = pagamentosFiltrados
      .filter((p) => p.statusPagamento === "PENDENTE")
      .reduce((acc, p) => acc + Number(p.valor || 0), 0);

    return { totalRegistros, totalAprovado, totalPendente };
  }, [pagamentosFiltrados]);

  const reservaSelecionadaForm = useMemo(() => {
    const id = Number(form.reservaId);
    return Number.isFinite(id) ? reservasById.get(id) : undefined;
  }, [form.reservaId, reservasById]);

  const reservaSelecionadaIntegral = useMemo(() => {
    const id = Number(integralForm.reservaId);
    return Number.isFinite(id) ? reservasById.get(id) : undefined;
  }, [integralForm.reservaId, reservasById]);

  const handleChangeFiltroReserva = (e) => {
    setCarregando(true);
    setFiltroReservaId(e.target.value);
  };

  const abrirModalNovo = () => {
    setPagamentoEditando(null);
    setForm({
      reservaId: filtroReservaId || "",
      valor: "",
      formaPagamento: "PIX",
      statusPagamento: "APROVADO",
    });
    setFormErro("");
    setModalFormAberto(true);
  };

  const abrirModalEditar = async (pagamento) => {
    setFormErro("");
    setPagamentoEditando(pagamento);
    setForm({
      reservaId: pagamento.reservaId != null ? String(pagamento.reservaId) : "",
      valor: pagamento.valor != null ? String(pagamento.valor) : "",
      formaPagamento: pagamento.formaPagamento || "PIX",
      statusPagamento: pagamento.statusPagamento || "APROVADO",
    });
    setModalFormAberto(true);

    try {
      const response = await api.get(`/pagamentos/${pagamento.id}`);
      const atual = response.data;
      setPagamentoEditando(atual);
      setForm({
        reservaId: atual.reservaId != null ? String(atual.reservaId) : "",
        valor: atual.valor != null ? String(atual.valor) : "",
        formaPagamento: atual.formaPagamento || "PIX",
        statusPagamento: atual.statusPagamento || "APROVADO",
      });
    } catch {
      // Mantém os dados já carregados na linha caso a consulta pontual falhe
    }
  };

  const fecharModalForm = () => {
    if (salvandoForm) return;
    setModalFormAberto(false);
    setPagamentoEditando(null);
    setFormErro("");
  };

  const handleSalvarPagamento = async (e) => {
    e.preventDefault();
    setFormErro("");

    const reservaIdNum = Number(form.reservaId);
    const valorNum = Number(String(form.valor).replace(",", "."));

    if (!form.reservaId || Number.isNaN(reservaIdNum) || reservaIdNum <= 0) {
      setFormErro("Selecione ou informe uma reserva válida.");
      return;
    }

    if (Number.isNaN(valorNum) || valorNum <= 0) {
      setFormErro("Informe um valor de pagamento maior que zero.");
      return;
    }

    const payload = {
      reservaId: reservaIdNum,
      valor: valorNum,
      formaPagamento: form.formaPagamento,
      statusPagamento: form.statusPagamento,
    };

    setSalvandoForm(true);
    try {
      if (pagamentoEditando) {
        await api.put(`/pagamentos/${pagamentoEditando.id}`, payload);
        setFeedback({
          type: "success",
          message: `Pagamento #${pagamentoEditando.id} atualizado com sucesso.`,
        });
      } else {
        const response = await api.post("/pagamentos", payload);
        const criado = response.data;
        setFeedback({
          type: "success",
          message: `Pagamento #${criado?.id ?? ""} cadastrado com sucesso.`,
        });
      }

      setModalFormAberto(false);
      setPagamentoEditando(null);
      await carregarDados();
    } catch (error) {
      setFormErro(
        extractErrorMessage(
          error,
          "Não foi possível salvar o pagamento. Verifique os dados informados."
        )
      );
    } finally {
      setSalvandoForm(false);
    }
  };

  const abrirModalIntegral = () => {
    const reservaComSaldo = reservas.find(
      (r) => Number(r.saldoRestante ?? 0) > 0
    );
    const defaultReservaId =
      filtroReservaId ||
      (reservaComSaldo ? String(reservaComSaldo.id) : "");

    setIntegralForm({
      reservaId: defaultReservaId,
      formaPagamento: "PIX",
    });
    setIntegralErro("");
    setModalIntegralAberto(true);
  };

  const fecharModalIntegral = () => {
    if (salvandoIntegral) return;
    setModalIntegralAberto(false);
    setIntegralErro("");
  };

  const handleSalvarIntegral = async (e) => {
    e.preventDefault();
    setIntegralErro("");

    const reservaIdNum = Number(integralForm.reservaId);
    if (
      !integralForm.reservaId ||
      Number.isNaN(reservaIdNum) ||
      reservaIdNum <= 0
    ) {
      setIntegralErro("Selecione ou informe uma reserva válida.");
      return;
    }

    setSalvandoIntegral(true);
    try {
      const response = await api.post(
        `/pagamentos/reserva/${reservaIdNum}/integral`,
        { formaPagamento: integralForm.formaPagamento }
      );
      const criado = response.data;
      setFeedback({
        type: "success",
        message: `Pagamento integral de ${formatCurrency(
          criado?.valor
        )} registrado para a Reserva #${reservaIdNum}.`,
      });
      setModalIntegralAberto(false);
      await carregarDados();
    } catch (error) {
      setIntegralErro(
        extractErrorMessage(
          error,
          "Não foi possível registrar o pagamento integral."
        )
      );
    } finally {
      setSalvandoIntegral(false);
    }
  };

  const abrirModalExclusao = (pagamento) => {
    setExclusaoErro("");
    setPagamentoExcluindo(pagamento);
  };

  const fecharModalExclusao = () => {
    if (excluindo) return;
    setPagamentoExcluindo(null);
    setExclusaoErro("");
  };

  const handleConfirmarExclusao = async () => {
    if (!pagamentoExcluindo) return;
    setExcluindo(true);
    setExclusaoErro("");

    const idExcluido = pagamentoExcluindo.id;
    try {
      await api.delete(`/pagamentos/${idExcluido}`);
      setPagamentoExcluindo(null);
      setFeedback({
        type: "success",
        message: `Pagamento #${idExcluido} excluído com sucesso.`,
        undoPaymentId: idExcluido,
      });
      await carregarDados();
    } catch (error) {
      setExclusaoErro(
        extractErrorMessage(error, "Não foi possível excluir o pagamento.")
      );
    } finally {
      setExcluindo(false);
    }
  };

  const handleReativar = async (id) => {
    try {
      await api.put(`/pagamentos/${id}/reativar`);
      setFeedback({
        type: "success",
        message: `Pagamento #${id} reativado com sucesso.`,
      });
      await carregarDados();
    } catch (error) {
      setFeedback({
        type: "error",
        message: extractErrorMessage(
          error,
          `Não foi possível reativar o pagamento #${id}.`
        ),
      });
    }
  };

  return (
    <section className="page-section pagamentos">
      <div className="pagamentos__toolbar">
        <div className="pagamentos__toolbar-actions">
          <button
            type="button"
            className="pagamentos__btn pagamentos__btn--primary"
            onClick={abrirModalNovo}
          >
            <PlusIcon width={16} height={16} />
            <span>Novo pagamento</span>
          </button>

          <button
            type="button"
            className="pagamentos__btn pagamentos__btn--secondary"
            onClick={abrirModalIntegral}
          >
            <PaymentsIcon width={16} height={16} />
            <span>Pagamento integral</span>
          </button>
        </div>

        <button
          type="button"
          className="pagamentos__btn pagamentos__btn--ghost"
          onClick={() => carregarDados()}
          disabled={carregando}
        >
          <RefreshIcon
            width={16}
            height={16}
            className={carregando ? "pagamentos__spin" : ""}
          />
          <span>Atualizar</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`pagamentos__alert ${
            feedback.type === "success"
              ? "pagamentos__alert--success"
              : "pagamentos__alert--error"
          }`}
          role="status"
        >
          <div className="pagamentos__alert-content">
            {feedback.type === "success" ? (
              <CheckCircleIcon width={18} height={18} />
            ) : (
              <AlertCircleIcon width={18} height={18} />
            )}
            <span>{feedback.message}</span>
          </div>

          <div className="pagamentos__alert-actions">
            {feedback.undoPaymentId && (
              <button
                type="button"
                className="pagamentos__alert-btn"
                onClick={() => handleReativar(feedback.undoPaymentId)}
              >
                Reativar
              </button>
            )}
            <button
              type="button"
              className="pagamentos__alert-close"
              onClick={() => setFeedback(null)}
              aria-label="Fechar aviso"
            >
              <CloseIcon width={16} height={16} />
            </button>
          </div>
        </div>
      )}

      {erroCarregamento && (
        <div className="pagamentos__alert pagamentos__alert--error" role="alert">
          <div className="pagamentos__alert-content">
            <AlertCircleIcon width={18} height={18} />
            <span>{erroCarregamento}</span>
          </div>
          <button
            type="button"
            className="pagamentos__alert-btn"
            onClick={() => carregarDados()}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <div className="pagamentos__kpi-grid">
        <article className="surface-card surface-card--compact pagamentos__kpi-card">
          <span className="pagamentos__kpi-label">Pagamentos listados</span>
          <strong className="pagamentos__kpi-value">
            {carregando ? "—" : resumo.totalRegistros}
          </strong>
          <span className="pagamentos__kpi-hint">
            Registros ativos conforme filtros
          </span>
        </article>

        <article className="surface-card surface-card--compact pagamentos__kpi-card">
          <span className="pagamentos__kpi-label">Total aprovado</span>
          <strong className="pagamentos__kpi-value pagamentos__kpi-value--green">
            {carregando ? "—" : formatCurrency(resumo.totalAprovado)}
          </strong>
          <span className="pagamentos__kpi-hint">
            Pagamentos com status aprovado
          </span>
        </article>

        <article className="surface-card surface-card--compact pagamentos__kpi-card">
          <span className="pagamentos__kpi-label">Total pendente</span>
          <strong className="pagamentos__kpi-value pagamentos__kpi-value--amber">
            {carregando ? "—" : formatCurrency(resumo.totalPendente)}
          </strong>
          <span className="pagamentos__kpi-hint">
            Aguardando confirmação
          </span>
        </article>
      </div>

      <article className="surface-card">
        <div className="pagamentos__card-header">
          <div>
            <h2 className="page-card-title">Histórico de pagamentos</h2>
            <p className="pagamentos__card-subtitle">
              Consulte, edite, exclua ou filtre os lançamentos financeiros das
              reservas
            </p>
          </div>

          <div className="pagamentos__filters">
            <select
              className="pagamentos__select"
              value={filtroReservaId}
              onChange={handleChangeFiltroReserva}
              aria-label="Filtrar por reserva"
            >
              <option value="">Todas as reservas</option>
              {reservas.map((reserva) => (
                <option key={reserva.id} value={reserva.id}>
                  Reserva #{reserva.id} — Saldo:{" "}
                  {formatCurrency(reserva.saldoRestante)}
                </option>
              ))}
            </select>

            <select
              className="pagamentos__select"
              value={filtroForma}
              onChange={(e) => setFiltroForma(e.target.value)}
              aria-label="Filtrar por forma de pagamento"
            >
              <option value="">Todas as formas</option>
              {FORMAS_PAGAMENTO.map((forma) => (
                <option key={forma.value} value={forma.value}>
                  {forma.label}
                </option>
              ))}
            </select>

            <select
              className="pagamentos__select"
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              aria-label="Filtrar por status"
            >
              <option value="">Todos os status</option>
              {STATUS_PAGAMENTO.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {carregando ? (
          <p className="pagamentos__empty">Carregando pagamentos...</p>
        ) : pagamentosFiltrados.length === 0 ? (
          <p className="pagamentos__empty">
            Nenhum pagamento encontrado para os filtros selecionados.
          </p>
        ) : (
          <div className="pagamentos__table-wrap">
            <table className="pagamentos__table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Reserva</th>
                  <th>Valor</th>
                  <th>Data</th>
                  <th>Forma de pagamento</th>
                  <th>Status</th>
                  <th className="pagamentos__col-actions">Ações</th>
                </tr>
              </thead>
              <tbody>
                {pagamentosFiltrados.map((pagamento) => {
                  const statusMeta = STATUS_META[pagamento.statusPagamento] ?? {
                    label: pagamento.statusPagamento || "—",
                    tone: "slate",
                  };
                  const reserva = reservasById.get(pagamento.reservaId);

                  return (
                    <tr key={pagamento.id}>
                      <td className="pagamentos__cell-id">#{pagamento.id}</td>
                      <td>
                        <div className="pagamentos__reserva-cell">
                          <span className="pagamentos__reserva-id">
                            Reserva #{pagamento.reservaId ?? "—"}
                          </span>
                          {reserva && (
                            <span className="pagamentos__reserva-meta">
                              Total: {formatCurrency(reserva.valorTotal)} ·
                              Restante: {formatCurrency(reserva.saldoRestante)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="pagamentos__cell-currency">
                        {formatCurrency(pagamento.valor)}
                      </td>
                      <td>{formatDateTime(pagamento.dataPagamento)}</td>
                      <td>
                        <span className="pagamentos__method-badge">
                          {FORMA_LABELS[pagamento.formaPagamento] ??
                            pagamento.formaPagamento ??
                            "—"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`pagamentos__status-badge pagamentos__status-badge--${statusMeta.tone}`}
                        >
                          {statusMeta.label}
                        </span>
                      </td>
                      <td className="pagamentos__col-actions">
                        <div className="pagamentos__row-actions">
                          <button
                            type="button"
                            className="pagamentos__icon-btn"
                            onClick={() => abrirModalEditar(pagamento)}
                            title="Editar pagamento"
                            aria-label={`Editar pagamento #${pagamento.id}`}
                          >
                            <EditIcon width={16} height={16} />
                          </button>
                          <button
                            type="button"
                            className="pagamentos__icon-btn pagamentos__icon-btn--danger"
                            onClick={() => abrirModalExclusao(pagamento)}
                            title="Excluir pagamento"
                            aria-label={`Excluir pagamento #${pagamento.id}`}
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

      {modalFormAberto && (
        <div
          className="pagamentos__modal-backdrop"
          onClick={fecharModalForm}
          role="presentation"
        >
          <div
            className="pagamentos__modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-pagamento-titulo"
          >
            <div className="pagamentos__modal-header">
              <div>
                <h3
                  id="modal-pagamento-titulo"
                  className="pagamentos__modal-title"
                >
                  {pagamentoEditando
                    ? `Editar pagamento #${pagamentoEditando.id}`
                    : "Novo pagamento"}
                </h3>
                <p className="pagamentos__modal-subtitle">
                  {pagamentoEditando
                    ? "Atualize o valor, forma de pagamento ou status do lançamento."
                    : "Registre um pagamento vinculado a uma reserva ativa."}
                </p>
              </div>
              <button
                type="button"
                className="pagamentos__modal-close"
                onClick={fecharModalForm}
                aria-label="Fechar modal"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <form onSubmit={handleSalvarPagamento} className="pagamentos__form">
              {formErro && (
                <div
                  className="pagamentos__alert pagamentos__alert--error"
                  role="alert"
                >
                  <div className="pagamentos__alert-content">
                    <AlertCircleIcon width={18} height={18} />
                    <span>{formErro}</span>
                  </div>
                </div>
              )}

              <div className="pagamentos__field">
                <label htmlFor="pagamento-reserva">Reserva</label>
                {reservas.length > 0 ? (
                  <select
                    id="pagamento-reserva"
                    value={form.reservaId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        reservaId: e.target.value,
                      }))
                    }
                    disabled={Boolean(pagamentoEditando)}
                    required
                  >
                    <option value="">Selecione uma reserva</option>
                    {reservas.map((reserva) => (
                      <option key={reserva.id} value={reserva.id}>
                        Reserva #{reserva.id} — Total:{" "}
                        {formatCurrency(reserva.valorTotal)} | Restante:{" "}
                        {formatCurrency(reserva.saldoRestante)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="pagamento-reserva"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="ID da reserva"
                    value={form.reservaId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        reservaId: e.target.value,
                      }))
                    }
                    disabled={Boolean(pagamentoEditando)}
                    required
                  />
                )}
                {reservaSelecionadaForm && (
                  <span className="pagamentos__field-hint">
                    Valor total:{" "}
                    {formatCurrency(reservaSelecionadaForm.valorTotal)} · Já
                    pago: {formatCurrency(reservaSelecionadaForm.valorPago)} ·
                    Saldo restante:{" "}
                    {formatCurrency(reservaSelecionadaForm.saldoRestante)}
                  </span>
                )}
              </div>

              <div className="pagamentos__field-row">
                <div className="pagamentos__field">
                  <label htmlFor="pagamento-valor">Valor (R$)</label>
                  <input
                    id="pagamento-valor"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0,00"
                    value={form.valor}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, valor: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="pagamentos__field">
                  <label htmlFor="pagamento-forma">Forma de pagamento</label>
                  <select
                    id="pagamento-forma"
                    value={form.formaPagamento}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        formaPagamento: e.target.value,
                      }))
                    }
                    required
                  >
                    {FORMAS_PAGAMENTO.map((forma) => (
                      <option key={forma.value} value={forma.value}>
                        {forma.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pagamentos__field">
                <label htmlFor="pagamento-status">Status</label>
                <select
                  id="pagamento-status"
                  value={form.statusPagamento}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      statusPagamento: e.target.value,
                    }))
                  }
                  required
                >
                  {STATUS_PAGAMENTO.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pagamentos__modal-footer">
                <button
                  type="button"
                  className="pagamentos__btn pagamentos__btn--ghost"
                  onClick={fecharModalForm}
                  disabled={salvandoForm}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="pagamentos__btn pagamentos__btn--primary"
                  disabled={salvandoForm}
                >
                  {salvandoForm
                    ? "Salvando..."
                    : pagamentoEditando
                      ? "Salvar alterações"
                      : "Cadastrar pagamento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalIntegralAberto && (
        <div
          className="pagamentos__modal-backdrop"
          onClick={fecharModalIntegral}
          role="presentation"
        >
          <div
            className="pagamentos__modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-integral-titulo"
          >
            <div className="pagamentos__modal-header">
              <div>
                <h3
                  id="modal-integral-titulo"
                  className="pagamentos__modal-title"
                >
                  Registrar pagamento integral
                </h3>
                <p className="pagamentos__modal-subtitle">
                  Quita automaticamente todo o saldo restante da reserva
                  selecionada.
                </p>
              </div>
              <button
                type="button"
                className="pagamentos__modal-close"
                onClick={fecharModalIntegral}
                aria-label="Fechar modal"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <form
              onSubmit={handleSalvarIntegral}
              className="pagamentos__form"
            >
              {integralErro && (
                <div
                  className="pagamentos__alert pagamentos__alert--error"
                  role="alert"
                >
                  <div className="pagamentos__alert-content">
                    <AlertCircleIcon width={18} height={18} />
                    <span>{integralErro}</span>
                  </div>
                </div>
              )}

              <div className="pagamentos__field">
                <label htmlFor="integral-reserva">Reserva</label>
                {reservas.length > 0 ? (
                  <select
                    id="integral-reserva"
                    value={integralForm.reservaId}
                    onChange={(e) =>
                      setIntegralForm((prev) => ({
                        ...prev,
                        reservaId: e.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Selecione uma reserva</option>
                    {reservas.map((reserva) => (
                      <option key={reserva.id} value={reserva.id}>
                        Reserva #{reserva.id} — Saldo restante:{" "}
                        {formatCurrency(reserva.saldoRestante)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="integral-reserva"
                    type="number"
                    min="1"
                    step="1"
                    placeholder="ID da reserva"
                    value={integralForm.reservaId}
                    onChange={(e) =>
                      setIntegralForm((prev) => ({
                        ...prev,
                        reservaId: e.target.value,
                      }))
                    }
                    required
                  />
                )}
              </div>

              {reservaSelecionadaIntegral && (
                <div className="pagamentos__integral-summary">
                  <div>
                    <span>Total da reserva</span>
                    <strong>
                      {formatCurrency(reservaSelecionadaIntegral.valorTotal)}
                    </strong>
                  </div>
                  <div>
                    <span>Já pago</span>
                    <strong>
                      {formatCurrency(reservaSelecionadaIntegral.valorPago)}
                    </strong>
                  </div>
                  <div>
                    <span>Saldo restante</span>
                    <strong className="pagamentos__integral-saldo">
                      {formatCurrency(reservaSelecionadaIntegral.saldoRestante)}
                    </strong>
                  </div>
                </div>
              )}

              <div className="pagamentos__field">
                <label htmlFor="integral-forma">Forma de pagamento</label>
                <select
                  id="integral-forma"
                  value={integralForm.formaPagamento}
                  onChange={(e) =>
                    setIntegralForm((prev) => ({
                      ...prev,
                      formaPagamento: e.target.value,
                    }))
                  }
                  required
                >
                  {FORMAS_PAGAMENTO.map((forma) => (
                    <option key={forma.value} value={forma.value}>
                      {forma.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pagamentos__modal-footer">
                <button
                  type="button"
                  className="pagamentos__btn pagamentos__btn--ghost"
                  onClick={fecharModalIntegral}
                  disabled={salvandoIntegral}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="pagamentos__btn pagamentos__btn--primary"
                  disabled={salvandoIntegral}
                >
                  {salvandoIntegral
                    ? "Registrando..."
                    : "Confirmar pagamento integral"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pagamentoExcluindo && (
        <div
          className="pagamentos__modal-backdrop"
          onClick={fecharModalExclusao}
          role="presentation"
        >
          <div
            className="pagamentos__modal pagamentos__modal--sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-excluir-titulo"
          >
            <div className="pagamentos__modal-header">
              <div>
                <h3
                  id="modal-excluir-titulo"
                  className="pagamentos__modal-title"
                >
                  Excluir pagamento #{pagamentoExcluindo.id}
                </h3>
                <p className="pagamentos__modal-subtitle">
                  Esta ação desativa o registro financeiro no sistema.
                </p>
              </div>
              <button
                type="button"
                className="pagamentos__modal-close"
                onClick={fecharModalExclusao}
                aria-label="Fechar modal"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <div className="pagamentos__form">
              {exclusaoErro && (
                <div
                  className="pagamentos__alert pagamentos__alert--error"
                  role="alert"
                >
                  <div className="pagamentos__alert-content">
                    <AlertCircleIcon width={18} height={18} />
                    <span>{exclusaoErro}</span>
                  </div>
                </div>
              )}

              <p className="pagamentos__confirm-text">
                Confirma a exclusão do pagamento de{" "}
                <strong>{formatCurrency(pagamentoExcluindo.valor)}</strong>{" "}
                referente à{" "}
                <strong>Reserva #{pagamentoExcluindo.reservaId}</strong>?
              </p>

              <div className="pagamentos__modal-footer">
                <button
                  type="button"
                  className="pagamentos__btn pagamentos__btn--ghost"
                  onClick={fecharModalExclusao}
                  disabled={excluindo}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="pagamentos__btn pagamentos__btn--danger"
                  onClick={handleConfirmarExclusao}
                  disabled={excluindo}
                >
                  {excluindo ? "Excluindo..." : "Excluir pagamento"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Pagamentos;
