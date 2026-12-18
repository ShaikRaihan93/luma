package com.luma;

import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;

@RestController
@RequestMapping("/api")
public class ApiController {
    private final CourseCatalog catalog;
    private final LearningService learning;
    private final TutorService tutor;
    private final RequestLimiter limiter;
    private final AccountService accounts;
    public ApiController(CourseCatalog catalog,LearningService learning,TutorService tutor,RequestLimiter limiter,AccountService accounts) { this.catalog=catalog;this.learning=learning;this.tutor=tutor;this.limiter=limiter;this.accounts=accounts; }
    static class Session {
        @NotBlank @Size(max=40) String name
        @NotBlank String course
        @NotBlank @Size(max=80) String zone
    }
    static class Settings {
        @NotBlank @Size(max=40) String name
        @NotBlank String course
        @Min(20) @Max(200) int dailyGoal
        @NotBlank @Size(max=80) String zone
    }
    static class Answers {
        @NotNull @Size(max=30) List<String> answers
    }
    static class CheckAnswer {
        @Min(0L) int index
        @NotNull @Size(max=300) String answer
    }
    static class Credentials {
        @NotBlank @Size(max=120) String username
        @NotBlank @Size(min=12,max=128) String password
    }
    @PostMapping('/account/register') Map register(@RequestHeader(value='Authorization',required=false) String auth,@Valid @RequestBody Credentials body,jakarta.servlet.http.HttpServletRequest request) {
        limiter.check('register:'+request.remoteAddr,5,3600000L)
        accounts.register(body.username,body.password,learning.learner(auth).tokenHash)
    }
    @PostMapping('/account/session') Map login(@Valid @RequestBody Credentials body,jakarta.servlet.http.HttpServletRequest request) {
        accounts.login(body.username,body.password,request.remoteAddr)
    }
    @DeleteMapping('/account/session') Map logout(@RequestHeader(value='Authorization',required=false) String auth) { accounts.logout(auth); [signedOut:true] }
    @PostMapping('/lessons/{id}/check') Map checkLesson(@RequestHeader(value='Authorization',required=false) String auth,@PathVariable('id') String id,@Valid @RequestBody CheckAnswer body) { learning.check(auth,id,false,body.index,body.answer) }
    @PostMapping('/games/{id}/check') Map checkGame(@RequestHeader(value='Authorization',required=false) String auth,@PathVariable('id') String id,@Valid @RequestBody CheckAnswer body) { learning.check(auth,id,true,body.index,body.answer) }
    @GetMapping("/catalog") public Map<String,Object> catalog() { return catalog.publicCatalog(); }
    @GetMapping("/status") public Map<String,Object> status() { return Map.of("aiConfigured",tutor.configured(),"version","1.0.0"); }
    @PostMapping("/session") public Map<String,Object> create(@Valid @RequestBody Session body,jakarta.servlet.http.HttpServletRequest request) { limiter.check("profile:"+request.remoteAddr,10,3600000L); return learning.create(body.name,body.course,body.zone); }
    @GetMapping("/me") public Map<String,Object> me(@RequestHeader(value="Authorization",required=false) String auth) { return learning.dashboard(auth); }
    @PatchMapping("/me") public Map<String,Object> settings(@RequestHeader(value="Authorization",required=false) String auth,@Valid @RequestBody Settings body) { return learning.update(auth,body.name,body.course,body.dailyGoal,body.zone); }
    @GetMapping("/lessons/{id}") public Map<String,Object> lesson(@RequestHeader(value="Authorization",required=false) String auth,@PathVariable("id") String id) { return learning.exercise(auth,id,false); }
    @PostMapping("/lessons/{id}/submit") public Map<String,Object> submit(@RequestHeader(value="Authorization",required=false) String auth,@PathVariable("id") String id,@Valid @RequestBody Answers answers) { return learning.submit(auth,id,false,answers.answers); }
    @GetMapping("/games/{id}") public Map<String,Object> game(@RequestHeader(value="Authorization",required=false) String auth,@PathVariable("id") String id) { return learning.exercise(auth,id,true); }
    @PostMapping("/games/{id}/submit") public Map<String,Object> submitGame(@RequestHeader(value="Authorization",required=false) String auth,@PathVariable("id") String id,@Valid @RequestBody Answers answers) { return learning.submit(auth,id,true,answers.answers); }
    @PostMapping('/chat/review') Map review(@RequestHeader(value='Authorization',required=false) String auth,@Valid @RequestBody TutorService.ChatRequest body) {
        def l=learning.learner(auth); tutor.review(l.tokenHash,catalog.course(l.course),body)
    }
    @PostMapping("/chat") public Map<String,Object> chat(@RequestHeader(value="Authorization",required=false) String auth,@Valid @RequestBody TutorService.ChatRequest body) {
        var learner=learning.learner(auth);var reply=tutor.chat(learner.tokenHash,catalog.course(learner.course),body);
        int xp=learning.chatActivity(auth);
        return Map.of("response",reply,"xpEarned",xp,"dashboard",learning.dashboard(auth));
    }
}
