package com.example.demo.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.example.demo.dto.PagamentoDTO;
import com.example.demo.entity.FormaPagamento;
import com.example.demo.entity.Pagamento;
import com.example.demo.entity.Reserva;
import com.example.demo.entity.StatusPagamento;
import com.example.demo.mapper.PagamentoMapper;
import com.example.demo.repository.PagamentoRepository;
import com.example.demo.repository.ReservaRepository;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PagamentoService {

    private final PagamentoRepository pagamentoRepository;
    private final ReservaRepository reservaRepository;
    private final PagamentoMapper mapper;
    private final ReservaFinanceiroService reservaFinanceiroService;

    public List<PagamentoDTO> listar() {
        return mapper.toDtoList(pagamentoRepository.findByAtivoTrue());
    }

    public List<PagamentoDTO> listarPorReserva(Long reservaId) {
        reservaRepository.findById(reservaId)
            .orElseThrow(() -> new RuntimeException("Reserva não encontrada"));

        return mapper.toDtoList(pagamentoRepository.findByReservaIdAndAtivoTrue(reservaId));
    }

    @Transactional
    public PagamentoDTO cadastrar(PagamentoDTO requestDto) {
        Reserva reserva = buscarReservaAtiva(requestDto.reservaId());

        validarValor(requestDto.valor());
        validarFormaPagamento(requestDto.formaPagamento());

        StatusPagamento status = requestDto.statusPagamento() != null
            ? requestDto.statusPagamento()
            : StatusPagamento.APROVADO;

        if (status == StatusPagamento.APROVADO) {
            validarLimitePagamento(reserva, requestDto.valor(), null);
        }

        Pagamento pagamento = mapper.toEntity(requestDto, reserva);
        pagamento.setStatusPagamento(status);
        pagamento.setDataPagamento(LocalDateTime.now());

        Pagamento pagamentoSalvo = pagamentoRepository.save(pagamento);
        return mapper.toDto(pagamentoSalvo);
    }

    @Transactional
    public PagamentoDTO registrarPagamentoIntegral(Long reservaId, FormaPagamento formaPagamento) {
        validarFormaPagamento(formaPagamento);
        Reserva reserva = buscarReservaAtiva(reservaId);

        BigDecimal valorTotal = reservaFinanceiroService.calcularValorTotal(reserva);
        BigDecimal valorPago = reservaFinanceiroService.calcularValorPago(reservaId);
        BigDecimal saldoRestante = reservaFinanceiroService.calcularSaldoRestante(valorTotal, valorPago);

        if (saldoRestante.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("A reserva já está totalmente paga ou não possui saldo pendente");
        }

        Pagamento pagamento = Pagamento.builder()
            .valor(saldoRestante)
            .dataPagamento(LocalDateTime.now())
            .formaPagamento(formaPagamento)
            .statusPagamento(StatusPagamento.APROVADO)
            .reserva(reserva)
            .ativo(true)
            .build();

        return mapper.toDto(pagamentoRepository.save(pagamento));
    }

    public PagamentoDTO buscarPorId(Long id) {
        Pagamento pagamento = pagamentoRepository.findByIdAndAtivoTrue(id)
            .orElseThrow(() -> new RuntimeException("Pagamento não encontrado"));

        return mapper.toDto(pagamento);
    }

    @Transactional
    public PagamentoDTO atualizar(Long id, PagamentoDTO requestDto) {
        Pagamento pagamento = pagamentoRepository.findByIdAndAtivoTrue(id)
            .orElseThrow(() -> new RuntimeException("Pagamento não encontrado"));

        Reserva reserva = pagamento.getReserva();
        if (Boolean.FALSE.equals(reserva.getAtivo())) {
            throw new RuntimeException("Não é possível atualizar pagamento de uma reserva inativa");
        }

        validarValor(requestDto.valor());
        validarFormaPagamento(requestDto.formaPagamento());

        StatusPagamento novoStatus = requestDto.statusPagamento() != null
            ? requestDto.statusPagamento()
            : pagamento.getStatusPagamento();

        if (novoStatus == StatusPagamento.APROVADO) {
            validarLimitePagamento(reserva, requestDto.valor(), pagamento.getId());
        }

        pagamento.setValor(requestDto.valor());
        pagamento.setFormaPagamento(requestDto.formaPagamento());
        pagamento.setStatusPagamento(novoStatus);
        if (pagamento.getDataPagamento() == null) {
            pagamento.setDataPagamento(LocalDateTime.now());
        }

        return mapper.toDto(pagamentoRepository.save(pagamento));
    }

    @Transactional
    public void excluir(Long id) {
        Pagamento pagamento = pagamentoRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Pagamento não encontrado"));

        pagamento.setAtivo(false);
        pagamentoRepository.save(pagamento);
    }

    @Transactional
    public void reativar(Long id) {
        Pagamento pagamento = pagamentoRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Pagamento não encontrado"));

        if (Boolean.TRUE.equals(pagamento.getAtivo())) {
            return;
        }

        Reserva reserva = pagamento.getReserva();
        if (Boolean.FALSE.equals(reserva.getAtivo())) {
            throw new RuntimeException("Não é possível reativar pagamento de uma reserva inativa");
        }

        if (pagamento.getStatusPagamento() == StatusPagamento.APROVADO) {
            validarLimitePagamento(reserva, pagamento.getValor(), pagamento.getId());
        }

        pagamento.setAtivo(true);
        pagamentoRepository.save(pagamento);
    }

    private Reserva buscarReservaAtiva(Long reservaId) {
        if (reservaId == null) {
            throw new RuntimeException("O identificador da reserva é obrigatório");
        }

        Reserva reserva = reservaRepository.findById(reservaId)
            .orElseThrow(() -> new RuntimeException("Reserva não encontrada"));

        if (Boolean.FALSE.equals(reserva.getAtivo())) {
            throw new RuntimeException("Não é possível registrar pagamento para uma reserva inativa");
        }

        return reserva;
    }

    private void validarFormaPagamento(FormaPagamento formaPagamento) {
        if (formaPagamento == null) {
            throw new RuntimeException("A forma de pagamento é obrigatória");
        }
    }

    private void validarValor(BigDecimal valor) {
        if (valor == null || valor.compareTo(BigDecimal.ZERO) <= 0) {
            throw new RuntimeException("O valor do pagamento deve ser maior que zero");
        }
    }

    private void validarLimitePagamento(Reserva reserva, BigDecimal valorNovo, Long pagamentoIgnoradoId) {
        BigDecimal valorTotalReserva = reservaFinanceiroService.calcularValorTotal(reserva);

        BigDecimal totalJaPago = pagamentoRepository.findByReservaIdAndAtivoTrue(reserva.getId()).stream()
            .filter(p -> !Objects.equals(p.getId(), pagamentoIgnoradoId))
            .filter(p -> p.getStatusPagamento() == StatusPagamento.APROVADO)
            .map(Pagamento::getValor)
            .filter(Objects::nonNull)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal novoTotalPago = totalJaPago.add(valorNovo);
        if (novoTotalPago.compareTo(valorTotalReserva) > 0) {
            throw new RuntimeException(
                "O valor total dos pagamentos aprovados não pode ultrapassar o valor total da reserva"
            );
        }
    }

}
