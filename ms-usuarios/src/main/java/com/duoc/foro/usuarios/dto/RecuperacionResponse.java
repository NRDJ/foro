package com.duoc.foro.usuarios.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * La respuesta es la misma exista o no el correo, para no revelar qué cuentas existen.
 * codigoSimulado solo viaja cuando app.recuperacion.mostrar-codigo=true (no hay servidor de correo).
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record RecuperacionResponse(String mensaje, String codigoSimulado) {
}
