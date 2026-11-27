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
import "./Servicos.css";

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

function Servicos() {
  const [servicos, setServicos] = useState([]);
  const [statusLocalPorId, setStatusLocalPorId] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [feedback, setFeedback] = useState(null);

  const [busca, setBusca] = useState("");
  const [filtroSituacao, setFiltroSituacao] = useState("");

  const [modalFormAberto, setModalFormAberto] = useState(false);
  const [servicoEditando, setServicoEditando] = useState(null);
  const [form, setForm] = useState({
    nome: "",
    descricao: "",
    valorServico: "",
  });
  const [formErro, setFormErro] = useState("");
  const [salvandoForm, setSalvandoForm] = useState(false);

  const [servicoExcluindo, setServicoExcluindo] = useState(null);
  const [excluindo, setExcluindo] = useState(false);
  const [exclusaoErro, setExclusaoErro] = useState("");

  const [reativandoId, setReativandoId] = useState(null);

  const carregarServicos = useCallback(async () => {
    setCarregando(true);
    setErroCarregamento("");

    try {
      const response = await api.get("/servicos");
      setServicos(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setServicos([]);
      setErroCarregamento(
        extractErrorMessage(error, "Não foi possível carregar os serviços.")
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    let ativo = true;

    api
      .get("/servicos")
      .then((response) => {
        if (!ativo) return;
        setServicos(Array.isArray(response.data) ? response.data : []);
        setErroCarregamento("");
      })
      .catch((error) => {
        if (!ativo) return;
        setServicos([]);
        setErroCarregamento(
          extractErrorMessage(error, "Não foi possível carregar os serviços.")
        );
      })
      .finally(() => {
        if (ativo) {
          setCarregando(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, []);

  const servicosNormalizados = useMemo(() => {
    return servicos.map((servico) => {
      const ativo =
        typeof servico.ativo === "boolean"
          ? servico.ativo
          : statusLocalPorId[servico.id] ?? true;
      return { ...servico, ativo };
    });
  }, [servicos, statusLocalPorId]);

  const servicosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return [...servicosNormalizados]
      .filter((item) => {
        if (filtroSituacao === "ATIVO" && !item.ativo) return false;
        if (filtroSituacao === "INATIVO" && item.ativo) return false;
        if (termo) {
          const nomeMatch = (item.nome ?? "").toLowerCase().includes(termo);
          const descMatch = (item.descricao ?? "").toLowerCase().includes(termo);
          return nomeMatch || descMatch;
        }
        return true;
      })
      .sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  }, [servicosNormalizados, busca, filtroSituacao]);

  const resumo = useMemo(() => {
    const total = servicosNormalizados.length;
    const ativos = servicosNormalizados.filter((s) => s.ativo).length;
    const inativos = total - ativos;
    return { total, ativos, inativos };
  }, [servicosNormalizados]);

  const abrirModalNovo = () => {
    setServicoEditando(null);
    setForm({
      nome: "",
      descricao: "",
      valorServico: "",
    });
    setFormErro("");
    setModalFormAberto(true);
  };

  const abrirModalEditar = async (servico) => {
    setFormErro("");
    setServicoEditando(servico);
    setForm({
      nome: servico.nome ?? "",
      descricao: servico.descricao ?? "",
      valorServico:
        servico.valorServico != null ? String(servico.valorServico) : "",
    });
    setModalFormAberto(true);

    try {
      const response = await api.get(`/servicos/${servico.id}`);
      const atual = response.data;
      setServicoEditando({
        ...atual,
        ativo:
          typeof atual.ativo === "boolean" ? atual.ativo : servico.ativo,
      });
      setForm({
        nome: atual.nome ?? "",
        descricao: atual.descricao ?? "",
        valorServico:
          atual.valorServico != null ? String(atual.valorServico) : "",
      });
    } catch {
      // Mantém os dados já carregados na linha caso a consulta pontual falhe
    }
  };

  const fecharModalForm = () => {
    if (salvandoForm) return;
    setModalFormAberto(false);
    setServicoEditando(null);
    setFormErro("");
  };

  const handleSalvar = async (e) => {
    e.preventDefault();
    setFormErro("");

    const nomeLimpo = form.nome.trim();
    const descricaoLimpa = form.descricao.trim();
    const valorNum = Number(String(form.valorServico).replace(",", "."));

    if (!nomeLimpo) {
      setFormErro("Informe o nome do serviço.");
      return;
    }

    if (!descricaoLimpa) {
      setFormErro("Informe a descrição do serviço.");
      return;
    }

    if (Number.isNaN(valorNum) || valorNum <= 0) {
      setFormErro("Informe um valor maior que zero para o serviço.");
      return;
    }

    const payload = {
      nome: nomeLimpo,
      descricao: descricaoLimpa,
      valorServico: valorNum,
    };

    setSalvandoForm(true);
    try {
      if (servicoEditando) {
        await api.put(`/servicos/${servicoEditando.id}`, payload);
        setFeedback({
          type: "success",
          message: `Serviço "${nomeLimpo}" atualizado com sucesso.`,
        });
      } else {
        const response = await api.post("/servicos", payload);
        const criado = response.data;
        if (criado?.id != null) {
          setStatusLocalPorId((prev) => ({ ...prev, [criado.id]: true }));
        }
        setFeedback({
          type: "success",
          message: `Serviço "${criado?.nome ?? nomeLimpo}" cadastrado com sucesso.`,
        });
      }

      setModalFormAberto(false);
      setServicoEditando(null);
      await carregarServicos();
    } catch (error) {
      setFormErro(
        extractErrorMessage(
          error,
          "Não foi possível salvar o serviço. Verifique os dados informados."
        )
      );
    } finally {
      setSalvandoForm(false);
    }
  };

  const abrirModalExclusao = (servico) => {
    setExclusaoErro("");
    setServicoExcluindo(servico);
  };

  const fecharModalExclusao = () => {
    if (excluindo) return;
    setServicoExcluindo(null);
    setExclusaoErro("");
  };

  const handleConfirmarExclusao = async () => {
    if (!servicoExcluindo) return;
    setExcluindo(true);
    setExclusaoErro("");

    const idExcluido = servicoExcluindo.id;
    const nomeExcluido = servicoExcluindo.nome;
    try {
      await api.delete(`/servicos/${idExcluido}`);
      setStatusLocalPorId((prev) => ({ ...prev, [idExcluido]: false }));
      setServicoExcluindo(null);
      setFeedback({
        type: "success",
        message: `Serviço "${nomeExcluido}" desativado com sucesso.`,
        undoServiceId: idExcluido,
      });
      await carregarServicos();
    } catch (error) {
      setExclusaoErro(
        extractErrorMessage(error, "Não foi possível desativar o serviço.")
      );
    } finally {
      setExcluindo(false);
    }
  };

  const handleReativar = async (servicoId, servicoNome) => {
    setReativandoId(servicoId);
    try {
      await api.put(`/servicos/${servicoId}/reativar`);
      setStatusLocalPorId((prev) => ({ ...prev, [servicoId]: true }));
      setFeedback({
        type: "success",
        message: servicoNome
          ? `Serviço "${servicoNome}" reativado com sucesso.`
          : `Serviço #${servicoId} reativado com sucesso.`,
      });
      await carregarServicos();
    } catch (error) {
      setFeedback({
        type: "error",
        message: extractErrorMessage(
          error,
          `Não foi possível reativar o serviço #${servicoId}.`
        ),
      });
    } finally {
      setReativandoId(null);
    }
  };

  return (
    <section className="page-section servicos">
      <div className="servicos__toolbar">
        <button
          type="button"
          className="servicos__btn servicos__btn--primary"
          onClick={abrirModalNovo}
        >
          <PlusIcon width={16} height={16} />
          <span>Novo serviço</span>
        </button>

        <button
          type="button"
          className="servicos__btn servicos__btn--ghost"
          onClick={carregarServicos}
          disabled={carregando}
        >
          <RefreshIcon
            width={16}
            height={16}
            className={carregando ? "servicos__spin" : ""}
          />
          <span>Atualizar</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`servicos__alert ${
            feedback.type === "success"
              ? "servicos__alert--success"
              : "servicos__alert--error"
          }`}
          role="status"
        >
          <div className="servicos__alert-content">
            {feedback.type === "success" ? (
              <CheckCircleIcon width={18} height={18} />
            ) : (
              <AlertCircleIcon width={18} height={18} />
            )}
            <span>{feedback.message}</span>
          </div>

          <div className="servicos__alert-actions">
            {feedback.undoServiceId && (
              <button
                type="button"
                className="servicos__alert-btn"
                onClick={() => handleReativar(feedback.undoServiceId)}
                disabled={reativandoId === feedback.undoServiceId}
              >
                Reativar
              </button>
            )}
            <button
              type="button"
              className="servicos__alert-close"
              onClick={() => setFeedback(null)}
              aria-label="Fechar aviso"
            >
              <CloseIcon width={16} height={16} />
            </button>
          </div>
        </div>
      )}

      {erroCarregamento && (
        <div className="servicos__alert servicos__alert--error" role="alert">
          <div className="servicos__alert-content">
            <AlertCircleIcon width={18} height={18} />
            <span>{erroCarregamento}</span>
          </div>
          <button
            type="button"
            className="servicos__alert-btn"
            onClick={carregarServicos}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <div className="servicos__kpi-grid">
        <article className="surface-card surface-card--compact servicos__kpi-card">
          <span className="servicos__kpi-label">Total de serviços</span>
          <strong className="servicos__kpi-value">
            {carregando ? "—" : resumo.total}
          </strong>
          <span className="servicos__kpi-hint">Serviços cadastrados</span>
        </article>

        <article className="surface-card surface-card--compact servicos__kpi-card">
          <span className="servicos__kpi-label">Serviços ativos</span>
          <strong className="servicos__kpi-value servicos__kpi-value--green">
            {carregando ? "—" : resumo.ativos}
          </strong>
          <span className="servicos__kpi-hint">Disponíveis para reservas</span>
        </article>

        <article className="surface-card surface-card--compact servicos__kpi-card">
          <span className="servicos__kpi-label">Serviços inativos</span>
          <strong className="servicos__kpi-value servicos__kpi-value--slate">
            {carregando ? "—" : resumo.inativos}
          </strong>
          <span className="servicos__kpi-hint">Desativados logicamente</span>
        </article>
      </div>

      <article className="surface-card">
        <div className="servicos__card-header">
          <div>
            <h2 className="page-card-title">Catálogo de serviços</h2>
            <p className="servicos__card-subtitle">
              Gerencie os serviços adicionais oferecidos aos hóspedes da pousada
            </p>
          </div>

          <div className="servicos__filters">
            <input
              type="search"
              className="servicos__search-input"
              placeholder="Buscar por nome ou descrição..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar serviço"
            />

            <select
              className="servicos__select"
              value={filtroSituacao}
              onChange={(e) => setFiltroSituacao(e.target.value)}
              aria-label="Filtrar por situação"
            >
              <option value="">Todas as situações</option>
              <option value="ATIVO">Ativos</option>
              <option value="INATIVO">Inativos</option>
            </select>
          </div>
        </div>

        {carregando ? (
          <p className="servicos__empty">Carregando serviços...</p>
        ) : servicosFiltrados.length === 0 ? (
          <p className="servicos__empty">
            Nenhum serviço encontrado para os filtros informados.
          </p>
        ) : (
          <div className="servicos__table-wrap">
            <table className="servicos__table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nome</th>
                  <th>Descrição</th>
                  <th>Valor</th>
                  <th>Situação</th>
                  <th className="servicos__col-actions">Ações</th>
                </tr>
              </thead>
              <tbody>
                {servicosFiltrados.map((servico) => (
                  <tr
                    key={servico.id}
                    className={!servico.ativo ? "servicos__row--inactive" : ""}
                  >
                    <td className="servicos__cell-id">#{servico.id}</td>
                    <td className="servicos__cell-name">
                      {servico.nome || "—"}
                    </td>
                    <td className="servicos__cell-desc">
                      {servico.descricao || "—"}
                    </td>
                    <td className="servicos__cell-currency">
                      {formatCurrency(servico.valorServico)}
                    </td>
                    <td>
                      <span
                        className={`servicos__status-badge ${
                          servico.ativo
                            ? "servicos__status-badge--green"
                            : "servicos__status-badge--slate"
                        }`}
                      >
                        {servico.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="servicos__col-actions">
                      <div className="servicos__row-actions">
                        <button
                          type="button"
                          className="servicos__icon-btn"
                          onClick={() => abrirModalEditar(servico)}
                          title="Editar serviço"
                          aria-label={`Editar serviço ${servico.nome}`}
                        >
                          <EditIcon width={16} height={16} />
                        </button>

                        {servico.ativo ? (
                          <button
                            type="button"
                            className="servicos__icon-btn servicos__icon-btn--danger"
                            onClick={() => abrirModalExclusao(servico)}
                            title="Desativar serviço"
                            aria-label={`Desativar serviço ${servico.nome}`}
                          >
                            <TrashIcon width={16} height={16} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="servicos__reactivate-btn"
                            onClick={() =>
                              handleReativar(servico.id, servico.nome)
                            }
                            disabled={reativandoId === servico.id}
                          >
                            {reativandoId === servico.id
                              ? "Reativando..."
                              : "Reativar"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>

      {modalFormAberto && (
        <div
          className="servicos__modal-backdrop"
          onClick={fecharModalForm}
          role="presentation"
        >
          <div
            className="servicos__modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-servico-titulo"
          >
            <div className="servicos__modal-header">
              <div>
                <h3
                  id="modal-servico-titulo"
                  className="servicos__modal-title"
                >
                  {servicoEditando
                    ? `Editar serviço #${servicoEditando.id}`
                    : "Novo serviço"}
                </h3>
                <p className="servicos__modal-subtitle">
                  {servicoEditando
                    ? "Atualize as informações e o valor do serviço."
                    : "Cadastre um novo serviço adicional para a pousada."}
                </p>
              </div>
              <button
                type="button"
                className="servicos__modal-close"
                onClick={fecharModalForm}
                aria-label="Fechar modal"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <form onSubmit={handleSalvar} className="servicos__form">
              {formErro && (
                <div
                  className="servicos__alert servicos__alert--error"
                  role="alert"
                >
                  <div className="servicos__alert-content">
                    <AlertCircleIcon width={18} height={18} />
                    <span>{formErro}</span>
                  </div>
                </div>
              )}

              <div className="servicos__field">
                <label htmlFor="servico-nome">Nome</label>
                <input
                  id="servico-nome"
                  type="text"
                  placeholder="Ex.: Café da manhã no quarto"
                  value={form.nome}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, nome: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="servicos__field">
                <label htmlFor="servico-descricao">Descrição</label>
                <textarea
                  id="servico-descricao"
                  rows={3}
                  placeholder="Descreva o que está incluso no serviço"
                  value={form.descricao}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, descricao: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="servicos__field">
                <label htmlFor="servico-valor">Valor (R$)</label>
                <input
                  id="servico-valor"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0,00"
                  value={form.valorServico}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      valorServico: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="servicos__modal-footer">
                <button
                  type="button"
                  className="servicos__btn servicos__btn--ghost"
                  onClick={fecharModalForm}
                  disabled={salvandoForm}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="servicos__btn servicos__btn--primary"
                  disabled={salvandoForm}
                >
                  {salvandoForm
                    ? "Salvando..."
                    : servicoEditando
                      ? "Salvar alterações"
                      : "Cadastrar serviço"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {servicoExcluindo && (
        <div
          className="servicos__modal-backdrop"
          onClick={fecharModalExclusao}
          role="presentation"
        >
          <div
            className="servicos__modal servicos__modal--sm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-servico-excluir-titulo"
          >
            <div className="servicos__modal-header">
              <div>
                <h3
                  id="modal-servico-excluir-titulo"
                  className="servicos__modal-title"
                >
                  Desativar serviço #{servicoExcluindo.id}
                </h3>
                <p className="servicos__modal-subtitle">
                  O serviço será marcado como inativo e poderá ser reativado
                  depois.
                </p>
              </div>
              <button
                type="button"
                className="servicos__modal-close"
                onClick={fecharModalExclusao}
                aria-label="Fechar modal"
              >
                <CloseIcon width={18} height={18} />
              </button>
            </div>

            <div className="servicos__form">
              {exclusaoErro && (
                <div
                  className="servicos__alert servicos__alert--error"
                  role="alert"
                >
                  <div className="servicos__alert-content">
                    <AlertCircleIcon width={18} height={18} />
                    <span>{exclusaoErro}</span>
                  </div>
                </div>
              )}

              <p className="servicos__confirm-text">
                Confirma a desativação do serviço{" "}
                <strong>{servicoExcluindo.nome}</strong> (
                {formatCurrency(servicoExcluindo.valorServico)})?
              </p>

              <div className="servicos__modal-footer">
                <button
                  type="button"
                  className="servicos__btn servicos__btn--ghost"
                  onClick={fecharModalExclusao}
                  disabled={excluindo}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="servicos__btn servicos__btn--danger"
                  onClick={handleConfirmarExclusao}
                  disabled={excluindo}
                >
                  {excluindo ? "Desativando..." : "Desativar serviço"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Servicos;
