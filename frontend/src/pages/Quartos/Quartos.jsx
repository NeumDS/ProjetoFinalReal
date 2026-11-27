
import { useEffect, useMemo, useState } from "react";
import { RefreshIcon } from "../../components/ui/Icons";
import api from "../../services/api";
import "./Quartos.css";

const statusLabels = {
  DISPONIVEL: "Disponível",
  OCUPADO: "Ocupado",
  MANUTENCAO: "Em manutenção",
};

function formatarValor(valor) {
  return Number(valor ?? 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function Quartos() {
  const [atualizando, setAtualizando] = useState(false);
  const [quartos, setQuartos] = useState([]);
  const [tiposQuarto, setTiposQuarto] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [filtroAtivo, setFiltroAtivo] = useState("ATIVOS");

  const [modalAberto, setModalAberto] = useState(false);
  const [quartoEditando, setQuartoEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const [formulario, setFormulario] = useState({
    numero: "",
    tipoQuartoID: "",
    status: "DISPONIVEL",
  });

  async function carregarDados(mostrarCarregamento = true) {
  if (mostrarCarregamento) setCarregando(true);
  setErro("");

  try {
    const [respostaQuartos, respostaTipos] = await Promise.all([
      api.get("/quartos"),
      api.get("/tipos-quarto"),
    ]);

    setQuartos(respostaQuartos.data);
    setTiposQuarto(respostaTipos.data);
  } catch (error) {
    console.error("Erro ao carregar quartos:", error);
    setErro("Não foi possível carregar os quartos e os tipos de quarto.");
  } finally {
    if (mostrarCarregamento) setCarregando(false);
  }
}

    async function atualizarLista() {
  setAtualizando(true);
  await carregarDados(false);
  setAtualizando(false);
}

  useEffect(() => {
    carregarDados();
  }, []);

  const quartosFiltrados = useMemo(() => {
    return quartos.filter((quarto) => {
      const tipo = tiposQuarto.find(
        (item) => item.id === quarto.tipoQuartoID
      );

      const correspondeBusca =
        String(quarto.numero).includes(busca.trim()) ||
        (tipo?.nome ?? "").toLowerCase().includes(busca.toLowerCase());

      const correspondeStatus =
        filtroStatus === "TODOS" || quarto.status === filtroStatus;

      const correspondeAtivo =
        filtroAtivo === "TODOS" ||
        (filtroAtivo === "ATIVOS" && quarto.ativo !== false) ||
        (filtroAtivo === "INATIVOS" && quarto.ativo === false);

      return correspondeBusca && correspondeStatus && correspondeAtivo;
    });
  }, [quartos, tiposQuarto, busca, filtroStatus, filtroAtivo]);

  const totalAtivos = quartos.filter((quarto) => quarto.ativo !== false).length;
  const totalDisponiveis = quartos.filter(
    (quarto) => quarto.ativo !== false && quarto.status === "DISPONIVEL"
  ).length;
  const totalOcupados = quartos.filter(
    (quarto) => quarto.ativo !== false && quarto.status === "OCUPADO"
  ).length;
  const totalManutencao = quartos.filter(
    (quarto) => quarto.ativo !== false && quarto.status === "MANUTENCAO"
  ).length;

  function abrirCadastro() {
    setQuartoEditando(null);
    setFormulario({
      numero: "",
      tipoQuartoID: tiposQuarto[0]?.id ?? "",
      status: "DISPONIVEL",
    });
    setMensagem("");
    setModalAberto(true);
  }

  function abrirEdicao(quarto) {
    setQuartoEditando(quarto);
    setFormulario({
      numero: quarto.numero,
      tipoQuartoID: quarto.tipoQuartoID,
      status:
        quarto.status === "MANUTENCAO" ? "MANUTENCAO" : "DISPONIVEL",
    });
    setMensagem("");
    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) return;

    setModalAberto(false);
    setQuartoEditando(null);
  }

  function atualizarFormulario(campo, valor) {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  async function salvarQuarto(event) {
    event.preventDefault();
    setMensagem("");

    const numero = Number(formulario.numero);
    const tipoQuartoID = Number(formulario.tipoQuartoID);

    if (!Number.isInteger(numero) || numero <= 0) {
      setMensagem("Informe um número de quarto válido.");
      return;
    }

    if (!tipoQuartoID) {
      setMensagem("Selecione um tipo de quarto.");
      return;
    }

    const dados = {
      numero,
      tipoQuartoID,
      status: formulario.status,
    };

    setSalvando(true);

    try {
      if (quartoEditando) {
        await api.put(`/quartos/${quartoEditando.id}`, dados);
      } else {
        await api.post("/quartos", dados);
      }

      setModalAberto(false);
      setQuartoEditando(null);
      await carregarDados();
    } catch (error) {
      console.error("Erro ao salvar quarto:", error);
      setMensagem(
        error.response?.data?.message ||
          "Não foi possível salvar o quarto. Verifique os dados."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function excluirQuarto(quarto) {
    const confirmar = window.confirm(
      `Deseja realmente desativar o quarto ${quarto.numero}?`
    );

    if (!confirmar) return;

    try {
      await api.delete(`/quartos/${quarto.id}`);
      await carregarDados();
    } catch (error) {
      console.error("Erro ao desativar quarto:", error);
      setErro("Não foi possível desativar o quarto.");
    }
  }

  async function reativarQuarto(quarto) {
    const confirmar = window.confirm(
      `Deseja reativar o quarto ${quarto.numero}?`
    );

    if (!confirmar) return;

    try {
      await api.put(`/quartos/${quarto.id}/reativar`);
      await carregarDados();
    } catch (error) {
      console.error("Erro ao reativar quarto:", error);
      setErro("Não foi possível reativar o quarto.");
    }
  }

  if (carregando) {
    return (
      <section className="page-section">
        <div className="surface-card">
          <p className="quartos-status">Carregando quartos...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section quartos-page">
      <div className="quartos-topo">
        <div className="quartos-acoes-topo">
          <button
            className="quartos-botao quartos-botao--principal"
            onClick={abrirCadastro}
            type="button"
          >
            + Novo quarto
          </button>

          <button
            className="quartos-botao quartos-botao--secundario"
            onClick={atualizarLista}
            disabled={atualizando}
            type="button"
          >
            <RefreshIcon className={atualizando ? "quartos-spin" : ""} />
            {atualizando ? "Atualizando..." : "Atualizar"}
          </button>
        </div>
      </div>

      {erro && (
        <div className="quartos-alerta">
          {erro}
          <button onClick={() => setErro("")}>Fechar</button>
        </div>
      )}

      <div className="quartos-indicadores">
        <div className="quartos-indicador">
          <span>Total ativos</span>
          <strong>{totalAtivos}</strong>
        </div>

        <div className="quartos-indicador">
          <span>Disponíveis</span>
          <strong>{totalDisponiveis}</strong>
        </div>

        <div className="quartos-indicador">
          <span>Ocupados</span>
          <strong>{totalOcupados}</strong>
        </div>

        <div className="quartos-indicador">
          <span>Em manutenção</span>
          <strong>{totalManutencao}</strong>
        </div>
      </div>

      <div className="surface-card quartos-conteudo">
        <div className="quartos-header">
          <div>
            <h3 className="page-card-title">Quartos cadastrados</h3>
            <span className="quartos-count">
              {quartosFiltrados.length} resultado(s)
            </span>
          </div>
        </div>

        <div className="quartos-filtros">
          <input
            type="text"
            placeholder="Buscar por número ou tipo..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
          />

          <select
            value={filtroStatus}
            onChange={(event) => setFiltroStatus(event.target.value)}
          >
            <option value="TODOS">Todos os status</option>
            <option value="DISPONIVEL">Disponíveis</option>
            <option value="OCUPADO">Ocupados</option>
            <option value="MANUTENCAO">Em manutenção</option>
          </select>

          <select
            value={filtroAtivo}
            onChange={(event) => setFiltroAtivo(event.target.value)}
          >
            <option value="ATIVOS">Ativos</option>
            <option value="INATIVOS">Desativados</option>
            <option value="TODOS">Todos</option>
          </select>
        </div>

        {quartosFiltrados.length === 0 ? (
          <div className="quartos-vazio">
            <h3>Nenhum quarto encontrado</h3>
            <p>Altere os filtros ou cadastre um novo quarto.</p>
          </div>
        ) : (
          <div className="quartos-lista">
            {quartosFiltrados.map((quarto) => {
              const tipo = tiposQuarto.find(
                (item) => item.id === quarto.tipoQuartoID
              );

              const ativo = quarto.ativo !== false;

              return (
                <article
                  className={`quarto-card ${!ativo ? "quarto-card--inativo" : ""}`}
                  key={quarto.id}
                >
                  <div className="quarto-card-topo">
                    <div>
                      <span className="quarto-identificacao">Quarto</span>
                      <h3>{quarto.numero}</h3>
                    </div>

                    <span
                      className={`quarto-status-badge quarto-status-badge--${String(
                        quarto.status
                      ).toLowerCase()}`}
                    >
                      {statusLabels[quarto.status] ?? quarto.status}
                    </span>
                  </div>

                  <div className="quarto-card-detalhes">
                    <div>
                      <span>Tipo</span>
                      <strong>{tipo?.nome ?? "Tipo não encontrado"}</strong>
                    </div>

                    <div>
                      <span>Capacidade</span>
                      <strong>
                        {tipo?.capacidade
                          ? `${tipo.capacidade} pessoa(s)`
                          : "Não informado"}
                      </strong>
                    </div>

                    <div>
                      <span>Diária</span>
                      <strong>
                        {tipo
                          ? formatarValor(tipo.valorDiaria)
                          : "Não informado"}
                      </strong>
                    </div>
                  </div>

                  {!ativo && (
                    <span className="quarto-inativo-aviso">
                      Quarto desativado
                    </span>
                  )}

                  <div className="quarto-card-acoes">
                    {ativo ? (
                      <>
                        <button
                          className="quartos-botao quartos-botao--secundario"
                          onClick={() => abrirEdicao(quarto)}
                        >
                          Editar
                        </button>

                        <button
                          className="quartos-botao quartos-botao--perigo"
                          onClick={() => excluirQuarto(quarto)}
                        >
                          Desativar
                        </button>
                      </>
                    ) : (
                      <button
                        className="quartos-botao quartos-botao--reativar"
                        onClick={() => reativarQuarto(quarto)}
                      >
                        Reativar quarto
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {modalAberto && (
        <div className="quartos-modal-overlay" onClick={fecharModal}>
          <div
            className="quartos-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="quartos-modal-header">
              <div>
                <h2>{quartoEditando ? "Editar quarto" : "Novo quarto"}</h2>
                <p>Preencha as informações do quarto.</p>
              </div>

              <button
                className="quartos-modal-fechar"
                onClick={fecharModal}
                type="button"
              >
                ×
              </button>
            </div>

            <form onSubmit={salvarQuarto}>
              <div className="quartos-formulario">
                <label>
                  Número do quarto
                  <input
                    type="number"
                    min="1"
                    value={formulario.numero}
                    onChange={(event) =>
                      atualizarFormulario("numero", event.target.value)
                    }
                    placeholder="Ex.: 101"
                    required
                  />
                </label>

                <label>
                  Tipo de quarto
                  <select
                    value={formulario.tipoQuartoID}
                    onChange={(event) =>
                      atualizarFormulario("tipoQuartoID", event.target.value)
                    }
                    required
                  >
                    <option value="">Selecione um tipo</option>
                    {tiposQuarto.map((tipo) => (
                      <option key={tipo.id} value={tipo.id}>
                        {tipo.nome} — {formatarValor(tipo.valorDiaria)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Status
                  <select
                    value={formulario.status}
                    onChange={(event) =>
                      atualizarFormulario("status", event.target.value)
                    }
                  >
                    <option value="DISPONIVEL">Disponível</option>
                    <option value="MANUTENCAO">Em manutenção</option>
                  </select>
                  <small>
                    O status de ocupação é atualizado automaticamente pelo
                    sistema conforme as reservas.
                  </small>
                </label>
              </div>

              {mensagem && (
                <div className="quartos-alerta quartos-alerta--modal">
                  {mensagem}
                </div>
              )}

              <div className="quartos-modal-acoes">
                <button
                  type="button"
                  className="quartos-botao quartos-botao--secundario"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="quartos-botao quartos-botao--principal"
                  disabled={salvando || tiposQuarto.length === 0}
                >
                  {salvando
                    ? "Salvando..."
                    : quartoEditando
                      ? "Salvar alterações"
                      : "Cadastrar quarto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Quartos;
