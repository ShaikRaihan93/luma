package com.luma;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import static org.assertj.core.api.Assertions.*;

class TutorServiceTest {
    @Test void aiProviderReceivesContextAndReturnsCorrectionsWithoutExposingTheKey() throws Exception {
        var mapper=new ObjectMapper();var received=new AtomicReference<String>();
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/chat",exchange->{
            received.set(new String(exchange.getRequestBody().readAllBytes(),StandardCharsets.UTF_8));
            assertThat(exchange.getRequestHeaders().getFirst("Authorization")).isEqualTo("Bearer test-only-key");
            String content=mapper.writeValueAsString(Map.of("reply","¡Muy bien! ¿Cómo estás?","translation","Very good! How are you?","correction","Use soy with yo: Yo soy estudiante.","suggestions",List.of("Bien, gracias.","Muy bien.","¿Y tú?")));
            byte[] bytes=mapper.writeValueAsBytes(Map.of("choices",List.of(Map.of("message",Map.of("content",content)))));
            exchange.getResponseHeaders().set("Content-Type","application/json");exchange.sendResponseHeaders(200,bytes.length);exchange.getResponseBody().write(bytes);exchange.close();
        });server.start();
        try {
            var service=new TutorService(mapper);service.key="test-only-key";service.url="http://127.0.0.1:"+server.getAddress().getPort()+"/chat";service.model="test-model";
            var course=new CourseCatalog(mapper).course("es");
            var reply=service.chat("test-profile",course,new TutorService.ChatRequest("grammar","Yo es estudiante.",List.of(new TutorService.Message("assistant","¿Eres estudiante?"))));
            assertThat(reply.mode()).isEqualTo("ai");assertThat(reply.correction()).contains("soy");assertThat(reply.suggestions()).hasSize(3);
            var request=mapper.readTree(received.get());assertThat(request.path("messages").size()).isEqualTo(3);assertThat(request.path("messages").get(2).path("content").asText()).isEqualTo("Yo es estudiante.");
            assertThat(mapper.writeValueAsString(reply)).doesNotContain("test-only-key");
        } finally {server.stop(0);}
    }
    @Test void unavailableAiProviderFallsBackWithAnHonestModeLabel() throws Exception {
        var mapper=new ObjectMapper();var service=new TutorService(mapper);service.key="test-only";service.url="http://127.0.0.1:1/unavailable";service.model="test";
        var reply=service.chat("test",new CourseCatalog(mapper).course("de"),new TutorService.ChatRequest("cafe","Einen Kaffee, bitte.",List.of()));
        assertThat(reply.mode()).isEqualTo("guided");assertThat(reply.notice()).contains("temporarily unavailable");assertThat(reply.correction()).isEmpty();
    }
    @Test void anthropicAdapterUsesMessagesApiAndParsesTextBlocks() {
        def mapper=new ObjectMapper();def received=new AtomicReference<String>()
        def server=HttpServer.create(new InetSocketAddress('127.0.0.1',0),0)
        server.createContext('/messages',{ exchange ->
            received.set(new String(exchange.requestBody.readAllBytes(),StandardCharsets.UTF_8))
            assertThat(exchange.requestHeaders.getFirst('x-api-key')).isEqualTo('claude-test-key')
            assertThat(exchange.requestHeaders.getFirst('anthropic-version')).isEqualTo('2023-06-01')
            def json=mapper.writeValueAsString([reply:'Hola.',translation:'Hello.',correction:'Use soy.',suggestions:['Soy estudiante.']])
            byte[] body=mapper.writeValueAsBytes([content:[[type:'text',text:json]]])
            exchange.sendResponseHeaders(200,body.length);exchange.responseBody.write(body);exchange.close()
        } as com.sun.net.httpserver.HttpHandler)
        server.start()
        try {
            def service=new TutorService(mapper);service.key='claude-test-key';service.provider='anthropic';service.model='test-model';service.url='http://127.0.0.1:'+server.address.port+'/messages'
            def reply=service.chat('claude-test',new CourseCatalog(mapper).course('es'),new TutorService.ChatRequest('introductions','Yo es de Inglaterra.',[]))
            assertThat(reply.mode()).isEqualTo('ai');assertThat(reply.correction()).contains('soy')
            def body=mapper.readTree(received.get())
            assertThat(body.path('system').asText()).contains('Luma')
            assertThat(body.path('max_tokens').asInt()).isEqualTo(450)
            assertThat(body.has('response_format')).isFalse()
            assertThat(body.path('messages')[0].path('role').asText()).isEqualTo('user')
        } finally {server.stop(0)}
    }
    @Test void guidedModeCorrectsKnownPatternsAndNeverInventsAFluencyScore() {
        def service=new TutorService(new ObjectMapper());service.key=''
        def course=new CourseCatalog(new ObjectMapper()).course('es')
        def request=new TutorService.ChatRequest('introductions','Yo es de Inglaterra.',[])
        def reply=service.chat('guided-test',course,request)
        assertThat(reply.correction()).contains('Soy de Inglaterra')
        assertThat(reply.notice()).contains('not accuracy')
        def review=service.review('guided-test',course,request)
        assertThat(review.score).isNull();assertThat(review.improvements).isNotEmpty()
        assertThat(service.review('guided-test',course,new TutorService.ChatRequest('introductions','Soy de Inglaterra.',[])).score).isNull()
    }
}
