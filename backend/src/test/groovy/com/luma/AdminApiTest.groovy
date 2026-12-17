package com.luma

import com.fasterxml.jackson.databind.ObjectMapper
import org.junit.jupiter.api.*
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.test.web.servlet.MockMvc
import static org.assertj.core.api.Assertions.*
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*

@SpringBootTest(properties = ['spring.datasource.url=jdbc:h2:mem:luma-admin-test;MODE=MySQL;DB_CLOSE_DELAY=-1', 'spring.jpa.hibernate.ddl-auto=create-drop', 'luma.admin-password=test-admin-password-only', 'luma.ai.key='])
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class AdminApiTest {
    @Autowired MockMvc mvc
    @Autowired AdminService admin
    @Autowired LearningService learning
    @Autowired CourseCatalog catalog
    @Autowired ObjectMapper mapper
    String auth
    String learnerToken

    @BeforeAll void setup() {
        auth = 'Bearer ' + admin.login('test-admin-password-only', 'admin-suite').token
        learnerToken = 'Bearer ' + learning.create('Analytics learner', 'de', 'UTC').token
        def lesson = catalog.lesson('de', 'first-words-1')
        learning.submit(learnerToken, lesson.id(), false, lesson.questions().collect { it.options().get(it.answer()) })
    }

    @Test void adminEndpointsRejectLearnerKeysAndAnonymousRequests() {
        mvc.perform(get('/api/admin/analytics')).andExpect(status().isUnauthorized())
        mvc.perform(get('/api/admin/users').header('Authorization', learnerToken)).andExpect(status().isUnauthorized())
    }

    @Test void analyticsAndSearchUseRealDataWithoutExposingCredentials() {
        def result = mvc.perform(get('/api/admin/analytics').header('Authorization', auth)).andExpect(status().isOk())
            .andExpect(jsonPath('$.totals.profiles').value(1)).andExpect(jsonPath('$.totals.completedLessons').value(1))
            .andExpect(jsonPath('$.totals.xp').value(30)).andExpect(jsonPath('$.activity.length()').value(7)).andReturn()
        assertThat(result.response.contentAsString).doesNotContain('tokenHash', 'test-admin-password-only', learnerToken.substring(7))
        mvc.perform(get('/api/admin/users').header('Authorization', auth).param('q', 'Analytics'))
            .andExpect(status().isOk()).andExpect(jsonPath('$.total').value(1)).andExpect(jsonPath('$.users[0].name').value('Analytics learner'))
        mvc.perform(get('/api/admin/users').header('Authorization', auth).param('q', 'No such profile'))
            .andExpect(status().isOk()).andExpect(jsonPath('$.total').value(0))
    }

    @Test void loginChecksPasswordAndLogoutRevokesTheSession() {
        mvc.perform(post('/api/admin/session').contentType('application/json').content('{"password":"incorrect"}'))
            .andExpect(status().isUnauthorized())
        def response = mvc.perform(post('/api/admin/session').contentType('application/json').content('{"password":"test-admin-password-only"}'))
            .andExpect(status().isOk()).andReturn()
        String fresh = 'Bearer ' + mapper.readTree(response.response.contentAsString).path('token').asText()
        mvc.perform(delete('/api/admin/session').header('Authorization', fresh)).andExpect(status().isOk())
        mvc.perform(get('/api/admin/analytics').header('Authorization', fresh)).andExpect(status().isUnauthorized())
    }

    @Test void bruteForceAndInvalidPaginationAreRejected() {
        for (int i=0; i<5; i++) {
            assertThatThrownBy { admin.login('incorrect', 'rate-limit-test') }.isInstanceOf(ApiException)
        }
        try { admin.login('test-admin-password-only', 'rate-limit-test'); Assertions.fail('Expected rate limit') }
        catch (ApiException e) { assertThat(e.status).isEqualTo(429) }
        mvc.perform(get('/api/admin/users').header('Authorization', auth).param('page', '-1')).andExpect(status().isBadRequest())
    }
}
