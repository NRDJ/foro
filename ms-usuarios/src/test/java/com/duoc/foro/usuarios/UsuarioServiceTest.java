package com.duoc.foro.usuarios;

import com.duoc.foro.usuarios.dto.CambioClaveRequest;
import com.duoc.foro.usuarios.dto.LoginRequest;
import com.duoc.foro.usuarios.dto.RecuperacionRequest;
import com.duoc.foro.usuarios.dto.RegistroRequest;
import com.duoc.foro.usuarios.dto.RestablecerRequest;
import com.duoc.foro.usuarios.exception.ConflictoException;
import com.duoc.foro.usuarios.exception.CredencialesInvalidasException;
import com.duoc.foro.usuarios.exception.RecursoNoEncontradoException;
import com.duoc.foro.usuarios.exception.SolicitudInvalidaException;
import com.duoc.foro.usuarios.model.Rol;
import com.duoc.foro.usuarios.model.Usuario;
import com.duoc.foro.usuarios.repository.UsuarioRepository;
import com.duoc.foro.usuarios.security.TokenService;
import com.duoc.foro.usuarios.security.UsuarioActual;
import com.duoc.foro.usuarios.service.UsuarioServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Pruebas unitarias de la lógica de usuarios: sin Spring ni base de datos, con dependencias simuladas. */
@ExtendWith(MockitoExtension.class)
class UsuarioServiceTest {

    @Mock UsuarioRepository repository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock TokenService tokenService;
    @InjectMocks UsuarioServiceImpl servicio;

    private static final UsuarioActual ADMIN = new UsuarioActual(1L, "admin", "ADMIN");
    private static final UsuarioActual CAMILA = new UsuarioActual(2L, "camila", "USUARIO");

    private Usuario usuario(Long id, Rol rol) {
        Usuario u = new Usuario();
        u.setId(id);
        u.setUsername("camila");
        u.setEmail("camila@foro.cl");
        u.setNombre("Camila");
        u.setRol(rol);
        u.setPasswordHash("hash");
        return u;
    }

    @Test
    void registrarNormalizaLosDatosYSiempreCreaUnUsuarioComun() {
        when(passwordEncoder.encode("Clave2026!")).thenReturn("cifrada");
        when(repository.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));

        var creado = servicio.registrar(new RegistroRequest(" Paula.Perez ", "PAULA@Foro.cl", "Clave2026!", " Paula Pérez "));

