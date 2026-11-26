package com.example.demo.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.demo.dto.PagamentoDTO;
import com.example.demo.dto.PagamentoIntegralDTO;
import com.example.demo.service.PagamentoService;

import lombok.RequiredArgsConstructor;

@RestController 
@RequestMapping("/pagamentos")
@RequiredArgsConstructor 
public class PagamentoController {
    
    private final PagamentoService service;                 

    @GetMapping
    public ResponseEntity<List<PagamentoDTO>> listar() {
        return ResponseEntity.ok(service.listar());
    }

    @GetMapping("/reserva/{reservaId}")
    public ResponseEntity<List<PagamentoDTO>> listarPorReserva(@PathVariable Long reservaId) {
        return ResponseEntity.ok(service.listarPorReserva(reservaId));
    }

    @PostMapping
    public ResponseEntity<PagamentoDTO> cadastrar(
        @RequestBody PagamentoDTO requestDto) {

            return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.cadastrar(requestDto));
        }

    @PostMapping("/reserva/{reservaId}/integral")
    public ResponseEntity<PagamentoDTO> registrarPagamentoIntegral(
        @PathVariable Long reservaId,
        @RequestBody PagamentoIntegralDTO requestDto) {

            return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(service.registrarPagamentoIntegral(
                    reservaId,
                    requestDto != null ? requestDto.formaPagamento() : null
                ));
        }
        
    @GetMapping("/{id}")
    public ResponseEntity<PagamentoDTO> buscarPorId(
        @PathVariable Long id) {

            return ResponseEntity.ok(service.buscarPorId(id));
        }
    

    @PutMapping("/{id}")
    public ResponseEntity<PagamentoDTO> atualizar(
        @PathVariable Long id,
        @RequestBody PagamentoDTO requestDto) {

            return ResponseEntity.ok(service.atualizar(id, requestDto));
        }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> excluir(@PathVariable Long id) {
        service.excluir(id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/reativar")
    public ResponseEntity<Void> reativar(@PathVariable Long id) {
        service.reativar(id);
        return ResponseEntity.noContent().build();
    }

}