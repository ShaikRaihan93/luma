package com.luma

import org.springframework.stereotype.Component
import java.util.concurrent.ConcurrentHashMap

/** Bounded process-local burst protection. Use a shared gateway limit with multiple replicas. */
@Component
class RequestLimiter {
    private final Map<String, Deque<Long>> windows = new ConcurrentHashMap<>()
    void check(String key, int limit, long duration = 60000L) {
        long now = System.currentTimeMillis()
        if (windows.size() > 10000) {
            windows.entrySet().removeIf { entry -> synchronized(entry.value) { entry.value.empty || entry.value.peekLast() < now - 3600000L } }
            if (windows.size() > 10000 && !windows.containsKey(key)) throw new ApiException(429, 'Please try again later.')
        }
        def queue = windows.computeIfAbsent(key) { new ArrayDeque<Long>() }
        synchronized(queue) {
            while (!queue.empty && queue.peekFirst() <= now - duration) queue.removeFirst()
            if (queue.size() >= limit) throw new ApiException(429, 'Too many attempts. Please try again later.')
            queue.addLast(now)
        }
    }
}
