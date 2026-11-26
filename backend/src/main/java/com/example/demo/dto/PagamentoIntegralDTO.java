package com.example.demo.dto;

import com.example.demo.entity.FormaPagamento;
import com.fasterxml.jackson.annotation.JsonProperty;

public record PagamentoIntegralDTO(

    @JsonProperty("formaPagamento")
    FormaPagamento formaPagamento

) {
}
