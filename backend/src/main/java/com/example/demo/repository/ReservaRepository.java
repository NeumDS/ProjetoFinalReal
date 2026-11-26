package com.example.demo.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.demo.entity.Reserva;

public interface ReservaRepository extends JpaRepository<Reserva, Long> {

    List<Reserva> findByAtivoTrue();

   boolean existsByQuartoIdAndAtivoTrueAndIdNot(Long quartoId, Long id);

   boolean existsByQuartoIdAndAtivoTrueAndDataCheckInLessThanAndDataCheckOutGreaterThan(
    Long quartoId,
    LocalDate dataCheckOut,
    LocalDate dataCheackIn
   );

   boolean existsByQuartoIdAndAtivoTrueAndDataCheckInLessThanAndDataCheckOutGreaterThanAndIdNot(
    Long quartoId,
    LocalDate dataCheckOut,
    LocalDate dataCheckIn,
    Long id
   );
 
   boolean existsByQuartoIdAndAtivoTrueAndDataCheckInLessThanEqualAndDataCheckOutGreaterThan(
    Long quartoid,
    LocalDate hoje,
    LocalDate hoje2
   );

}