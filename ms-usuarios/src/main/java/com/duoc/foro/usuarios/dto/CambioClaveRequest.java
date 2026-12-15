package com.duoc.foro.usuarios.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CambioClaveRequest(
        @NotBlank(message = "La contraseña actual es obligatoria")
        String actual,

        @NotBlank(message = "La nueva contraseña es obligatoria")
        @Size(min = ReglasClave.MINIMO, max = ReglasClave.MAXIMO, message = ReglasClave.MENSAJE_LARGO)
        @Pattern(regexp = ReglasClave.PATRON, message = ReglasClave.MENSAJE_PATRON)
        String nueva) {
}
