package com.luma

import org.springframework.stereotype.Service
import org.springframework.jdbc.core.JdbcTemplate
import java.time.*

@Service
class AdminService {
    final JdbcTemplate db
    final CourseCatalog catalog
    final AccountService accounts
    AdminService(JdbcTemplate db, CourseCatalog catalog, AccountService accounts) { this.db=db;this.catalog=catalog;this.accounts=accounts }
    Map login(String password, String address, String username = 'owner') { accounts.login(username,password,address,true) }
    void authenticate(String auth) { accounts.principal(auth,'ADMIN') }
    void logout(String auth) {
        def user=accounts.principal(auth,'ADMIN');accounts.audit(user.username as String,'SIGN_OUT');accounts.logout(auth)
    }
    private static String date(Object value) { value == null ? null : value.toString().replace(' ', 'T') + (value.toString().contains(' ') ? 'Z' : '') }
    private static Map row(Map r) {
        [id:r.public_id ?: 'legacy-' + (r.token_hash as String).take(12),name:r.name,course:r.course,dailyGoal:r.daily_goal,
         xp:r.total_xp,lessonsCompleted:r.lesson_count,challengesCompleted:r.challenge_count,
         createdAt:date(r.created_at),lastActiveAt:date(r.last_active_at),lastActivityDate:r.last_day?.toString(),timeZone:r.zone]
    }
    private static final String PROFILES = '''SELECT l.*,
        COALESCE(a.total_xp,0) AS total_xp, a.last_day,
        COALESCE(c.lesson_count,0) AS lesson_count, COALESCE(c.challenge_count,0) AS challenge_count
        FROM learner l LEFT JOIN (SELECT learner_id,SUM(xp) AS total_xp,MAX(activity_date) AS last_day FROM learner_activity GROUP BY learner_id) a ON a.learner_id=l.token_hash
        LEFT JOIN (SELECT learner_id,SUM(CASE WHEN exercise_id LIKE '%-game' THEN 0 ELSE 1 END) AS lesson_count,
        SUM(CASE WHEN exercise_id LIKE '%-game' THEN 1 ELSE 0 END) AS challenge_count FROM learner_completions GROUP BY learner_id) c ON c.learner_id=l.token_hash'''
    Map analytics() {
        LocalDate today=LocalDate.now(ZoneOffset.UTC)
        def completion=db.queryForMap("SELECT COALESCE(SUM(CASE WHEN exercise_id LIKE '%-game' THEN 0 ELSE 1 END),0) AS lessons, COALESCE(SUM(CASE WHEN exercise_id LIKE '%-game' THEN 1 ELSE 0 END),0) AS challenges,COALESCE(AVG(score),0) AS accuracy FROM learner_completions")
        long active=db.queryForObject('SELECT COUNT(*) FROM learner WHERE last_active_at >= ?',Long,java.sql.Timestamp.from(today.atStartOfDay(ZoneOffset.UTC).toInstant()))
        long activeWeek=db.queryForObject('SELECT COUNT(*) FROM learner WHERE last_active_at >= ?',Long,java.sql.Timestamp.from(today.minusDays(6).atStartOfDay(ZoneOffset.UTC).toInstant()))
        def daily=db.queryForList('SELECT activity_date,SUM(xp) AS xp,COUNT(*) AS profiles FROM learner_activity WHERE activity_date BETWEEN ? AND ? GROUP BY activity_date',java.sql.Date.valueOf(today.minusDays(6)),java.sql.Date.valueOf(today))
        def courses=catalog.all().collect { c ->
            String pattern=c.id()+':%'
            [id:c.id(),name:c.name(),selectedBy:db.queryForObject('SELECT COUNT(*) FROM learner WHERE course=?',Long,c.id()),
             learnersWithProgress:db.queryForObject('SELECT COUNT(DISTINCT learner_id) FROM learner_completions WHERE exercise_id LIKE ?',Long,pattern),
             completedActivities:db.queryForObject('SELECT COUNT(*) FROM learner_completions WHERE exercise_id LIKE ?',Long,pattern),
             coreLevels:c.units().count{!it.id().startsWith('num-')},numberModules:c.units().count{it.id().startsWith('num-')}]
        }
        [generatedAt:Instant.now().toString(),reportingZone:'UTC',
         totals:[profiles:db.queryForObject('SELECT COUNT(*) FROM learner',Long),activeToday:active,activeLast7Days:activeWeek,
                 xp:db.queryForObject('SELECT COALESCE(SUM(xp),0) FROM learner_activity',Long),completedLessons:completion.lessons,completedChallenges:completion.challenges,averageAccuracy:Math.round((completion.accuracy as Number).doubleValue())],
         activity:(6..0).collect { offset -> def day=today.minusDays(offset);def r=daily.find{it.activity_date.toString()==day.toString()};[date:day.toString(),xp:r?.xp ?: 0,activeProfiles:r?.profiles ?: 0] },
         courses:courses,recentProfiles:db.queryForList(PROFILES+' ORDER BY l.created_at DESC LIMIT 8').collect{row(it)}]
    }
    Map users(String query,int page) {
        if(page<0 || page>100000 || query.size()>80) throw new ApiException(400,'Invalid search or page.')
        String pattern='%'+query.trim().toLowerCase(Locale.ROOT).replace('!','!!').replace('%','!%').replace('_','!_')+'%'
        String where=" WHERE LOWER(l.name) LIKE ? ESCAPE '!' OR LOWER(l.course) LIKE ? ESCAPE '!'"
        long total=db.queryForObject('SELECT COUNT(*) FROM learner l'+where,Long,pattern,pattern)
        def rows=db.queryForList(PROFILES+where+' ORDER BY total_xp DESC,l.name,l.token_hash LIMIT 25 OFFSET ?',pattern,pattern,page*25)
        [users:rows.collect{row(it)},total:total,page:page,pageSize:25,totalPages:Math.max(1,(int)Math.ceil(total/25d))]
    }
}
