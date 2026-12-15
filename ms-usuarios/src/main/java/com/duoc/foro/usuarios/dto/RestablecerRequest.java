package com.duoc.foro.usuarios.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RestablecerRequest(
        @NotBlank(message = "El correo es obligatorio")
        @Email(message = "El correo no tiene un formato válido")
        String email,

        @NotBlank(message = "El código es obligatorio")
        @Pattern(regexp = "^\\d{6}$", message = "El código tiene 6 dígitos")
        String codigo,

        @NotBlank(message = "La nueva contraseña es obligatoria")
        @Size(min = ReglasClave.MINIMO, max = ReglasClave.MAXIMO, message = ReglasClave.MENSAJE_LARGO)
        @Pattern(regexp = ReglasClave.PATRON, message = ReglasClave.MENSAJE_PATRON)
        String nueva) {
}
