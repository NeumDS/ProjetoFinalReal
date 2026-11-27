import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../services/api";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  TrashIcon,
} from "../../components/ui/Icons";
import "./ReservaServicos.css";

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

function ReservaServicos() {
  const [itens, setItens] = useState([]);
  const [servicos, setServicos] = useState([]);
  const [reservas, setReservas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [filtroReservaId, setFiltroReservaId] = useState("");

  const [modalFormAberto, setModalFormAberto] = useState(false);
  const [itemEditando, setItemEditando] = useState(null);
  const [form, setForm] = useState({
    reservaId: "",
    servicoId: "",
    quantidade: "1",
  });
  const [formErro, setFormErro] = useState("");
  const [salvandoForm, setSalvandoForm] = useState(false);

  const [itemExcluindo, setItemExcluindo] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [exclusaoErro, setExclusaoErro] = useState("");

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErroCarregamento("");

    const [itensResult, servicosResult, reservasResult] =
      await Promise.allSettled([
        api.get("/reserva-servicos"),
        api.get("/servicos"),
        api.get("/reservas"),
      ]);

    if (itensResult.status === "fulfilled") {
      setItens(
        Array.isArray(itensResult.value?.data) ? itensResult.value.data : []
      );
    } else {
      setItens([]);
      setErroCarregamento(
        extractErrorMessage(
          itensResult.reason,
          "Não foi possível carregar os serviços das reservas."
        )
      );
    }

    if (servicosResult.status === "fulfilled") {
      setServicos(
        Array.isArray(servicosResult.value?.data)
          ? servicosResult.value.data
          : []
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
  }, []);

  useEffect(() => {
    let ativo = true;

    Promise.allSettled([
      api.get("/reserva-servicos"),
      api.get("/servicos"),
      api.get("/reservas"),
    ]).then(([itensResult, servicosResult, reservasResult]) => {
      if (!ativo) return;

      if (itensResult.status === "fulfilled") {
        setItens(
          Array.isArray(itensResult.value?.data) ? itensResult.value.data : []
        );
        setErroCarregamento("");
      } else {
        setItens([]);
        setErroCarregamento(
          extractErrorMessage(
            itensResult.reason,
            "Não foi possível carregar os serviços das reservas."
          )
        );
      }

      if (servicosResult.status === "fulfilled") {
        setServicos(
          Array.isArray(servicosResult.value?.data)
            ? servicosResult.value.data
            : []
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
    });

    return () => {
      ativo = false;
    };
  }, []);

  const servicosById = useMemo(() => {
    const map = new Map();
    for (const servico of servicos) {
      map.set(servico.id, servico);
    }
    return map;
  }, [servicos]);

  const reservasById = useMemo(() => {
    const map = new Map();
    for (const reserva of reservas) {
      map.set(reserva.id, reserva);
    }
    return map;
  }, [reservas]);

  const itensFiltrados = useMemo(() => {
    const filtroLimpo = filtroReservaId.trim();
    return [...itens]
      .filter((item) => {
        if (!filtroLimpo) return true;
        return String(item.reservaId ?? "") === filtroLimpo;
      })
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  }, [itens, filtroReservaId]);

  const resumo = useMemo(() => {
    const totalRegistros = itensFiltrados.length;
    const quantidadeTotal = itensFiltrados.reduce(
      (acc, item) => acc + Number(item.quantidade || 0),
      0
    );
    const subtotalAcumulado = itensFiltrados.reduce(
      (acc, item) => acc + Number(item.subtotal || 0),
      0
    );

    return { totalRegistros, quantidadeTotal, subtotalAcumulado };
  }, [itensFiltrados]);

  const servicoSelecionadoForm = useMemo(() => {
    const id = Number(form.servicoId);
    return Number.isFinite(id) ? servicosById.get(id) : undefined;
  }, [form.servicoId, servicosById]);

  const subtotalEstimadoForm = useMemo(() => {
    const qtd = Number(form.quantidade);
    if (!Number.isFinite(qtd) || qtd <= 0) return null;

    if (itemEditando) {
      const unitario = Number(itemEditando.valorUnitario);
      return Number.isFinite(unitario) ? unitario * qtd : null;
    }

    if (servicoSelecionadoForm?.valorServico != null) {
      return Number(servicoSelecionadoForm.valorServico) * qtd;
    }

    return null;
  }, [form.quantidade, itemEditando, servicoSelecionadoForm]);

  const abrirModalNovo = () => {
    setItemEditando(null);
    setForm({
      reservaId: filtroReservaId.trim() || "",
      servicoId: "",
      quantidade: "1",
    });
    setFormErro("");
    setModalFormAberto(true);
  };

  const abrirModalEditar = (item) => {
    setItemEditando(item);
    setForm({
      reservaId: item.reservaId != null ? String(item.reservaId) : "",
      servicoId: item.servicoId != null ? String(item.servicoId) : "",
      quantidade: item.quantidade != null ? String(item.quantidade) : "1",
    });
    setFormErro("");
    setModalFormAberto(true);
  };

  const fecharModalForm = () => {
    if (salvandoForm) return;
    setModalFormAberto(false);
    setItemEditando(null);
    setFormErro("");
  };

  const handleSalvar = async (e) => {
    e.preventDefault();
    setFormErro("");

    const quantidadeNum = Number(form.quantidade);
    if (
      !Number.isInteger(quantidadeNum) ||
      quantidadeNum <= 0
    ) {
      setFormErro("Informe uma quantidade inteira maior que zero.");
      return;
    }

    if (itemEditando) {
      setSalvandoForm(true);
      try {
        const response = await api.put(
          `/reserva-servicos/${itemEditando.id}`,
          {
            reservaId: itemEditando.reservaId,
            servicoId: itemEditando.servicoId,
            quantidade: quantidadeNum,
          }
        );
        const atualizado = response.data;
        setFeedback({
          type: "success",
          message: `Serviço da reserva #${itemEditando.id} atualizado. Novo subtotal: ${formatCurrency(
            atualizado?.subtotal
          )}.`,
        });
        setModalFormAberto(false);
        setItemEditando(null);
        await carregarDados();
      } catch (error) {
        setFormErro(
          extractErrorMessage(
            error,
            "Não foi possível atualizar a quantidade do serviço."
          )
        );
      } finally {
        setSalvandoForm(false);
      }
      return;
    }

    const reservaIdNum = Number(form.reservaId);
    const servicoIdNum = Number(form.servicoId);

    if (!form.reservaId || Number.isNaN(reservaIdNum) || reservaIdNum <= 0) {
      setFormErro("Selecione ou informe uma reserva válida.");
      return;
    }

    if (!form.servicoId || Number.isNaN(servicoIdNum) || servicoIdNum <= 0) {
      setFormErro("Selecione ou informe um serviço válido.");
      return;
    }

    setSalvandoForm(true);
    try {
      const response = await api.post("/reserva-servicos", {
        reservaId: reservaIdNum,
        servicoId: servicoIdNum,
        quantidade: quantidadeNum,
      });
      const criado = response.data;
      setFeedback({
        type: "success",
        message: `Serviço adicionado à Reserva #${reservaIdNum}. Subtotal: ${formatCurrency(
          criado?.subtotal
        )}.`,
      });
      setModalFormAberto(false);
      await carregarDados();
    } catch (error) {
      setFormErro(
        extractErrorMessage(
          error,
          "Não foi possível adicionar o serviço à reserva."
        )
      );
    } finally {
      setSalvandoForm(false);
    }
  };

  const abrirModalExclusao = (item) => {
    setExclusaoErro("");
    setItemExcluindo(item);
  };

  const fecharModalExclusao = () => {
    if (excluindo) return;
    setItemExcluindo(null);
    setExclusaoErro("");
  };

  const handleConfirmarExclusao = async () => {
    if (!itemExcluindo) return;
    setExcluindo(true);
    setExclusaoErro("");

    const idExcluido = itemExcluindo.id;
    try {
      await api.delete(`/reserva-servicos/${idExcluido}`);
      setItemExcluindo(null);
      setFeedback({
        type: "success",
        message: `Registro #${idExcluido} excluído com sucesso.`,
        undoItemId: idExcluido,
      });
      await carregarDados();
    } catch (error) {
      setExclusaoErro(
        extractErrorMessage(error, "Não foi possível excluir o registro.")
      );
    } finally {
      setExcluindo(false);
    }
  };

  const handleReativar = async (id) => {
    try {
      await api.put(`/reserva-servicos/${id}/reativar`);
      setFeedback({
        type: "success",
        message: `Registro #${id} reativado com sucesso.`,
      });
      await carregarDados();
    } catch (error) {
      setFeedback({
        type: "error",
        message: extractErrorMessage(
          error,
          `Não foi possível reativar o registro #${id}.`
        ),
      });
    }
  };

  return (
    <section className="page-section reserva-servicos">
      <div className="reserva-servicos__toolbar">
        <button
          type="button"
          className="reserva-servicos__btn reserva-servicos__btn--primary"
          onClick={abrirModalNovo}
        >
          <PlusIcon width={16} height={16} />
          <span>Adicionar serviço à reserva</span>
        </button>

        <button
          type="button"
          className="reserva-servicos__btn reserva-servicos__btn--ghost"
          onClick={carregarDados}
          disabled={carregando}
        >
          <RefreshIcon
            width={16}
            height={16}
            className={carregando ? "reserva-servicos__spin" : ""}
          />
          <span>Atualizar</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`reserva-servicos__alert ${
            feedback.type === "success"
              ? "reserva-servicos__alert--success"
              : "reserva-servicos__alert--error"
          }`}
          role="status"
        >
          <div className="reserva-servicos__alert-content">
            {feedback.type === "success" ? (
              <CheckCircleIcon width={18} height={18} />
            ) : (
              <AlertCircleIcon width={18} height={18} />
            )}
            <span>{feedback.message}</span>
          </div>

          <div className="reserva-servicos__alert-actions">
            {feedback.undoItemId && (
              <button
                type="button"
                className="reserva-servicos__alert-btn"
                onClick={() => handleReativar(feedback.undoItemId)}
              >
                Reativar
              </button>
            )}
            <button
              type="button"
              className="reserva-servicos__alert-close"
              onClick={() => setFeedback(null)}
              aria-label="Fechar aviso"
            >
              <CloseIcon width={16} height={16} />
            </button>
          </div>
        </div>
      )}

      {erroCarregamento && (
        <div
          className="reserva-servicos__alert reserva-servicos__alert--error"
          role="alert"
        >
          <div className="reserva-servicos__alert-content">
            <AlertCircleIcon width={18} height={18} />
            <span>{erroCarregamento}</span>
          </div>
          <button
            type="button"
            className="reserva-servicos__alert-btn"
            onClick={carregarDados}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <div className="reserva-servicos__kpi-grid">
        <article className="surface-card surface-card--compact reserva-servicos__kpi-card">
          <span className="reserva-servicos__kpi-label">
            Serviços lançados
          </span>
          <strong className="reserva-servicos__kpi-value">
            {carregando ? "—" : resumo.totalRegistros}
          </strong>
          <span className="reserva-servicos__kpi-hint">
            Registros ativos conforme filtro
          </span>
        </article>

        <article className="surface-card surface-card--compact reserva-servicos__kpi-card">
          <span className="reserva-servicos__kpi-label">
            Quantidade total
          </span>
          <strong className="reserva-servicos__kpi-value">
            {carregando ? "—" : resumo.quantidadeTotal}
          </strong>
          <span className="reserva-servicos__kpi-hint">
            Soma das unidades contratadas
          </span>
        </article>

        <article className="surface-card surface-card--compact reserva-servicos__kpi-card">
          <span className="reserva-servicos__kpi-label">
            Subtotal acumulado
          </span>
          <strong className="reserva-servicos__kpi-value reserva-servicos__kpi-value--blue">
            {carregando ? "—" : formatCurrency(resumo.subtotalAcumulado)}
          </strong>
          <span className="reserva-servicos__kpi-hint">
            Valor total dos serviços listados
          </span>
        </article>
      </div>

      <article className="surface-card">
        <div className="reserva-servicos__card-header">
          <div>
            <h2 className="page-card-title">Serviços vinculados às reservas</h2>
            <p className="reserva-servicos__card-subtitle">
              Adicione serviços adicionais, ajuste quantidades e acompanhe os
              subtotais
            </p>
          </div>

          <div className="reserva-servicos__filters">
            {reservas.length > 0 && (
              <select
                className="reserva-servicos__select"
                value={filtroReservaId}
                onChange={(e) => setFiltroReservaId(e.target.value)}
                aria-label="Filtrar por reserva"
              >
                <option value="">Todas as reservas</option>
                {reservas.map((reserva) => (
                  <option key={reserva.id} value={String(reserva.id)}>
                    Reserva #{reserva.id}
                  </option>
                ))}
              </select>
            )}

            <input
              type="number"
              min="1"
              step="1"
              className="reserva-servicos__filter-input"
              placeholder="Filtrar por ID da reserva..."
              value={filtroReservaId}
              onChange={(e) => setFiltroReservaId(e.target.value)}
              aria-label="Filtrar por ID da reserva"
            />

            {filtroReservaId && (
              <button
                type="button"
                className="reserva-servicos__btn reserva-servicos__btn--ghost"
                onClick={() => setFiltroReservaId("")}
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {carregando ? (
          <p className="reserva-servicos__empty">
            Carregando serviços das reservas...
          </p>
        ) : itensFiltrados.length === 0 ? (
          <p className="reserva-servicos__empty">
            Nenhum serviço vinculado encontrado
            {filtroReservaId ? ` para a Reserva #${filtroReservaId}` : ""}.
          </p>
        ) : (
          <div className="reserva-servicos__table-wrap">
            <table className="reserva-servicos__table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Reserva</th>
                  <th>Serviço</th>
                  <th>Quantidade</th>
                  <th>Valor unitário</th>
                  <th>Subtotal</th>
                  <th className="reserva-servicos__col-actions">Ações</th>
                </tr>
              </thead>
              <tbody>
                {itensFiltrados.map((item) => {
                  const servico = servicosById.get(item.servicoId);
                  const reserva = reservasById.get(item.reservaId);

                  return (
                    <tr key={item.id}>
                      <td className="reserva-servicos__cell-id">#{item.id}</td>
                      <td>
                        <div className="reserva-servicos__cell-stack">
                          <span className="reserva-servicos__cell-strong">
                            Reserva #{item.reservaId ?? "—"}
                          </span>
                          {reserva && (
                            <span className="reserva-servicos__cell-meta">
                              Total da reserva:{" "}
                              {formatCurrency(reserva.valorTotal)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="reserva-servicos__cell-stack">
                          <span className="reserva-servicos__cell-strong">
                            {servico?.nome ?? `Serviço #${item.servicoId ?? "—"}`}
                          </span>
                          {servico?.descricao && (
                            <span className="reserva-servicos__cell-meta">
                              {servico.descricao}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="reserva-servicos__qty-badge">
                          {item.quantidade ?? "—"}
                        </span>
                      </td>
                      <td className="reserva-servicos__cell-currency">
                        {formatCurrency(item.valorUnitario)}
                      </td>
                      <td className="reserva-servicos__cell-currency reserva-servicos__cell-subtotal">
                        {formatCurrency(item.subtotal)}
                      </td>
                      <td className="reserva-servicos__col-actions">
                        <div className="reserva-servicos__row-actions">
                          <button
                            type="button"
                            className="reserva-servicos__icon-btn"
                            onClick={() => abrirModalEditar(item)}
                            title="Editar quantidade"
                            aria-label={`Editar quantidade do registro #${item.id}`}
                          >
                            <EditIcon width={16} height={16} />
                          </button>
                          <button
                            type="button"
                            className="reserva-servicos__icon-btn reserva-servicos__icon-btn--danger"
                            onClick={() => abrirModalExclusao(item)}
                            title="Excluir registro"
                            aria-label={`Excluir registro #${item.id}`}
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
          className="reserva-servicos__modal-backdrop"
          onClick={fecharModalForm}
          role="presentation"
        >
          <div
            className="reserva-servicos__modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-rs-titulo"
          >
            <div className="reserva-servicos__modal-header">
              <div>
                <h3
                  id="modal-rs-titulo"
                  className="reserva-servicos__modal-title"
                >
                  {itemEditando
                    ? `Editar quantidade (#${itemEditando.id})`
                    : "Adicionar serviço à reserva"}
                </h3>
                <p className="reserva-servicos__modal-subtitle">
                  {itemEditando
                    ? "O valor unitário contratado originalmente é preservado."
                    : "O valor unitário é definido automaticamente pelo preço atual do serviço."}
                </p>
              </div>
              <button
                type="button"
                className="reserva-servicos__modal-close"
                onClick={fecharModalForm}
                aria-label="Fechar modal"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <form onSubmit={handleSalvar} className="reserva-servicos__form">
              {formErro && (
                <div
                  className="reserva-servicos__alert reserva-servicos__alert--error"
                  role="alert"
                >
                  <div className="reserva-servicos__alert-content">
                    <AlertCircleIcon width={18} height={18} />
                    <span>{formErro}</span>
                  </div>
                </div>
              )}

              {itemEditando ? (
                <div className="reserva-servicos__readonly-box">
                  <div>
                    <span>Reserva</span>
                    <strong>Reserva #{itemEditando.reservaId}</strong>
                  </div>
                  <div>
                    <span>Serviço</span>
                    <strong>
                      {servicosById.get(itemEditando.servicoId)?.nome ??
                        `Serviço #${itemEditando.servicoId}`}
                    </strong>
                  </div>
                </div>
              ) : (
                <>
                  <div className="reserva-servicos__field">
                    <label htmlFor="rs-reserva">Reserva</label>
                    {reservas.length > 0 ? (
                      <select
                        id="rs-reserva"
                        value={form.reservaId}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            reservaId: e.target.value,
                          }))
                        }
                        required
                      >
                        <option value="">Selecione uma reserva</option>
                        {reservas.map((reserva) => (
                          <option key={reserva.id} value={reserva.id}>
                            Reserva #{reserva.id} — Total:{" "}
                            {formatCurrency(reserva.valorTotal)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="rs-reserva"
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
                        required
                      />
                    )}
                  </div>

                  <div className="reserva-servicos__field">
                    <label htmlFor="rs-servico">Serviço</label>
                    {servicos.length > 0 ? (
                      <select
                        id="rs-servico"
                        value={form.servicoId}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            servicoId: e.target.value,
                          }))
                        }
                        required
                      >
                        <option value="">Selecione um serviço</option>
                        {servicos.map((servico) => (
                          <option key={servico.id} value={servico.id}>
                            {servico.nome} —{" "}
                            {formatCurrency(servico.valorServico)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id="rs-servico"
                        type="number"
                        min="1"
                        step="1"
                        placeholder="ID do serviço"
                        value={form.servicoId}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            servicoId: e.target.value,
                          }))
                        }
                        required
                      />
                    )}
                  </div>
                </>
              )}

              <div className="reserva-servicos__field">
                <label htmlFor="rs-quantidade">Quantidade</label>
                <input
                  id="rs-quantidade"
                  type="number"
                  min="1"
                  step="1"
                  value={form.quantidade}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      quantidade: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              {(itemEditando || servicoSelecionadoForm) && (
                <div className="reserva-servicos__price-summary">
                  <div>
                    <span>Valor unitário (definido pelo sistema)</span>
                    <strong>
                      {formatCurrency(
                        itemEditando
                          ? itemEditando.valorUnitario
                          : servicoSelecionadoForm?.valorServico
                      )}
                    </strong>
                  </div>
                  <div>
                    <span>Subtotal previsto</span>
                    <strong className="reserva-servicos__price-highlight">
                      {subtotalEstimadoForm !== null
                        ? formatCurrency(subtotalEstimadoForm)
                        : "—"}
                    </strong>
                  </div>
                </div>
              )}

              <div className="reserva-servicos__modal-footer">
                <button
                  type="button"
                  className="reserva-servicos__btn reserva-servicos__btn--ghost"
                  onClick={fecharModalForm}
                  disabled={salvandoForm}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="reserva-servicos__btn reserva-servicos__btn--primary"
                  disabled={salvandoForm}
                >
                  {salvandoForm
                    ? "Salvando..."
                    : itemEditando
                      ? "Salvar quantidade"
                      : "Adicionar serviço"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {itemExcluindo && (
        <div
          className="reserva-servicos__modal-backdrop"
          onClick={fecharModalExclusao}
          role="presentation"
        >
          <div
            className="reserva-servicos__modal reserva-servicos__modal--sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-rs-excluir-titulo"
          >
            <div className="reserva-servicos__modal-header">
              <div>
                <h3
                  id="modal-rs-excluir-titulo"
                  className="reserva-servicos__modal-title"
                >
                  Excluir registro #{itemExcluindo.id}
                </h3>
                <p className="reserva-servicos__modal-subtitle">
                  Esta ação desativa o serviço vinculado à reserva.
                </p>
              </div>
              <button
                type="button"
                className="reserva-servicos__modal-close"
                onClick={fecharModalExclusao}
                aria-label="Fechar modal"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <div className="reserva-servicos__form">
              {exclusaoErro && (
                <div
                  className="reserva-servicos__alert reserva-servicos__alert--error"
                  role="alert"
                >
                  <div className="reserva-servicos__alert-content">
                    <AlertCircleIcon width={18} height={18} />
                    <span>{exclusaoErro}</span>
                  </div>
                </div>
              )}

              <p className="reserva-servicos__confirm-text">
                Confirma a exclusão de{" "}
                <strong>
                  {servicosById.get(itemExcluindo.servicoId)?.nome ??
                    `Serviço #${itemExcluindo.servicoId}`}
                </strong>{" "}
                (qtd. {itemExcluindo.quantidade},{" "}
                {formatCurrency(itemExcluindo.subtotal)}) da{" "}
                <strong>Reserva #{itemExcluindo.reservaId}</strong>?
              </p>

              <div className="reserva-servicos__modal-footer">
                <button
                  type="button"
                  className="reserva-servicos__btn reserva-servicos__btn--ghost"
                  onClick={fecharModalExclusao}
                  disabled={excluindo}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="reserva-servicos__btn reserva-servicos__btn--danger"
                  onClick={handleConfirmarExclusao}
                  disabled={excluindo}
                >
                  {excluindo ? "Excluindo..." : "Excluir registro"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ReservaServicos;
