package com.example.demo.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.stereotype.Service;

import com.example.demo.dto.PagamentoDTO;
import com.example.demo.dto.ReservaDTO;
import com.example.demo.dto.ReservaServicoDTO;
import com.example.demo.entity.Reserva;
import com.example.demo.entity.StatusQuarto;
import com.example.demo.entity.Quarto;
import com.example.demo.entity.Hospede;
import com.example.demo.mapper.PagamentoMapper;
import com.example.demo.mapper.ReservaMapper;
import com.example.demo.mapper.ReservaServicoMapper;
import com.example.demo.repository.PagamentoRepository;
import com.example.demo.repository.ReservaRepository;
import com.example.demo.repository.ReservaServicoRepository;

import jakarta.transaction.Transactional;

import com.example.demo.repository.QuartoRepository;
import com.example.demo.repository.HospedeRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ReservaService {

    private final ReservaRepository reservaRepository;
    private final QuartoRepository quartoRepository;
    private final HospedeRepository hospedeRepository;
    private final ReservaMapper reservaMapper;
    private final PagamentoRepository pagamentoRepository;
    private final PagamentoMapper pagamentoMapper;
    private final ReservaServicoRepository reservaServicoRepository;
    private final ReservaServicoMapper reservaServicoMapper;
    private final ReservaFinanceiroService reservaFinanceiroService;

    private ReservaDTO montarReservaDto(Reserva reserva) {
        List<PagamentoDTO> pagamentos = pagamentoMapper.toDtoList(
                pagamentoRepository.findByReservaIdAndAtivoTrue(reserva.getId())
        );
        List<ReservaServicoDTO> servicos = reservaServicoMapper.toDtoList(
                reservaServicoRepository.findByReservaIdAndAtivoTrue(reserva.getId())
        );
        ReservaFinanceiroService.ResumoFinanceiro resumo = reservaFinanceiroService.calcularResumo(reserva);

        return reservaMapper.toDto(
                reserva,
                pagamentos,
                servicos,
                resumo.valorTotal(),
                resumo.valorPago(),
                resumo.saldoRestante(),
                resumo.statusFinanceiro()
        );
    }

    public List<ReservaDTO> listar() {
        return reservaRepository.findByAtivoTrue().stream()
                .map(this::montarReservaDto)
                .toList();
    }

    public ReservaDTO buscarPorId(Long id) {
        Reserva reserva = reservaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Reserva não encontrada"));

        return montarReservaDto(reserva);
    }

    private Integer validarReserva(Long quartoId, Long reservaId, LocalDate entrada, LocalDate saida) {

        if (entrada == null || saida == null) {
                throw new RuntimeException("As datas de entrada e saída são obrigatórias");     
        }

        if (!saida.isAfter(entrada)) {
                throw new RuntimeException("A data de saída deve ser posterior à entrada");
        }

        Quarto quarto = quartoRepository.findById(quartoId)
                .orElseThrow(() -> new RuntimeException("Quarto não encontrado"));

        if (Boolean.FALSE.equals(quarto.getAtivo())) {
                throw new RuntimeException("Não é possivel reservar um quarto inativo");
        }

        if (quarto.getStatus() == StatusQuarto.MANUTENCAO) {
                throw new RuntimeException("Não é possivel reservar um quarto em manunteção");
        }
        long dias = ChronoUnit.DAYS.between(entrada, saida);

        DayOfWeek diaEntrada = entrada.getDayOfWeek();

        if ((diaEntrada == DayOfWeek.FRIDAY || diaEntrada == DayOfWeek.SATURDAY) && dias < 2) {
                throw new RuntimeException("Reservas com entrada na sexta ou sábado exigem no mínimo duas diárias");
        }

        boolean conflito; 

        if (reservaId == null) {
                conflito = reservaRepository
                                .existsByQuartoIdAndAtivoTrueAndDataCheckInLessThanAndDataCheckOutGreaterThan(
                                        quartoId, saida, entrada
                                );
        } else {
                conflito  = reservaRepository
                                .existsByQuartoIdAndAtivoTrueAndDataCheckInLessThanAndDataCheckOutGreaterThanAndIdNot(
                        quartoId, saida, entrada, reservaId
                                );
        }

        if (conflito) {
                throw new RuntimeException("O quarto já possui uma reserva nesse período");
        }

        return Math.toIntExact(dias);
    }

    private void atualizarStatusQuarto(Quarto quarto) {

        if (quarto.getStatus() == StatusQuarto.MANUTENCAO) {
                return;
        }

        LocalDate hoje = LocalDate.now();

        boolean ocupado = reservaRepository
                                .existsByQuartoIdAndAtivoTrueAndDataCheckInLessThanEqualAndDataCheckOutGreaterThan(
                        quarto.getId(), hoje, hoje
                                );

        quarto.setStatus(ocupado ? StatusQuarto.OCUPADO : StatusQuarto.DISPONIVEL);

        quartoRepository.save(quarto);
    }

    public ReservaDTO cadastrar(ReservaDTO dto) {
        Quarto quarto = quartoRepository.findById(dto.quartoId())
                .orElseThrow(() -> new RuntimeException("Quarto não encontrado"));

        Hospede hospede = hospedeRepository.findById(dto.hospedeId())
                .orElseThrow(() -> new RuntimeException("Hóspede não encontrado"));

       Integer diasTotais = validarReserva(
                quarto.getId(),
                null,
                dto.dataCheckIn(),
                dto.dataCheckOut()
        );

        Reserva reserva = reservaMapper.toEntity(dto, quarto, hospede);
        reserva.setAtivo(true);
        reserva.setDiasTotais(diasTotais);

        Reserva reservaSalva = reservaRepository.save(reserva);

        atualizarStatusQuarto(quarto); 
        
        return montarReservaDto(reservaSalva);
    }

    @Transactional 
    public ReservaDTO atualizar(Long id, ReservaDTO dto) {
    Reserva reserva = reservaRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Reserva não encontrada"));

    Quarto quartoAntigo = reserva.getQuarto();

    Quarto quartoNovo = quartoRepository.findById(dto.quartoId())
            .orElseThrow(() -> new RuntimeException("Quarto não encontrado"));

    Hospede hospede = hospedeRepository.findById(dto.hospedeId())
            .orElseThrow(() -> new RuntimeException("Hóspede não encontrado"));

    Integer diasTotais = validarReserva(
        quartoNovo.getId(),
        id,
        dto.dataCheckIn(),
        dto.dataCheckOut()
    );

    reserva.setQuarto(quartoNovo);
    reserva.setHospede(hospede);
    reserva.setValorDiaria(dto.valorDiaria());
    reserva.setDataCheckIn(dto.dataCheckIn());
    reserva.setDataCheckOut(dto.dataCheckOut());
    reserva.setDiasTotais(diasTotais);

    Reserva reservaAtualizada = reservaRepository.save(reserva);

    atualizarStatusQuarto(quartoAntigo);
    atualizarStatusQuarto(quartoNovo);

    return montarReservaDto(reservaAtualizada);
}

   public void excluir(Long id) {
    Reserva reserva = reservaRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Reserva não encontrada"));

        reserva.setAtivo(false);
        reservaRepository.save(reserva);
        atualizarStatusQuarto(reserva.getQuarto());
}
}