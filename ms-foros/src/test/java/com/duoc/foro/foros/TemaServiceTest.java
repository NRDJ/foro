package com.duoc.foro.foros;

import com.duoc.foro.foros.dto.ComentarioRequest;
import com.duoc.foro.foros.dto.TemaRequest;
import com.duoc.foro.foros.exception.RecursoNoEncontradoException;
import com.duoc.foro.foros.model.Categoria;
import com.duoc.foro.foros.model.EstadoContenido;
import com.duoc.foro.foros.model.Tema;
import com.duoc.foro.foros.repository.CategoriaRepository;
import com.duoc.foro.foros.repository.ComentarioRepository;
import com.duoc.foro.foros.repository.TemaRepository;
import com.duoc.foro.foros.security.UsuarioActual;
import com.duoc.foro.foros.service.ComentarioServiceImpl;
import com.duoc.foro.foros.service.TemaServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Pruebas unitarias de temas y comentarios: sin Spring ni base de datos, con repositorios simulados. */
@ExtendWith(MockitoExtension.class)
class TemaServiceTest {

    @Mock TemaRepository temas;
    @Mock CategoriaRepository categorias;
    @Mock ComentarioRepository comentarios;
    @InjectMocks TemaServiceImpl servicio;

    private static final LocalDateTime AYER = LocalDateTime.now().minusDays(1);
    private static final UsuarioActual ADMIN = new UsuarioActual(1L, "admin", "ADMIN");
    private static final UsuarioActual CAMILA = new UsuarioActual(2L, "camila", "USUARIO");
    private static final UsuarioActual DIEGO = new UsuarioActual(3L, "diego", "USUARIO");

    private Categoria categoria;
    private Tema tema;

    @BeforeEach
    void datos() {
        categoria = new Categoria();
        categoria.setId(1L);
        categoria.setNombre("Tecnología");
        tema = new Tema();
        tema.setId(5L);
        tema.setTitulo("Título");
        tema.setContenido("Contenido");
        tema.setCategoria(categoria);
        tema.setAutorId(CAMILA.id());
        tema.setAutorUsername(CAMILA.username());
        tema.setFechaCreacion(AYER);
        tema.setFechaActualizacion(AYER);
    }

    @Test
    void publicarQuedaANombreDelUsuarioDelToken() {
        when(categorias.findById(1L)).thenReturn(Optional.of(categoria));
        when(temas.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
        var publicado = servicio.publicar(new TemaRequest(" Hola ", " Mundo ", 1L), DIEGO);
        assertThat(publicado.titulo()).isEqualTo("Hola");
        assertThat(publicado.contenido()).isEqualTo("Mundo");
        assertThat(publicado.autorUsername()).isEqualTo("diego");
        assertThat(publicado.estado()).isEqualTo(EstadoContenido.VISIBLE);
    }

    @Test
    void publicarExigeUnaCategoriaExistente() {
        when(categorias.findById(9L)).thenReturn(Optional.empty());
        var solicitud = new TemaRequest("Hola", "Mundo", 9L);
        assertThatThrownBy(() -> servicio.publicar(solicitud, DIEGO)).isInstanceOf(RecursoNoEncontradoException.class);
        verify(temas, never()).saveAndFlush(any());
    }

    @Test
    void soloElAutorOUnAdminEditan() {
        when(temas.findWithCategoriaById(5L)).thenReturn(Optional.of(tema));
        var solicitud = new TemaRequest("Otro título", "Contenido", 1L);
        assertThatThrownBy(() -> servicio.actualizar(5L, solicitud, DIEGO)).isInstanceOf(AccessDeniedException.class);

        when(categorias.findById(1L)).thenReturn(Optional.of(categoria));
        when(temas.saveAndFlush(tema)).thenReturn(tema);
        assertThat(servicio.actualizar(5L, solicitud, ADMIN).titulo()).isEqualTo("Otro título");
        assertThat(tema.getFechaActualizacion()).isAfter(AYER);
    }

    @Test
    void banearYGuardarSinCambiosNoMuevenLaFechaDeEdicion() {
        when(temas.findWithCategoriaById(5L)).thenReturn(Optional.of(tema));
        when(temas.saveAndFlush(tema)).thenReturn(tema);
        when(categorias.findById(1L)).thenReturn(Optional.of(categoria));
        servicio.cambiarEstado(5L, EstadoContenido.BANEADO, ADMIN);
        servicio.cambiarEstado(5L, EstadoContenido.VISIBLE, ADMIN);
        servicio.actualizar(5L, new TemaRequest("Título", "Contenido", 1L), CAMILA);
        assertThat(tema.getFechaActualizacion()).isEqualTo(AYER);
    }

    @Test
    void unTemaBaneadoSoloLoVeElAdministrador() {
        tema.setEstado(EstadoContenido.BANEADO);
        when(temas.findWithCategoriaById(5L)).thenReturn(Optional.of(tema));
        assertThatThrownBy(() -> servicio.obtenerDetalle(5L, null)).isInstanceOf(RecursoNoEncontradoException.class);
        assertThatThrownBy(() -> servicio.obtenerDetalle(5L, CAMILA)).isInstanceOf(RecursoNoEncontradoException.class);
        assertThat(servicio.obtenerDetalle(5L, ADMIN).tema().id()).isEqualTo(5L);
    }

    @Test
    void noSeComentaUnTemaBaneado() {
        tema.setEstado(EstadoContenido.BANEADO);
        when(temas.findById(5L)).thenReturn(Optional.of(tema));
        var servicioComentarios = new ComentarioServiceImpl(comentarios, temas);
        var solicitud = new ComentarioRequest("Hola");
        assertThatThrownBy(() -> servicioComentarios.comentar(5L, solicitud, DIEGO)).isInstanceOf(RecursoNoEncontradoException.class);
        verify(comentarios, never()).saveAndFlush(any());
    }
}
