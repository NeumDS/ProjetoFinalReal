import { useEffect, useState } from "react";
import api from "../../services/api";
import "./Quartos.css";

function Quartos() {
    const [quartos, setQuartos] = useState([]);
    const [erro, setErro] = useState("");
    const [carregando, setCarregando] = useState(true);

    useEffect(() => {
        api.get("/quartos")
            .then((response) => {
                setQuartos(response.data);
            })
            .catch((error) => {
                console.error("Erro ao buscar quartos:", error);
                setErro("Não foi possível carregar os quartos.");
            })
            .finally(() => {
                setCarregando(false);
            });
    }, []);

    if (carregando) {
        return (
            <section className="page-section">
                <div className="surface-card">
                    <p className="quartos-status">Carregando quartos...</p>
                </div>
            </section>
        );
    }

    if (erro) {
        return (
            <section className="page-section">
                <div className="surface-card">
                    <p className="quartos-status quartos-status--error">{erro}</p>
                </div>
            </section>
        );
    }

    return (
        <section className="page-section">
            <div className="surface-card">
                <div className="quartos-header">
                    <h2 className="page-card-title">Quartos cadastrados</h2>
                    <span className="quartos-count">
                        {quartos.length} {quartos.length === 1 ? "registro" : "registros"}
                    </span>
                </div>

                {quartos.length === 0 ? (
                    <p className="quartos-status">Nenhum quarto cadastrado no momento.</p>
                ) : (
                    <div className="quartos-list">
                        {quartos.map((quarto, index) => (
                            <div className="quartos-item" key={quarto.id ?? index}>
                                <pre>{JSON.stringify(quarto, null, 2)}</pre>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}

export default Quartos;
