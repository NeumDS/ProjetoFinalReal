package com.example.demo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.Pagamento;

public interface PagamentoRepository extends JpaRepository<Pagamento, Long> {
    
    List<Pagamento> findByAtivoTrue();

    List<Pagamento> findByReservaIdAndAtivoTrue(Long reservaId);   

    Optional<Pagamento> findByIdAndAtivoTrue(Long id);
}
