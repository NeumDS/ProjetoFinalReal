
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
import "./TiposQuarto.css";

function TiposQuarto() {
  const [tipos, setTipos] = useState([]);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [modalAberto, setModalAberto] = useState(false);
  const [tipoEditando, setTipoEditando] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [form, setForm] = useState({
    nome: "",
    descricao: "",
    capacidade: "",
    valorDiaria: "",
  });

  const carregarTipos = useCallback(async () => {
    try {
      setCarregando(true);
      setErro("");

      const response = await api.get("/tipos-quarto");
      setTipos(response.data);
    } catch (error) {
      console.error("Erro ao carregar tipos de quarto:", error);
      setErro("Não foi possível carregar os tipos de quarto.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarTipos();
  }, [carregarTipos]);

  const tiposFiltrados = useMemo(() => {
    return tipos.filter((tipo) => {
      const termo = busca.toLowerCase().trim();

      const correspondeBusca =
        !termo ||
        tipo.nome?.toLowerCase().includes(termo) ||
        tipo.descricao?.toLowerCase().includes(termo);

      const correspondeStatus =
        filtroStatus === "TODOS" ||
        (filtroStatus === "ATIVOS" && tipo.ativo) ||
        (filtroStatus === "INATIVOS" && !tipo.ativo);

      return correspondeBusca && correspondeStatus;
    });
  }, [tipos, busca, filtroStatus]);

  const totalAtivos = tipos.filter((tipo) => tipo.ativo).length;
  const totalInativos = tipos.filter((tipo) => !tipo.ativo).length;

  function abrirCadastro() {
    setTipoEditando(null);
    setForm({
      nome: "",
      descricao: "",
      capacidade: "",
      valorDiaria: "",
    });
    setErro("");
    setModalAberto(true);
  }

  function abrirEdicao(tipo) {
    setTipoEditando(tipo);
    setForm({
      nome: tipo.nome || "",
      descricao: tipo.descricao || "",
      capacidade: String(tipo.capacidade ?? ""),
      valorDiaria: String(tipo.valorDiaria ?? "").replace(".", ","),
    });
    setErro("");
    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) return;
    setModalAberto(false);
    setTipoEditando(null);
  }

  function atualizarCampo(event) {
    const { name, value } = event.target;
    setForm((atual) => ({ ...atual, [name]: value }));
  }

  async function salvarTipo(event) {
    event.preventDefault();
    setErro("");

    const capacidade = Number(form.capacidade);
    const valorDiaria = Number(
      form.valorDiaria.trim().replace(/\./g, "").replace(",", ".")
    );

    if (!form.nome.trim()) {
      setErro("Informe o nome do tipo de quarto.");
      return;
    }

    if (!Number.isInteger(capacidade) || capacidade < 1) {
      setErro("Informe uma capacidade válida, de pelo menos 1 pessoa.");
      return;
    }

    if (!Number.isFinite(valorDiaria) || valorDiaria <= 0) {
      setErro("Informe um valor de diária válido.");
      return;
    }

    const payload = {
      nome: form.nome.trim(),
      descricao: form.descricao.trim(),
      capacidade,
      valorDiaria,
    };

    try {
      setSalvando(true);

      if (tipoEditando) {
        await api.put(`/tipos-quarto/${tipoEditando.id}`, payload);
      } else {
        await api.post("/tipos-quarto", payload);
      }

      setModalAberto(false);
      setTipoEditando(null);
      await carregarTipos();
    } catch (error) {
      console.error("Erro ao salvar tipo de quarto:", error);
      setErro(
        error.response?.data?.message ||
          "Não foi possível salvar o tipo de quarto."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function excluirTipo(tipo) {
    const confirmado = window.confirm(
      `Deseja realmente desativar o tipo "${tipo.nome}"?`
    );

    if (!confirmado) return;

    try {
      await api.delete(`/tipos-quarto/${tipo.id}`);
      await carregarTipos();
    } catch (error) {
      console.error("Erro ao desativar tipo:", error);
      window.alert(
        error.response?.data?.message ||
          "Não foi possível desativar este tipo de quarto."
      );
    }
  }

  async function reativarTipo(tipo) {
    const confirmado = window.confirm(
      `Deseja reativar o tipo "${tipo.nome}"?`
    );

    if (!confirmado) return;

    try {
      await api.put(`/tipos-quarto/${tipo.id}/reativar`);
      await carregarTipos();
    } catch (error) {
      console.error("Erro ao reativar tipo:", error);
      window.alert(
        error.response?.data?.message ||
          "Não foi possível reativar este tipo de quarto."
      );
    }
  }

  function formatarMoeda(valor) {
    return Number(valor || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  return (
    <section className="page-section tipos-quarto-page">
      <div className="tipos-quarto-header">
        <button
          className="tipos-quarto-add-button"
          onClick={abrirCadastro}
          type="button"
        >
          <PlusIcon />
          <span>Adicionar tipo</span>
        </button>

        <button
          className="tipos-quarto-refresh-button"
          onClick={carregarTipos}
          disabled={carregando}
          type="button"
        >
          <RefreshIcon className={carregando ? "tipos-quarto-spin" : ""} />
          <span>{carregando ? "Atualizando..." : "Atualizar"}</span>
        </button>
      </div>

      <div className="tipos-quarto-stats">
        <div className="tipos-quarto-stat-card">
          <span>Total de tipos</span>
          <strong>{tipos.length}</strong>
        </div>

        <div className="tipos-quarto-stat-card">
          <span>Tipos ativos</span>
          <strong>{totalAtivos}</strong>
        </div>

        <div className="tipos-quarto-stat-card">
          <span>Tipos inativos</span>
          <strong>{totalInativos}</strong>
        </div>
      </div>

      <div className="tipos-quarto-toolbar">
        <input
          type="text"
          placeholder="Buscar por nome ou descrição..."
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
        />

        <select
          value={filtroStatus}
          onChange={(event) => setFiltroStatus(event.target.value)}
        >
          <option value="TODOS">Todos os tipos</option>
          <option value="ATIVOS">Somente ativos</option>
          <option value="INATIVOS">Somente inativos</option>
        </select>

      </div>

      {erro && !modalAberto && (
        <div className="tipos-quarto-error">
          <AlertCircleIcon />
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="tipos-quarto-empty">Carregando tipos de quarto...</div>
      ) : tiposFiltrados.length === 0 ? (
        <div className="tipos-quarto-empty">
          <p>Nenhum tipo de quarto encontrado.</p>
          {busca && <span>Tente alterar os termos da busca.</span>}
        </div>
      ) : (
        <div className="tipos-quarto-grid">
          {tiposFiltrados.map((tipo) => (
            <article
              className={`tipo-quarto-card ${
                tipo.ativo ? "" : "tipo-quarto-inativo"
              }`}
              key={tipo.id}
            >
              <div className="tipo-quarto-card-top">
                <div>
                  <span className="tipo-quarto-label">Categoria</span>
                  <h3>{tipo.nome}</h3>
                </div>

                <span
                  className={`tipo-quarto-status ${
                    tipo.ativo ? "ativo" : "inativo"
                  }`}
                >
                  {tipo.ativo ? "Ativo" : "Inativo"}
                </span>
              </div>

              <p className="tipo-quarto-description">
                {tipo.descricao || "Sem descrição cadastrada."}
              </p>

              <div className="tipo-quarto-information">
                <div>
                  <span>Capacidade</span>
                  <strong>
                    {tipo.capacidade}{" "}
                    {tipo.capacidade === 1 ? "pessoa" : "pessoas"}
                  </strong>
                </div>

                <div>
                  <span>Valor da diária</span>
                  <strong>{formatarMoeda(tipo.valorDiaria)}</strong>
                </div>
              </div>

              <div className="tipo-quarto-actions">
                <button
                  className="tipo-quarto-edit-button"
                  onClick={() => abrirEdicao(tipo)}
                >
                  <EditIcon />
                  Editar
                </button>

                {tipo.ativo ? (
                  <button
                    className="tipo-quarto-delete-button"
                    onClick={() => excluirTipo(tipo)}
                  >
                    <TrashIcon />
                    Desativar
                  </button>
                ) : (
                  <button
                    className="tipo-quarto-reactivate-button"
                    onClick={() => reativarTipo(tipo)}
                  >
                    <RefreshIcon />
                    Reativar
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {modalAberto && (
        <div className="tipos-quarto-modal-overlay" onMouseDown={fecharModal}>
          <div
            className="tipos-quarto-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="tipos-quarto-modal-header">
              <div>
                <h2>{tipoEditando ? "Editar tipo" : "Novo tipo de quarto"}</h2>
                <p>
                  Preencha as informações da categoria de acomodação.
                </p>
              </div>

              <button
                className="tipos-quarto-close-button"
                onClick={fecharModal}
                disabled={salvando}
              >
                <CloseIcon />
              </button>
            </div>

            <form onSubmit={salvarTipo}>
              <div className="tipos-quarto-form-group">
                <label htmlFor="tipo-nome">Nome do tipo</label>
                <input
                  id="tipo-nome"
                  name="nome"
                  value={form.nome}
                  onChange={atualizarCampo}
                  placeholder="Ex.: Suíte luxo"
                  required
                />
              </div>

              <div className="tipos-quarto-form-group">
                <label htmlFor="tipo-descricao">Descrição</label>
                <textarea
                  id="tipo-descricao"
                  name="descricao"
                  value={form.descricao}
                  onChange={atualizarCampo}
                  placeholder="Descreva as características do quarto..."
                  rows={3}
                />
              </div>

              <div className="tipos-quarto-form-row">
                <div className="tipos-quarto-form-group">
                  <label htmlFor="tipo-capacidade">Capacidade</label>
                  <input
                    id="tipo-capacidade"
                    name="capacidade"
                    type="number"
                    min="1"
                    step="1"
                    value={form.capacidade}
                    onChange={atualizarCampo}
                    placeholder="Ex.: 2"
                    required
                  />
                </div>

                <div className="tipos-quarto-form-group">
                  <label htmlFor="tipo-valor">Valor da diária (R$)</label>
                  <input
                    id="tipo-valor"
                    name="valorDiaria"
                    type="text"
                    inputMode="decimal"
                    value={form.valorDiaria}
                    onChange={atualizarCampo}
                    placeholder="Ex.: 250,00"
                    required
                  />
                </div>
              </div>

              {erro && (
                <div className="tipos-quarto-error">
                  <AlertCircleIcon />
                  {erro}
                </div>
              )}

              <div className="tipos-quarto-modal-actions">
                <button
                  type="button"
                  className="tipos-quarto-cancel-button"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="tipos-quarto-save-button"
                  disabled={salvando}
                >
                  {salvando
                    ? "Salvando..."
                    : tipoEditando
                      ? "Salvar alterações"
                      : "Cadastrar tipo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default TiposQuarto;
