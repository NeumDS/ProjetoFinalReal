package com.example.demo.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import com.example.demo.entity.StatusFinanceiroReserva;

public record ReservaDTO(

    Long id,
    Long quartoId,
    Long hospedeId,
    List<PagamentoDTO> pagamentos,
    List<ReservaServicoDTO> servicos,
    BigDecimal valorDiaria,
    Integer diasTotais,
    LocalDate dataCheckIn,
    LocalDate dataCheckOut,
    BigDecimal valorTotal,
    BigDecimal valorPago,
    BigDecimal saldoRestante,
    StatusFinanceiroReserva statusFinanceiro

) {
    
}