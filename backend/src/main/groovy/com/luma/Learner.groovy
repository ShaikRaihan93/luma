package com.luma;

import jakarta.persistence.*;
import java.time.*;
import java.util.*;

@Entity
public class Learner {
    @Id String tokenHash;
    @Version Long version;
    String name;
    String course;
    int dailyGoal;
    String zone;
    String publicId = UUID.randomUUID().toString()
    Instant createdAt = Instant.now()
    Instant lastActiveAt
    @ElementCollection(fetch=FetchType.EAGER)
    @CollectionTable(name="learner_completions",joinColumns=@JoinColumn(name="learner_id"))
    @MapKeyColumn(name="exercise_id")
    @Column(name="score")
    Map<String,Integer> completed = new HashMap<>();
    @ElementCollection(fetch=FetchType.EAGER)
    @CollectionTable(name="learner_activity",joinColumns=@JoinColumn(name="learner_id"))
    @MapKeyColumn(name="activity_date")
    @Column(name="xp")
    Map<LocalDate,Integer> activity = new HashMap<>();
    @ElementCollection(fetch=FetchType.EAGER)
    @CollectionTable(name="learner_chat_days",joinColumns=@JoinColumn(name="learner_id"))
    Set<LocalDate> chatDays = new HashSet<>();
    protected Learner() {}
    Learner(String hash,String name,String course,int dailyGoal,String zone) {
        this.tokenHash=hash;this.name=name;this.course=course;this.dailyGoal=dailyGoal;this.zone=zone;
    }
    LocalDate today() { return LocalDate.now(ZoneId.of(zone)); }
    void award(int amount) { activity.merge(today(), amount, Integer::sum); lastActiveAt = Instant.now() }
}
