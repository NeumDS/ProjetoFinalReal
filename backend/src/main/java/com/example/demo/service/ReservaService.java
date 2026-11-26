package com.example.demo.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

import org.springframework.stereotype.Service;

import com.example.demo.dto.ReservaDTO;
import com.example.demo.entity.Reserva;
import com.example.demo.entity.StatusQuarto;
import com.example.demo.entity.Quarto;
import com.example.demo.entity.Hospede;
import com.example.demo.mapper.ReservaMapper;
import com.example.demo.repository.ReservaRepository;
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

    public List<ReservaDTO> listar() {
        return reservaMapper.toDtoList(reservaRepository.findByAtivoTrue());
    }

    public ReservaDTO buscarPorId(Long id) {
        Reserva reserva = reservaRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Reserva não encontrada"));

        return reservaMapper.toDto(reserva);
    }

    private Integer validarReserva(Long quartoId, Long reservaId, LocalDate entrada, LocalDate saida) {

        if (entrada == null || saida == null) {
                throw new RuntimeException("As datas de entrada e saída são obrigatórias");     
        }

        if (!saida.isAfter(entrada)) {
                throw new RuntimeException("A data de saída deve ser posterior à entrada");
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

    public ReservaDTO cadastrar(ReservaDTO dto) {
        Quarto quarto = quartoRepository.findById(dto.quartoId())
                .orElseThrow(() -> new RuntimeException("Quarto não encontrado"));

        Hospede hospede = hospedeRepository.findById(dto.hospedeId())
                .orElseThrow(() -> new RuntimeException("Hóspede não encontrado"));

        Reserva reserva = reservaMapper.toEntity(dto, quarto, hospede);
        reserva.setAtivo(true);
        quarto.setStatus(StatusQuarto.OCUPADO);
        quartoRepository.save(quarto);

        return reservaMapper.toDto(reservaRepository.save(reserva));
    }

    public ReservaDTO atualizar(Long id, ReservaDTO dto) {
    Reserva reserva = reservaRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Reserva não encontrada"));

    Quarto quartoAntigo = reserva.getQuarto();

    Quarto quartoNovo = quartoRepository.findById(dto.quartoId())
            .orElseThrow(() -> new RuntimeException("Quarto não encontrado"));

    Hospede hospede = hospedeRepository.findById(dto.hospedeId())
            .orElseThrow(() -> new RuntimeException("Hóspede não encontrado"));

    if (!quartoAntigo.getId().equals(quartoNovo.getId())) {

        boolean outraReservaAtiva = reservaRepository
                .existsByQuartoIdAndAtivoTrueAndIdNot(quartoAntigo.getId(), id);

        if (!outraReservaAtiva && quartoAntigo.getStatus() != StatusQuarto.MANUTENCAO) {
            quartoAntigo.setStatus(StatusQuarto.DISPONIVEL);
            quartoRepository.save(quartoAntigo);
        }

        quartoNovo.setStatus(StatusQuarto.OCUPADO);
        quartoRepository.save(quartoNovo);
    }

    reserva.setQuarto(quartoNovo);
    reserva.setHospede(hospede);
    reserva.setValorDiaria(dto.valorDiaria());
    reserva.setDiasTotais(dto.diasTotais());

    return reservaMapper.toDto(reservaRepository.save(reserva));
}

   public void excluir(Long id) {
    Reserva reserva = reservaRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Reserva não encontrada"));

    Quarto quarto = reserva.getQuarto();

    reserva.setAtivo(false);
    reservaRepository.save(reserva);

    boolean outraReservaAtiva = reservaRepository
            .existsByQuartoIdAndAtivoTrueAndIdNot(quarto.getId(), id);

    if (!outraReservaAtiva && quarto.getStatus() != StatusQuarto.MANUTENCAO) {
        quarto.setStatus(StatusQuarto.DISPONIVEL);
        quartoRepository.save(quarto);
    }
}
}