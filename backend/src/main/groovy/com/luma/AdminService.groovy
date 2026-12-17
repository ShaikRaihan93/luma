package com.luma

import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.security.MessageDigest
import java.security.SecureRandom
import java.nio.charset.StandardCharsets
import java.time.*
import java.util.concurrent.ConcurrentHashMap

@Service
class AdminService {
    private final LearnerRepository repository
    private final CourseCatalog catalog
    private final Map<String, Instant> sessions = new ConcurrentHashMap<>()
    private final Map<String, Deque<Long>> attempts = new ConcurrentHashMap<>()
    @Value('${luma.admin-password}') String password

    AdminService(LearnerRepository repository, CourseCatalog catalog) {
        this.repository = repository
        this.catalog = catalog
    }

    Map login(String supplied, String address) {
        if (!password || password.size() < 16 || password == 'choose-a-long-admin-password') throw new ApiException(503, 'Admin access has not been configured.')
        def queue = attempts.computeIfAbsent(address) { new ArrayDeque<Long>() }
        synchronized (queue) {
            long now = System.currentTimeMillis()
            while (!queue.empty && queue.peekFirst() < now - 60000) queue.removeFirst()
            if (queue.size() >= 5) throw new ApiException(429, 'Too many sign-in attempts. Try again in a minute.')
            queue.addLast(now)
        }
        if (!MessageDigest.isEqual(LearningService.hash(supplied).getBytes(StandardCharsets.UTF_8), LearningService.hash(password).getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(401, 'Incorrect admin password.')
        }
        sessions.entrySet().removeIf { it.value.isBefore(Instant.now()) }
        if (sessions.size() >= 100) throw new ApiException(429, 'Too many active admin sessions.')
        byte[] bytes = new byte[32]
        new SecureRandom().nextBytes(bytes)
        String token = Base64.urlEncoder.withoutPadding().encodeToString(bytes)
        Instant expiry = Instant.now().plusSeconds(8 * 60 * 60)
        sessions[LearningService.hash(token)] = expiry
        [token: token, expiresAt: expiry.toString()]
    }

    void authenticate(String authorization) {
        if (!authorization?.startsWith('Bearer ') || authorization.size() > 100) throw new ApiException(401, 'Please sign in to admin.')
        String hash = LearningService.hash(authorization.substring(7))
        Instant expires = sessions[hash]
        if (!expires || !expires.isAfter(Instant.now())) {
            sessions.remove(hash)
            throw new ApiException(401, 'Your admin session has expired. Please sign in again.')
        }
    }

    void logout(String authorization) {
        authenticate(authorization)
        sessions.remove(LearningService.hash(authorization.substring(7)))
    }

    private static int xp(Learner learner) { learner.activity.values().sum(0) as int }
    private static String id(Learner learner) { learner.publicId ?: 'legacy-' + learner.tokenHash.take(12) }
    private static Map row(Learner learner) {
        [id: id(learner), name: learner.name, course: learner.course, dailyGoal: learner.dailyGoal,
         xp: xp(learner), lessonsCompleted: learner.completed.keySet().count { !it.endsWith('-game') },
         challengesCompleted: learner.completed.keySet().count { it.endsWith('-game') },
         createdAt: learner.createdAt?.toString(), lastActiveAt: learner.lastActiveAt?.toString(),
         lastActivityDate: learner.activity.keySet().max()?.toString(), timeZone: learner.zone]
    }

    @Transactional(readOnly = true)
    Map analytics() {
        def all = repository.findAll()
        LocalDate today = LocalDate.now(ZoneOffset.UTC)
        def scores = all.collectMany { it.completed.values().toList() }
        def days = (6..0).collect { offset ->
            LocalDate date = today.minusDays(offset)
            [date: date.toString(), xp: all.collect { it.activity.getOrDefault(date, 0) }.sum(0),
             activeProfiles: all.count { it.activity.containsKey(date) }]
        }
        def courseStats = catalog.all().collect { course ->
            String prefix = course.id() + ':'
            def completed = all.collectMany { it.completed.keySet().findAll { key -> key.startsWith(prefix) }.toList() }
            [id: course.id(), name: course.name(), selectedBy: all.count { it.course == course.id() },
             learnersWithProgress: all.count { it.completed.keySet().any { key -> key.startsWith(prefix) } },
             completedActivities: completed.size(), coreLevels: course.units().count { !it.id().startsWith('num-') },
             numberModules: course.units().count { it.id().startsWith('num-') }]
        }
        [generatedAt: Instant.now().toString(),
         totals: [profiles: all.size(), activeToday: all.count { it.activity.containsKey(it.today()) || it.lastActiveAt?.atZone(ZoneId.of(it.zone))?.toLocalDate() == it.today() },
                  activeLast7Days: all.count { learner -> learner.activity.keySet().any { !it.isBefore(learner.today().minusDays(6)) } },
                  xp: all.collect { xp(it) }.sum(0), completedLessons: all.collect { it.completed.keySet().count { key -> !key.endsWith('-game') } }.sum(0),
                  completedChallenges: all.collect { it.completed.keySet().count { key -> key.endsWith('-game') } }.sum(0),
                  averageAccuracy: scores.empty ? 0 : Math.round(scores.sum(0) * 1d / scores.size())],
         activity: days, courses: courseStats,
         recentProfiles: all.sort { a, b -> (b.createdAt ?: Instant.EPOCH) <=> (a.createdAt ?: Instant.EPOCH) }.take(8).collect { row(it) }]
    }

    @Transactional(readOnly = true)
    Map users(String query, int page) {
        if (page < 0 || query.size() > 80) throw new ApiException(400, 'Invalid search or page.')
        String search = query.toLowerCase(Locale.ROOT).trim()
        def all = repository.findAll().findAll { !search || it.name.toLowerCase(Locale.ROOT).contains(search) || it.course.contains(search) }
        all.sort { a, b -> xp(b) <=> xp(a) ?: a.name <=> b.name }
        int pageSize = 25
        [users: all.drop(page * pageSize).take(pageSize).collect { row(it) }, total: all.size(), page: page, pageSize: pageSize,
         totalPages: Math.max(1, (int) Math.ceil(all.size() / (double) pageSize))]
    }
}
