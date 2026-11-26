 package com.example.demo.repository;

 import java.util.List;

 import org.springframework.data.jpa.repository.JpaRepository;

 import com.example.demo.entity.ReservaServico;

 public interface ReservaServicoRepository extends JpaRepository<ReservaServico, Long>{
    
    List<ReservaServico> findByAtivoTrue();

    List<ReservaServico> findByReservaIdAndAtivoTrue(Long reservaId);
 }
