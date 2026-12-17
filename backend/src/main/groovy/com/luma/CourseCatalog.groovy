package com.luma;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.util.*;

@Component
public class CourseCatalog {
    public record Word(String term, String translation, String pronunciation, String example, String exampleMeaning) {}
    public record Question(String prompt, List<String> options, int answer, String explanation, String audio) {}
    public record Grammar(String title, String rule, List<String> examples) {}
    public record Lesson(String id, String title, String description, List<Word> words, List<Question> questions, Grammar grammar) {}
    public record Unit(String id, String title, String subtitle, String color, String icon, List<Lesson> lessons, List<Question> game) {}
    public record Course(String id, String name, String nativeName, String flag, String locale, List<Unit> units) {}
    private final List<Course> courses;
    public CourseCatalog(ObjectMapper mapper) throws IOException {
        try (var in = new ClassPathResource("courses.json").getInputStream()) {
            courses = mapper.readValue(in, Course[].class).toList().asImmutable();
        }
    }
    public List<Course> all() { return courses; }
    public Course course(String id) {
        return courses.stream().filter(c -> c.id().equals(id)).findFirst().orElseThrow(() -> new ApiException(404, "Course not found."));
    }
    public Lesson lesson(String course, String id) {
        return this.course(course).units().stream().flatMap(u -> u.lessons().stream()).filter(l -> l.id().equals(id)).findFirst().orElseThrow(() -> new ApiException(404,"Lesson not found."));
    }
    public Unit unit(String course, String id) {
        return this.course(course).units().stream().filter(u -> u.id().equals(id)).findFirst().orElseThrow(() -> new ApiException(404,"Level not found."));
    }
    public List<String> sequence(String id) {
        var result = new ArrayList<String>();
        for (var u : course(id).units()) { u.lessons().forEach(l -> result.add(l.id())); result.add(u.id()+"-game"); }
        return result;
    }
    public Map<String,Object> publicCatalog() {
        return Map.of("courses", courses.stream().map(c -> Map.of(
            "id",c.id(),"name",c.name(),"nativeName",c.nativeName(),"flag",c.flag(),"locale",c.locale(),
            "units",c.units().stream().map(u -> Map.of("id",u.id(),"title",u.title(),"subtitle",u.subtitle(),"color",u.color(),"icon",u.icon(),
                "lessons",u.lessons().stream().map(l -> Map.of("id",l.id(),"title",l.title(),"description",l.description(),"words",l.words(),"questionCount",l.questions().size(),"grammar",l.grammar()==null?Map.of():l.grammar())).toList(),"gameCount",u.game().size())).toList()
        )).toList());
    }
    public static List<Map<String,Object>> publicQuestions(List<Question> questions) {
        return questions.stream().map(q -> Map.<String,Object>of("prompt",q.prompt(),"options",q.options(),"audio",q.audio()==null?"":q.audio())).toList();
    }
}