        assertThat(creado.username()).isEqualTo("paula.perez");
        assertThat(creado.email()).isEqualTo("paula@foro.cl");
        assertThat(creado.nombre()).isEqualTo("Paula Pérez");
        assertThat(creado.rol()).isEqualTo(Rol.USUARIO);
        verify(passwordEncoder).encode("Clave2026!");
    }

    @Test
    void registrarRechazaUnUsuarioRepetido() {
        when(repository.existsByUsername("camila")).thenReturn(true);
        var solicitud = new RegistroRequest("camila", "otra@foro.cl", "Clave2026!", "Camila");
        assertThatThrownBy(() -> servicio.registrar(solicitud)).isInstanceOf(ConflictoException.class);
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    void loginRespondeIgualSiFallaElUsuarioOLaClave() {
        var desconocido = new LoginRequest("nadie", "Clave2026!");
        when(repository.findByUsername("nadie")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> servicio.login(desconocido)).isInstanceOf(CredencialesInvalidasException.class);

        var claveMala = new LoginRequest("camila", "mala");
        when(repository.findByUsername("camila")).thenReturn(Optional.of(usuario(2L, Rol.USUARIO)));
        when(passwordEncoder.matches("mala", "hash")).thenReturn(false);
        assertThatThrownBy(() -> servicio.login(claveMala)).isInstanceOf(CredencialesInvalidasException.class);
        verify(tokenService, never()).generar(any());
    }

    @Test
    void noSePuedeEliminarAlUnicoAdministrador() {
        when(repository.findById(1L)).thenReturn(Optional.of(usuario(1L, Rol.ADMIN)));
        when(repository.countByRol(Rol.ADMIN)).thenReturn(1L);
        assertThatThrownBy(() -> servicio.eliminar(1L, ADMIN)).isInstanceOf(ConflictoException.class);
        verify(repository, never()).delete(any());
    }

    @Test
    void unUsuarioSoloAccedeASuCuenta() {
        assertThatThrownBy(() -> servicio.obtener(1L, CAMILA)).isInstanceOf(AccessDeniedException.class);
        when(repository.findById(99L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> servicio.obtener(99L, ADMIN)).isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    void recuperarNoRevelaSiElCorreoExiste() {
        when(repository.findByEmail("nadie@foro.cl")).thenReturn(Optional.empty());
        var sinCuenta = servicio.solicitarRecuperacion(new RecuperacionRequest("nadie@foro.cl"));

        Usuario camila = usuario(2L, Rol.USUARIO);
        when(repository.findByEmail("camila@foro.cl")).thenReturn(Optional.of(camila));
        when(passwordEncoder.encode(any())).thenReturn("codigo-cifrado");
        var conCuenta = servicio.solicitarRecuperacion(new RecuperacionRequest("camila@foro.cl"));

        assertThat(conCuenta.mensaje()).isEqualTo(sinCuenta.mensaje());
        // Con mostrar-codigo desactivado (como en producción) el código no viaja en la respuesta.
        assertThat(conCuenta.codigoSimulado()).isNull();
        assertThat(camila.getRecuperacionHash()).isEqualTo("codigo-cifrado");
        assertThat(camila.getRecuperacionExpira()).isAfter(LocalDateTime.now().plusMinutes(14));
    }

    @Test
    void elCodigoSeAnulaAlQuintoIntentoFallidoYCaduca() {
        Usuario camila = usuario(2L, Rol.USUARIO);
        camila.setRecuperacionHash("codigo-cifrado");
        camila.setRecuperacionExpira(LocalDateTime.now().plusMinutes(5));
        camila.setRecuperacionIntentos(4);
        when(repository.findByEmail("camila@foro.cl")).thenReturn(Optional.of(camila));
        when(passwordEncoder.matches("000000", "codigo-cifrado")).thenReturn(false);
        var solicitud = new RestablecerRequest("camila@foro.cl", "000000", "Nueva2026!");
        assertThatThrownBy(() -> servicio.restablecer(solicitud)).isInstanceOf(SolicitudInvalidaException.class);
        assertThat(camila.getRecuperacionHash()).isNull();

        camila.setRecuperacionHash("codigo-cifrado");
        camila.setRecuperacionExpira(LocalDateTime.now().minusMinutes(1));
        assertThatThrownBy(() -> servicio.restablecer(solicitud)).isInstanceOf(SolicitudInvalidaException.class);
        assertThat(camila.getPasswordHash()).isEqualTo("hash");
    }

    @Test
    void cambiarClaveExigeLaActualYUnaDistinta() {
        var solicitud = new CambioClaveRequest("Actual2026!", "Actual2026!");
        assertThatThrownBy(() -> servicio.cambiarClave(1L, solicitud, CAMILA)).isInstanceOf(AccessDeniedException.class);

        Usuario camila = usuario(2L, Rol.USUARIO);
        when(repository.findById(2L)).thenReturn(Optional.of(camila));
        when(passwordEncoder.matches("Actual2026!", "hash")).thenReturn(false, true, true);
        assertThatThrownBy(() -> servicio.cambiarClave(2L, solicitud, CAMILA)).hasMessageContaining("actual no es correcta");
        assertThatThrownBy(() -> servicio.cambiarClave(2L, solicitud, CAMILA)).hasMessageContaining("distinta");

        when(passwordEncoder.encode("Nueva2026!")).thenReturn("nueva-cifrada");
        servicio.cambiarClave(2L, new CambioClaveRequest("Actual2026!", "Nueva2026!"), CAMILA);
        assertThat(camila.getPasswordHash()).isEqualTo("nueva-cifrada");
    }
}
