package com.duoc.foro.moderacion;

import com.duoc.foro.moderacion.client.ForosClient;
import com.duoc.foro.moderacion.dto.BaneoRequest;
import com.duoc.foro.moderacion.event.ContenidoModeradoEvent;
import com.duoc.foro.moderacion.exception.ConflictoException;
import com.duoc.foro.moderacion.model.TipoContenido;
import com.duoc.foro.moderacion.repository.BaneoRepository;
import com.duoc.foro.moderacion.security.UsuarioActual;
import com.duoc.foro.moderacion.service.BaneoServiceImpl;
import com.duoc.foro.moderacion.service.estrategia.EstrategiaModeracion;
import com.duoc.foro.moderacion.service.estrategia.EstrategiaModeracionComentario;
import com.duoc.foro.moderacion.service.estrategia.EstrategiaModeracionFactory;
import com.duoc.foro.moderacion.service.estrategia.EstrategiaModeracionTema;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Pruebas unitarias de los baneos y de los patrones Strategy y Factory, sin Spring ni base de datos. */
@ExtendWith(MockitoExtension.class)
class BaneoServiceTest {

    @Mock BaneoRepository repository;
    @Mock ForosClient forosClient;
    @Mock ApplicationEventPublisher eventos;

    private static final UsuarioActual ADMIN = new UsuarioActual(1L, "admin", "ADMIN");
    private BaneoServiceImpl servicio;
    private EstrategiaModeracionFactory fabrica;

    @BeforeEach
    void preparar() {
        fabrica = new EstrategiaModeracionFactory(List.of(
                new EstrategiaModeracionTema(forosClient), new EstrategiaModeracionComentario(forosClient)));
        servicio = new BaneoServiceImpl(repository, fabrica, eventos);
    }

    @Test
    void laFabricaEntregaLaEstrategiaDeCadaTipo() {
        assertThat(fabrica.obtener(TipoContenido.TEMA)).isInstanceOf(EstrategiaModeracionTema.class);
        assertThat(fabrica.obtener(TipoContenido.COMENTARIO)).isInstanceOf(EstrategiaModeracionComentario.class);
        List<EstrategiaModeracion> incompleta = List.of(new EstrategiaModeracionTema(forosClient));
        assertThatThrownBy(() -> new EstrategiaModeracionFactory(incompleta))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("COMENTARIO");
    }

    @Test
    void banearOcultaGuardaYPublicaElEvento() {
        when(repository.saveAndFlush(any())).thenAnswer(i -> i.getArgument(0));
        var baneo = servicio.banear(new BaneoRequest(TipoContenido.TEMA, 5L, " Spam reiterado "), ADMIN, "token");
        assertThat(baneo.motivo()).isEqualTo("Spam reiterado");
        InOrder orden = inOrder(forosClient, repository, eventos);
        orden.verify(forosClient).cambiarEstado("temas", "tema", 5L, "BANEADO", "token");
        orden.verify(repository).saveAndFlush(any());
        orden.verify(eventos).publishEvent(any(ContenidoModeradoEvent.class));
    }

    @Test
    void siNoSePuedeGuardarElContenidoVuelveAQuedarVisible() {
        when(repository.saveAndFlush(any())).thenThrow(new DataIntegrityViolationException("duplicado"));
        var solicitud = new BaneoRequest(TipoContenido.COMENTARIO, 9L, "Ofensivo");
        assertThatThrownBy(() -> servicio.banear(solicitud, ADMIN, "token")).isInstanceOf(DataIntegrityViolationException.class);
        verify(forosClient).cambiarEstado("comentarios", "comentario", 9L, "VISIBLE", "token");
        verify(eventos, never()).publishEvent(any(ContenidoModeradoEvent.class));
    }

    @Test
    void noSeBaneaDosVeces() {
        when(repository.existsByTipoAndContenidoId(TipoContenido.TEMA, 5L)).thenReturn(true);
        var solicitud = new BaneoRequest(TipoContenido.TEMA, 5L, "Spam reiterado");
        assertThatThrownBy(() -> servicio.banear(solicitud, ADMIN, "token")).isInstanceOf(ConflictoException.class);
        verifyNoInteractions(forosClient, eventos);
    }
}
