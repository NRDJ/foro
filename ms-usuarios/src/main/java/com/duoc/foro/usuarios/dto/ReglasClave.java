package com.duoc.foro.usuarios.dto;

/** Reglas de seguridad de la contraseña; son las mismas que valida el formulario de Angular. */
public final class ReglasClave {

    public static final int MINIMO = 8;
    public static final int MAXIMO = 20;
    public static final String MENSAJE_LARGO = "La contraseña debe tener entre 8 y 20 caracteres";

    /** Mayúscula, minúscula, número, carácter especial y sin espacios. */
    public static final String PATRON =
            "^(?=.*[A-ZÁÉÍÓÚÑ])(?=.*[a-záéíóúñ])(?=.*\\d)(?=.*[^A-Za-z0-9ÁÉÍÓÚáéíóúÑñ\\s])\\S+$";
    public static final String MENSAJE_PATRON =
            "La contraseña debe incluir mayúscula, minúscula, número y carácter especial, sin espacios";

    private ReglasClave() {
    }
}
