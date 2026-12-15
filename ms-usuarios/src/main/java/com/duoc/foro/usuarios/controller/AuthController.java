package com.duoc.foro.usuarios.controller;

import com.duoc.foro.usuarios.dto.LoginRequest;
import com.duoc.foro.usuarios.dto.LoginResponse;
import com.duoc.foro.usuarios.dto.RecuperacionRequest;
import com.duoc.foro.usuarios.dto.RecuperacionResponse;
import com.duoc.foro.usuarios.dto.RegistroRequest;
import com.duoc.foro.usuarios.dto.RestablecerRequest;
import com.duoc.foro.usuarios.dto.UsuarioResponse;
import com.duoc.foro.usuarios.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "${app.cors.origen}")
@RequiredArgsConstructor
public class AuthController {

    private final UsuarioService service;

    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse registrar(@Valid @RequestBody RegistroRequest request) {
        return service.registrar(request);
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return service.login(request);
    }

    /** Paso 1 de "Recuperar contraseña": genera un código de 6 dígitos válido por 15 minutos. */
    @PostMapping("/recuperar")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public RecuperacionResponse recuperar(@Valid @RequestBody RecuperacionRequest request) {
        return service.solicitarRecuperacion(request);
    }

    /** Paso 2: con el código correcto se fija la nueva contraseña. */
    @PostMapping("/restablecer")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void restablecer(@Valid @RequestBody RestablecerRequest request) {
        service.restablecer(request);
    }
}
