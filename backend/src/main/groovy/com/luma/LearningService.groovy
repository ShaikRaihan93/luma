package com.luma;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.*;
import java.time.*;

@Service
public class LearningService {
    private final LearnerRepository learners;
    private final CourseCatalog catalog;
    private final AccountService accounts;
    public LearningService(LearnerRepository learners,CourseCatalog catalog,AccountService accounts) { this.learners=learners;this.catalog=catalog;this.accounts=accounts; }
    static String hash(String token) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8))); }
        catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
    String token(String authorization) {
        if(authorization==null || !authorization.startsWith("Bearer ") || authorization.length()>100) throw new ApiException(401,"Your learning profile could not be found. Please reconnect.");
        String raw = hash(authorization.substring(7));
        return learners.existsById(raw) ? raw : accounts.principal(authorization, "LEARNER").learner_id as String;
    }
    Learner learner(String auth) { return learners.findById(token(auth)).orElseThrow(() -> new ApiException(401,"Your learning profile could not be found. Please reconnect.")); }
    Learner locked(String auth) { return learners.locked(token(auth)).orElseThrow(() -> new ApiException(401,"Learning profile not found.")); }
    @Transactional
    public Map<String,Object> create(String name,String course,String zone) {
        catalog.course(course); validateZone(zone);
        var bytes=new byte[32];new SecureRandom().nextBytes(bytes);
        String secret=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        learners.saveAndFlush(new Learner(hash(secret),name.trim(),course,50,zone));
        return Map.of("token",secret);
    }
    void validateZone(String zone) { try { ZoneId.of(zone); } catch(Exception e) { throw new ApiException(400,"Please choose a valid time zone."); } }
    @Transactional(readOnly=true)
    public Map<String,Object> dashboard(String auth) { return snapshot(learner(auth)); }
    Map<String,Object> snapshot(Learner l) {
        var today=l.today(); int streak=0;
        var day=l.activity.containsKey(today)?today:today.minusDays(1);
        while(l.activity.containsKey(day)) { streak++; day=day.minusDays(1); }
        String prefix=l.course+":";
        var completed=new HashMap<String,Integer>();
        l.completed.forEach((k,v)->{if(k.startsWith(prefix)) completed.put(k.substring(prefix.length()),v);});
        var week=new ArrayList<Map<String,Object>>();
        for(int i=6;i>=0;i--) { var d=today.minusDays(i);week.add(Map.of("date",d.toString(),"xp",l.activity.getOrDefault(d,0))); }
        long words=catalog.course(l.course).units().stream().flatMap(u->u.lessons().stream()).filter(x->completed.containsKey(x.id())).flatMap(x->x.words().stream()).map(CourseCatalog.Word::term).distinct().count();
        var result=new HashMap<String,Object>();
        result.put("name",l.name);result.put("course",l.course);result.put("dailyGoal",l.dailyGoal);result.put("zone",l.zone);
        result.put("xp",l.activity.values().stream().mapToInt(Integer::intValue).sum());result.put("todayXp",l.activity.getOrDefault(today,0));result.put("streak",streak);result.put("week",week);result.put("completed",completed);result.put("wordsLearned",words);
        result.put("next",catalog.sequence(l.course).stream().filter(id->!completed.containsKey(id)).findFirst().orElse("complete"));
        return result;
    }
    @Transactional
    public Map<String,Object> update(String auth,String name,String course,int dailyGoal,String zone) {
        catalog.course(course);validateZone(zone);var l=locked(auth);
        l.name=name.trim();l.course=course;l.dailyGoal=dailyGoal;l.zone=zone;
        return snapshot(l);
    }
    void requireUnlocked(Learner l,String id) {
        var sequence=catalog.sequence(l.course)
        if (id.startsWith('num-')) {
            def unit = catalog.course(l.course).units().find { u -> u.lessons().any { it.id() == id } || u.id() + '-game' == id }
            if (!unit) throw new ApiException(404, 'Number activity not found.')
            sequence = unit.lessons().collect { it.id() } + [unit.id() + '-game']
        }
        int index=sequence.indexOf(id);
        if(index<0) throw new ApiException(404,"Activity not found.");
        for(int i=0;i<index;i++) if(!l.completed.containsKey(l.course+":"+sequence.get(i))) throw new ApiException(403,"Finish the previous lesson or level challenge to unlock this activity.");
    }
    @Transactional(readOnly=true)
    public Map<String,Object> exercise(String auth,String id,boolean game) {
        var l=learner(auth);requireUnlocked(l,game?id+"-game":id);
        var questions=game?catalog.unit(l.course,id).game():catalog.lesson(l.course,id).questions();
        return Map.of("id",id,"title",game?catalog.unit(l.course,id).title()+" challenge":catalog.lesson(l.course,id).title(),"questions",CourseCatalog.publicQuestions(questions));
    }
    @Transactional
    public Map<String,Object> submit(String auth,String id,boolean game,List<String> answers) {
        var l=locked(auth);String exercise=game?id+"-game":id;requireUnlocked(l,exercise);
        l.lastActiveAt = Instant.now()
        var questions=game?catalog.unit(l.course,id).game():catalog.lesson(l.course,id).questions();
        if(answers.any { it == null || it.length() > 300 } || answers.size()!=questions.size()) throw new ApiException(400,"Please answer every question.");
        int correct=0;var feedback=new ArrayList<Map<String,Object>>();
        for(int i=0;i<questions.size();i++) {
            var q=questions.get(i);var expected=q.options().get(q.answer());boolean ok=expected.equals(answers.get(i));if(ok)correct++;
            feedback.add(Map.of("correct",ok,"answer",expected,"explanation",q.explanation(),"prompt",q.prompt()));
        }
        l.activity.putIfAbsent(l.today(), 0);
        int score=(int)Math.round(correct*100.0/questions.size());boolean passed=score>=70;
        String key=l.course+":"+exercise;boolean first=passed&&!l.completed.containsKey(key);
        int xp=first?(game?60:30):0;
        if(passed) { l.completed.merge(key,score,Math::max);if(first)l.award(xp); }
        return Map.of("passed",passed,"score",score,"correct",correct,"total",questions.size(),"xpEarned",xp,"feedback",feedback,"dashboard",snapshot(l));
    }
    @Transactional(readOnly=true)
    Map check(String auth, String id, boolean game, int index, String answer) {
        def l = learner(auth); requireUnlocked(l, game ? id + '-game' : id)
        def questions = game ? catalog.unit(l.course, id).game() : catalog.lesson(l.course, id).questions()
        if (index < 0 || index >= questions.size()) throw new ApiException(400, 'Invalid question.')
        def q = questions[index]; String expected = q.options()[q.answer()]
        [correct: expected == answer, answer: expected, explanation: q.explanation()]
    }
    @Transactional
    public int chatActivity(String auth) {
        var l=locked(auth);
        l.lastActiveAt = Instant.now()
        if(l.chatDays.add(l.today())) { l.award(10);return 10; }
        return 0;
    }
}
