
import { useEffect, useMemo, useState } from "react";
import { RefreshIcon } from "../../components/ui/Icons";
import api from "../../services/api";
import "./Hospedes.css";

function formatarCPF(valor) {
  const numeros = valor.replace(/\D/g, "").slice(0, 11);

  return numeros
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

function Hospedes() {
  const [hospedes, setHospedes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");

  const [busca, setBusca] = useState("");
  const [modalAberto, setModalAberto] = useState(false);
  const [hospedeEditando, setHospedeEditando] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState("");

  const [formulario, setFormulario] = useState({
    nome: "",
    idade: "",
    cpf: "",
  });

  async function carregarHospedes(mostrarCarregamento = true) {
    if (mostrarCarregamento) setCarregando(true);
    setErro("");

    try {
      const resposta = await api.get("/hospedes");
      setHospedes(resposta.data);
    } catch (error) {
      console.error("Erro ao carregar hóspedes:", error);
      setErro("Não foi possível carregar os hóspedes.");
    } finally {
      if (mostrarCarregamento) setCarregando(false);
    }
  }

  async function atualizarLista() {
    setAtualizando(true);
    try {
      await carregarHospedes(false);
    } finally {
      setAtualizando(false);
    }
  }

  useEffect(() => {
    carregarHospedes();
  }, []);

  const hospedesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const numerosBusca = termo.replace(/\D/g, "");

    if (!termo) return hospedes;

    return hospedes.filter((hospede) => {
      const nome = (hospede.nome ?? "").toLowerCase();
      const cpf = (hospede.cpf ?? "").replace(/\D/g, "");

      return (
        nome.includes(termo) ||
        cpf.includes(numerosBusca)
      );
    });
  }, [hospedes, busca]);

  function abrirCadastro() {
    setHospedeEditando(null);
    setFormulario({
      nome: "",
      idade: "",
      cpf: "",
    });
    setMensagem("");
    setModalAberto(true);
  }

  function abrirEdicao(hospede) {
    setHospedeEditando(hospede);
    setFormulario({
      nome: hospede.nome ?? "",
      idade: hospede.idade ?? "",
      cpf: formatarCPF(hospede.cpf ?? ""),
    });
    setMensagem("");
    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) return;

    setModalAberto(false);
    setHospedeEditando(null);
    setMensagem("");
  }

  function atualizarCampo(campo, valor) {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  }

  async function salvarHospede(event) {
    event.preventDefault();
    setMensagem("");

    const nome = formulario.nome.trim();
    const idade = Number(formulario.idade);
    const cpf = formulario.cpf.replace(/\D/g, "");

    if (!nome) {
      setMensagem("Informe o nome do hóspede.");
      return;
    }

    if (!Number.isInteger(idade) || idade <= 0 || idade > 120) {
      setMensagem("Informe uma idade válida.");
      return;
    }

    if (cpf.length !== 11) {
      setMensagem("Informe um CPF com 11 dígitos.");
      return;
    }

    const dados = {
      nome,
      idade,
      cpf,
    };

    setSalvando(true);

    try {
      if (hospedeEditando) {
        await api.put(`/hospedes/${hospedeEditando.id}`, dados);
      } else {
        await api.post("/hospedes", dados);
      }

      setModalAberto(false);
      setHospedeEditando(null);
      await carregarHospedes();
    } catch (error) {
      console.error("Erro ao salvar hóspede:", error);

      setMensagem(
        error.response?.data?.message ||
          "Não foi possível salvar o hóspede. Verifique os dados."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (carregando) {
    return (
      <section className="page-section">
        <div className="surface-card">
          <p className="hospedes-status">Carregando hóspedes...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="hospedes-page">
        <div className="hospedes-topo">
          <button
            className="hospedes-botao hospedes-botao--principal"
            onClick={abrirCadastro}
            type="button"
          >
            + Novo hóspede
          </button>

          <button
            className="hospedes-botao hospedes-botao--secundario"
            onClick={atualizarLista}
            disabled={atualizando}
            type="button"
          >
            <RefreshIcon className={atualizando ? "hospedes-spin" : ""} />
            {atualizando ? "Atualizando..." : "Atualizar"}
          </button>
        </div>

        {erro && (
          <div className="hospedes-alerta">
            {erro}
            <button onClick={() => setErro("")}>Fechar</button>
          </div>
        )}

        <div className="hospedes-resumo">
          <div className="hospedes-resumo-card">
            <span>Total de hóspedes cadastrados</span>
            <strong>{hospedes.length}</strong>
          </div>

          <div className="hospedes-resumo-card">
            <span>Resultados da busca</span>
            <strong>{hospedesFiltrados.length}</strong>
          </div>
        </div>

        <div className="surface-card hospedes-conteudo">
          <div className="hospedes-lista-header">
            <div>
              <h3 className="page-card-title">Lista de hóspedes</h3>
              <span className="hospedes-contagem">
                {hospedesFiltrados.length} hóspede(s)
              </span>
            </div>
          </div>

          <div className="hospedes-busca">
            <input
              type="text"
              placeholder="Buscar por nome ou CPF..."
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
          </div>

          {hospedesFiltrados.length === 0 ? (
            <div className="hospedes-vazio">
              <h3>Nenhum hóspede encontrado</h3>
              <p>
                {busca
                  ? "Tente alterar os termos da busca."
                  : "Cadastre o primeiro hóspede para começar."}
              </p>
            </div>
          ) : (
            <div className="hospedes-tabela-container">
              <table className="hospedes-tabela">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>CPF</th>
                    <th>Idade</th>
                    <th className="hospedes-coluna-acao">Ações</th>
                  </tr>
                </thead>

                <tbody>
                  {hospedesFiltrados.map((hospede) => (
                    <tr key={hospede.id}>
                      <td>
                        <strong>{hospede.nome}</strong>
                      </td>

                      <td>{formatarCPF(hospede.cpf ?? "")}</td>

                      <td>{hospede.idade} anos</td>

                      <td className="hospedes-coluna-acao">
                        <button
                          className="hospedes-botao hospedes-botao--secundario"
                          onClick={() => abrirEdicao(hospede)}
                        >
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modalAberto && (
        <div
          className="hospedes-modal-overlay"
          onClick={fecharModal}
        >
          <div
            className="hospedes-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="hospedes-modal-header">
              <div>
                <h2>
                  {hospedeEditando ? "Editar hóspede" : "Novo hóspede"}
                </h2>
                <p>Preencha os dados do hóspede.</p>
              </div>

              <button
                type="button"
                className="hospedes-modal-fechar"
                onClick={fecharModal}
              >
                ×
              </button>
            </div>

            <form onSubmit={salvarHospede}>
              <div className="hospedes-formulario">
                <label>
                  Nome completo
                  <input
                    type="text"
                    value={formulario.nome}
                    onChange={(event) =>
                      atualizarCampo("nome", event.target.value)
                    }
                    placeholder="Digite o nome completo"
                    maxLength={150}
                    required
                  />
                </label>

                <label>
                  CPF
                  <input
                    type="text"
                    value={formulario.cpf}
                    onChange={(event) =>
                      atualizarCampo(
                        "cpf",
                        formatarCPF(event.target.value)
                      )
                    }
                    placeholder="000.000.000-00"
                    inputMode="numeric"
                    maxLength={14}
                    required
                  />
                </label>

                <label>
                  Idade
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={formulario.idade}
                    onChange={(event) =>
                      atualizarCampo("idade", event.target.value)
                    }
                    placeholder="Digite a idade"
                    required
                  />
                </label>
              </div>

              {mensagem && (
                <div className="hospedes-alerta hospedes-alerta--modal">
                  {mensagem}
                </div>
              )}

              <div className="hospedes-modal-acoes">
                <button
                  type="button"
                  className="hospedes-botao hospedes-botao--secundario"
                  onClick={fecharModal}
                  disabled={salvando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="hospedes-botao hospedes-botao--principal"
                  disabled={salvando}
                >
                  {salvando
                    ? "Salvando..."
                    : hospedeEditando
                      ? "Salvar alterações"
                      : "Cadastrar hóspede"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Hospedes;
