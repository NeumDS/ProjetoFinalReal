package com.example.demo.service;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.stereotype.Service;

import com.example.demo.entity.Pagamento;
import com.example.demo.entity.Reserva;
import com.example.demo.entity.ReservaServico;
import com.example.demo.entity.StatusFinanceiroReserva;
import com.example.demo.entity.StatusPagamento;
import com.example.demo.repository.PagamentoRepository;
import com.example.demo.repository.ReservaServicoRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReservaFinanceiroService {

    private final PagamentoRepository pagamentoRepository;
    private final ReservaServicoRepository reservaServicoRepository;

    public record ResumoFinanceiro(
        BigDecimal valorTotal,
        BigDecimal valorPago,
        BigDecimal saldoRestante,
        StatusFinanceiroReserva statusFinanceiro
    ) {
    }

    public BigDecimal calcularValorDiarias(Reserva reserva) {
        if (reserva == null || reserva.getDiasTotais() == null || reserva.getDiasTotais() <= 0) {
            return BigDecimal.ZERO;
        }

        BigDecimal valorDiaria = reserva.getValorDiaria();
        if (valorDiaria == null && reserva.getQuarto() != null && reserva.getQuarto().getTipoQuarto() != null) {
            valorDiaria = reserva.getQuarto().getTipoQuarto().getValorDiaria();
        }
        if (valorDiaria == null) {
            return BigDecimal.ZERO;
        }

        return valorDiaria.multiply(BigDecimal.valueOf(reserva.getDiasTotais()));
    }

    public BigDecimal calcularTotalServicos(Long reservaId) {
        if (reservaId == null) {
            return BigDecimal.ZERO;
        }

        List<ReservaServico> servicosAtivos = reservaServicoRepository.findByReservaIdAndAtivoTrue(reservaId);
        return servicosAtivos.stream()
            .map(servico -> {
                if (servico.getValorUnitario() == null || servico.getQuantidade() == null) {
                    return BigDecimal.ZERO;
                }
                return servico.getSubtotal();
            })
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal calcularValorTotal(Reserva reserva) {
        if (reserva == null) {
            return BigDecimal.ZERO;
        }

        return calcularValorDiarias(reserva).add(calcularTotalServicos(reserva.getId()));
    }

    public BigDecimal calcularValorPago(Long reservaId) {
        if (reservaId == null) {
            return BigDecimal.ZERO;
        }

        List<Pagamento> pagamentosAtivos = pagamentoRepository.findByReservaIdAndAtivoTrue(reservaId);
        return pagamentosAtivos.stream()
            .filter(pagamento -> pagamento.getStatusPagamento() == StatusPagamento.APROVADO)
            .map(Pagamento::getValor)
            .filter(valor -> valor != null)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal calcularSaldoRestante(BigDecimal valorTotal, BigDecimal valorPago) {
        BigDecimal total = valorTotal != null ? valorTotal : BigDecimal.ZERO;
        BigDecimal pago = valorPago != null ? valorPago : BigDecimal.ZERO;
        return total.subtract(pago).max(BigDecimal.ZERO);
    }

    public StatusFinanceiroReserva calcularStatusFinanceiro(BigDecimal valorTotal, BigDecimal valorPago) {
        BigDecimal total = valorTotal != null ? valorTotal : BigDecimal.ZERO;
        BigDecimal pago = valorPago != null ? valorPago : BigDecimal.ZERO;

        if (pago.compareTo(BigDecimal.ZERO) <= 0) {
            return StatusFinanceiroReserva.PENDENTE;
        }

        if (pago.compareTo(total) >= 0) {
            return StatusFinanceiroReserva.PAGA;
        }

        return StatusFinanceiroReserva.PARCIALMENTE_PAGA;
    }

    public ResumoFinanceiro calcularResumo(Reserva reserva) {
        BigDecimal valorTotal = calcularValorTotal(reserva);
        BigDecimal valorPago = calcularValorPago(reserva != null ? reserva.getId() : null);
        BigDecimal saldoRestante = calcularSaldoRestante(valorTotal, valorPago);
        StatusFinanceiroReserva statusFinanceiro = calcularStatusFinanceiro(valorTotal, valorPago);

        return new ResumoFinanceiro(valorTotal, valorPago, saldoRestante, statusFinanceiro);
    }
}
