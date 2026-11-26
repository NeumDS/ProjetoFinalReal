package com.example.demo.mapper;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.stereotype.Component;

import com.example.demo.dto.PagamentoDTO;
import com.example.demo.dto.ReservaDTO;
import com.example.demo.dto.ReservaServicoDTO;
import com.example.demo.entity.Reserva;
import com.example.demo.entity.Quarto;
import com.example.demo.entity.Hospede;
import com.example.demo.entity.StatusFinanceiroReserva;

@Component
public class ReservaMapper {

    public Reserva toEntity(ReservaDTO dto, Quarto quarto, Hospede hospede) {
        return Reserva.builder()
                .id(dto.id())
                .quarto(quarto)
                .hospede(hospede)
                .pagamentos(null)
                .servicos(null)
                .valorDiaria(dto.valorDiaria())
                .diasTotais(dto.diasTotais())
                .dataCheckIn(dto.dataCheckIn())
                .dataCheckOut(dto.dataCheckOut())
                .build();
    }

    public ReservaDTO toDto(Reserva reserva) {
        return toDto(reserva, null, null, null, null, null, null);
    }

    public ReservaDTO toDto(
            Reserva reserva,
            List<PagamentoDTO> pagamentos,
            List<ReservaServicoDTO> servicos,
            BigDecimal valorTotal,
            BigDecimal valorPago,
            BigDecimal saldoRestante,
            StatusFinanceiroReserva statusFinanceiro) {

        return new ReservaDTO(
                reserva.getId(),
                reserva.getQuarto().getId(),
                reserva.getHospede().getId(),
                pagamentos,
                servicos,
                reserva.getValorDiaria(),
                reserva.getDiasTotais(),
                reserva.getDataCheckIn(),
                reserva.getDataCheckOut(),
                valorTotal,
                valorPago,
                saldoRestante,
                statusFinanceiro
        );
    }

    public List<ReservaDTO> toDtoList(List<Reserva> entities) {
        if (entities == null) return null;
        
        return entities.stream()
                .map(this::toDto)
                .toList();
    }
}