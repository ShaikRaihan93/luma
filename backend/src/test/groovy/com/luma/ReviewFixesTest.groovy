package com.luma

import com.fasterxml.jackson.databind.ObjectMapper
import org.junit.jupiter.api.*
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
import org.springframework.test.web.servlet.MockMvc
import org.springframework.jdbc.core.JdbcTemplate
import java.time.LocalDate
import static org.assertj.core.api.Assertions.*
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*

@SpringBootTest(properties=['spring.datasource.url=jdbc:h2:mem:luma-fixes;MODE=MySQL;DB_CLOSE_DELAY=-1','luma.admin-password=review-admin-password','luma.ai.key='])
@AutoConfigureMockMvc
class ReviewFixesTest {
    @Autowired LearningService learning
    @Autowired AccountService accounts
    @Autowired CourseCatalog catalog
    @Autowired AdminService admin
    @Autowired JdbcTemplate db
    @Autowired MockMvc mvc
    @Autowired ObjectMapper mapper

    @Test void accountSignInFromAnotherDeviceRestoresExistingProgressAndLogoutRevokesSession() {
        String raw=learning.create('Portable learner','de','Europe/Berlin').token
        String auth='Bearer '+raw
        def lesson=catalog.lesson('de','first-words-1')
        learning.submit(auth,lesson.id(),false,lesson.questions().collect{it.options()[it.answer()]})
        String username='portable-'+UUID.randomUUID()
        def registered=accounts.register(username,'long-test-password-ä',learning.token(auth))
        def login=accounts.login(username,'long-test-password-ä','test-portable')
        String session='Bearer '+login.token
        assertThat(learning.dashboard(session).xp).isEqualTo(30)
        assertThat(learning.dashboard(session).course).isEqualTo('de')
        assertThat(learning.dashboard(session).completed).containsKey('first-words-1')
        def freshService=new AccountService(db,new RequestLimiter())
        assertThat(freshService.principal(session,'LEARNER').username).isEqualTo(username)
        accounts.logout(session)
        assertThatThrownBy{learning.dashboard(session)}.isInstanceOf(ApiException)
        assertThat(learning.dashboard('Bearer '+registered.token).xp).isEqualTo(30)
        assertThatThrownBy{accounts.login(username,'incorrect-password','test-invalid')}.isInstanceOf(ApiException)
        assertThatThrownBy{accounts.register('another-name','long-test-password',learning.token(auth))}.isInstanceOf(ApiException)
    }
    @Test void rolesAreEnforcedAndAdminSessionsAndAuditArePersistent() {
        String name='admin-'+UUID.randomUUID()
        String owner='Bearer '+admin.login('review-admin-password','bootstrap-address').token
        accounts.addAdmin(owner,name,'second-admin-password','address-2')
        String second='Bearer '+admin.login('second-admin-password','address-3',name).token
        def restarted=new AccountService(db,new RequestLimiter())
        assertThat(restarted.principal(second,'ADMIN').username).isEqualTo(name)
        assertThatThrownBy{learning.dashboard(second)}.isInstanceOf(ApiException)
        String learner='Bearer '+learning.create('Role test','en','UTC').token
        assertThatThrownBy{admin.authenticate(learner)}.isInstanceOf(ApiException)
        assertThat(db.queryForObject("SELECT COUNT(*) FROM admin_audit WHERE action LIKE 'CREATE_ADMIN:%'",Long)).isGreaterThan(0L)
        admin.logout(second)
        assertThatThrownBy{admin.authenticate(second)}.isInstanceOf(ApiException)
    }
    @Test void individualAnswerCheckReturnsExplanationWithoutCompletingLessonOrAwardingXp() {
        String auth='Bearer '+learning.create('Feedback','es','UTC').token
        def first=catalog.lesson('es','first-words-1').questions()[0]
        def result=learning.check(auth,'first-words-1',false,0,'wrong')
        assertThat(result.correct).isFalse()
        assertThat(result.answer).isEqualTo(first.options()[first.answer()])
        assertThat(result.explanation).isNotBlank()
        assertThat(learning.dashboard(auth).xp).isEqualTo(0)
        assertThat(learning.dashboard(auth).completed).isEmpty()
        assertThatThrownBy{learning.check(auth,'first-words-2',false,0,'wrong')}.isInstanceOf(ApiException)
        mvc.perform(post('/api/lessons/first-words-1/check').header('Authorization',auth).contentType('application/json').content('{"index":999,"answer":"x"}')).andExpect(status().isBadRequest())
    }
    @Test void verifiedPracticeMaintainsStreakWithoutReplayXp() {
        String auth='Bearer '+learning.create('Review streak','es','UTC').token
        def lesson=catalog.lesson('es','first-words-1')
        def answers=lesson.questions().collect{it.options()[it.answer()]}
        learning.submit(auth,lesson.id(),false,answers)
        String hash=learning.token(auth)
        db.update('DELETE FROM learner_activity WHERE learner_id=?',hash)
        db.update('INSERT INTO learner_activity (learner_id,activity_date,xp) VALUES (?,?,?)',hash,java.sql.Date.valueOf(LocalDate.now().minusDays(1)),30)
        def replay=learning.submit(auth,lesson.id(),false,answers)
        assertThat(replay.xpEarned).isEqualTo(0)
        assertThat(replay.dashboard.streak).isEqualTo(2)
        assertThat(replay.dashboard.xp).isEqualTo(30)
    }
    @Test void creationIsRateLimitedPerAddressWithoutBlockingOtherClients() {
        def limiter=new RequestLimiter()
        5.times{limiter.check('client-a',5)}
        assertThatThrownBy{limiter.check('client-a',5)}.isInstanceOf(ApiException)
        limiter.check('client-b',5)
        for(int i=0;i<11;i++) {
            def r=mvc.perform(post('/api/session').with({ request -> request.remoteAddr='192.0.2.77'; request } as org.springframework.test.web.servlet.request.RequestPostProcessor).contentType('application/json').content('{"name":"Burst","course":"es","zone":"UTC"}'))
            if(i<10) r.andExpect(status().isOk()) else r.andExpect(status().isTooManyRequests())
        }
    }
    @Test void passwordEncodingAcceptsLongUnicodePasswordsWithoutTruncation() {
        String password='ä'*100
        def encoded=AccountService.encode(password)
        assertThat(encoded).doesNotContain(password)
        String raw=learning.create('Unicode','nl','UTC').token
        String name='unicode-'+UUID.randomUUID()
        accounts.register(name,password,LearningService.hash(raw))
        assertThat(accounts.login(name,password,'unicode-client').token).isNotBlank()
        assertThatThrownBy{accounts.login(name,password+'x','unicode-client')}.isInstanceOf(ApiException)
    }
}
