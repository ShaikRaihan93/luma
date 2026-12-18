import { test, expect } from "@playwright/test";
import fs from "node:fs";
const courses = JSON.parse(
  fs.readFileSync(
    new URL("../../backend/src/main/resources/courses.json", import.meta.url),
  ),
);

const optionName = (text) =>
  new RegExp(
    "^Option [1-4]: " + text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$",
  );

test("the learning journey works, persists progress, switches courses, and supports conversations", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Spanish, in practice." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Nice to meet you/ }).first(),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Continue learning" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("heading", { name: "Words for this lesson." }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Ready? Let’s practise" }).click();
  await dialog.getByRole("button", { name: optionName("Hello") }).click();
  await dialog
    .getByRole("button", { name: "Review this lesson", exact: true })
    .click();
  await expect(
    dialog.getByText("Hola, me llamo Ana.", { exact: true }),
  ).toBeVisible();
  await dialog
    .getByRole("button", { name: "Back to question", exact: true })
    .click();
  await expect(
    dialog.getByRole("button", { name: optionName("Hello") }),
  ).toHaveClass(/selected/);
  const first = courses[0].units[0].lessons[0];
  for (let i = 0; i < first.questions.length; i++) {
    const q = first.questions[i];
    await dialog
      .getByRole("button", {
        name: new RegExp(
          q.options[q.answer].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        ),
      })
      .click();
    await dialog
      .getByRole("button", { name: "Check answer", exact: true })
      .click();
    await expect(dialog.locator(".answer-feedback")).toBeVisible();
    await dialog
      .getByRole("button", {
        name:
          i === first.questions.length - 1
            ? "See how you did"
            : "Next question",
      })
      .click();
  }
  await expect(dialog.getByText("100%", { exact: true })).toBeVisible();
  await expect(dialog.getByText("+30", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Back to my journey" }).click();
  await expect(
    page.getByRole("button", { name: /Nice to meet you/ }).first(),
  ).toBeEnabled();
  await page.reload();
  await expect(
    page.getByRole("button", { name: /Hello, world/ }).first(),
  ).toContainText("100%");
  await page
    .getByRole("button", { name: "Conversation", exact: false })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Let’s talk." }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Your reply" })
    .fill("Me llamo Alex.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.getByText("Me llamo Alex.", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.locator(".message-row.assistant")).toHaveCount(2);
  await expect(
    page.getByText(
      "Guided practice · Scripted replies, limited grammar checks",
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: /The corner café/ }).click();
  await expect(
    page.getByText("¡Hola! ¿Qué quieres beber?", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Spanish", exact: false })
    .first()
    .click();
  await page
    .locator(".course-popover")
    .getByRole("button", { name: /German/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "German, in practice." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Nice to meet you/ }).first(),
  ).toBeDisabled();
  await page.getByRole("button", { name: /My wordbook/ }).click();
  await page
    .getByRole("textbox", { name: "Search your wordbook" })
    .fill("Wasser");
  await expect(page.locator(".word-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Save Wasser" }).click();
  await page.getByRole("button", { name: "Favourites", exact: true }).click();
  await expect(page.locator(".word-card")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("grammar, both game rounds, and the next level unlock work together", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Continue learning" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue learning" }).click();
  await expect(
    page.getByRole("heading", { name: "Words for this lesson." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  const token = await page.evaluate(() => localStorage.getItem("luma-token"));
  const headers = { Authorization: `Bearer ${token}` };
  const course = courses[0],
    unit = course.units[0];
  for (const l of unit.lessons.slice(0, 2)) {
    const res = await request.post(`/api/lessons/${l.id}/submit`, {
      headers,
      data: { answers: l.questions.map((q) => q.options[q.answer]) },
    });
    expect(res.ok()).toBeTruthy();
  }
  await page.reload();
  await page.getByRole("button", { name: "Continue learning" }).click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText("Meet ser: to be", { exact: true }).first(),
  ).toBeVisible();
  await expect(dialog.getByText(/Use soy with yo/)).toBeVisible();
  await dialog.getByRole("button", { name: "Ready? Let’s practise" }).click();
  for (const [i, q] of unit.lessons[2].questions.entries()) {
    await dialog
      .getByRole("button", { name: optionName(q.options[q.answer]) })
      .click();
    await dialog
      .getByRole("button", { name: "Check answer", exact: true })
      .click();
    await expect(dialog.locator(".answer-feedback")).toBeVisible();
    await dialog
      .getByRole("button", {
        name: i === 3 ? "See how you did" : "Next question",
      })
      .click();
  }
  await expect(dialog.getByText("100%", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Back to my journey" }).click();
  await page.getByRole("button", { name: "Continue learning" }).click();
  await dialog.getByRole("button", { name: "Let’s play", exact: true }).click();
  for (const w of unit.lessons[0].words) {
    await dialog
      .locator(".match-grid>div")
      .first()
      .getByRole("button", { name: w.term, exact: true })
      .click();
    await dialog
      .locator(".match-grid>div")
      .last()
      .getByRole("button", { name: w.translation, exact: true })
      .click();
  }
  await dialog.getByRole("button", { name: "On to phrase quest" }).click();
  for (const [i, q] of unit.game.slice(4).entries()) {
    await dialog
      .getByRole("button", { name: optionName(q.options[q.answer]) })
      .click();
    await dialog
      .getByRole("button", { name: "Check answer", exact: true })
      .click();
    await expect(dialog.locator(".answer-feedback")).toBeVisible();
    await dialog
      .getByRole("button", {
        name: i === 3 ? "See how you did" : "Next question",
      })
      .click();
  }
  await expect(dialog.getByText("100%", { exact: true })).toBeVisible();
  await expect(dialog.getByText("+60", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Back to my journey" }).click();
  await expect(
    page.getByRole("button", { name: /Something to sip/ }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Continue learning" }).click();
  await expect(
    dialog.getByRole("heading", { name: "Something to sip", exact: true }),
  ).toBeVisible();
});

test("responsive layouts, preferences, flashcards and all pages render without horizontal overflow", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Continue learning" }),
  ).toBeVisible();
  await page.screenshot({
    path: "../docs/luma-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const id of [
    "learn",
    "numbers",
    "speak",
    "arcade",
    "words",
    "progress",
  ]) {
    await page
      .locator(".mobile-nav")
      .getByRole("button", {
        name:
          id === "learn"
            ? "Learn"
            : id === "numbers"
              ? "Numbers"
              : id === "speak"
                ? "Conversation"
                : id === "arcade"
                  ? "Play & practise"
                  : id === "words"
                    ? "My wordbook"
                    : "My progress",
        exact: true,
      })
      .click();
    await expect(page.locator(".page-heading h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
  }
  await page
    .locator(".mobile-nav")
    .getByRole("button", { name: "Learn", exact: true })
    .click();
  await page.screenshot({
    path: "../docs/luma-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  await page
    .getByRole("button", { name: "Edit your learning profile" })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Your name").fill("Sam");
  await dialog.getByRole("button", { name: "Save my preferences" }).click();
  await expect(page.locator(".profile strong")).toHaveText("Sam");
  await page
    .locator(".mobile-nav")
    .getByRole("button", { name: "My wordbook", exact: true })
    .click();
  await page.getByRole("button", { name: "Flashcards", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Flip flashcard" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Flip flashcard" }).click();
  await page.getByRole("button", { name: "Next word" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("German has 20 core levels and independent number lessons", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Spanish", exact: false })
    .first()
    .click();
  await page
    .locator(".course-popover")
    .getByRole("button", { name: /German/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "German, in practice." }),
  ).toBeVisible();
  await expect(page.locator(".unit-card")).toHaveCount(20);
  await page
    .getByRole("button", { name: "Level 20: Ready for real life", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /Polite requests with würde/ }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Level 1: First words", exact: true })
    .click();
  await page.evaluate(() => window.scrollTo(0, 0));
  const toastClose = page.getByRole("button", { name: "Dismiss notification" });
  if (await toastClose.count()) await toastClose.click();
  await page.screenshot({
    path: "../docs/luma-german-desktop.png",
    fullPage: false,
    animations: "disabled",
  });
  await page
    .locator(".sidebar nav")
    .getByRole("button", { name: "Numbers", exact: true })
    .click();
  await expect(page.locator(".number-module")).toHaveCount(4);
  await page
    .getByRole("button", { name: "Start module", exact: true })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("null", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Ready? Let’s practise" }).click();
  const lesson = courses
    .find((c) => c.id === "de")
    .units.find((u) => u.id === "num-counting").lessons[0];
  for (const [i, q] of lesson.questions.entries()) {
    await dialog
      .getByRole("button", { name: optionName(q.options[q.answer]) })
      .click();
    await dialog
      .getByRole("button", { name: "Check answer", exact: true })
      .click();
    await expect(dialog.locator(".answer-feedback")).toBeVisible();
    await dialog
      .getByRole("button", {
        name:
          i === lesson.questions.length - 1
            ? "See how you did"
            : "Next question",
      })
      .click();
  }
  await expect(dialog.getByText("100%", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Back to my journey" }).click();
  await expect(
    page.getByRole("button", { name: "Continue module", exact: true }).first(),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});

test("admin authentication, analytics, search and sign-out work", async ({
  page,
}) => {
  test.skip(
    !process.env.ADMIN_E2E_PASSWORD,
    "Set ADMIN_E2E_PASSWORD to test the protected admin panel.",
  );
  await page.goto("/#admin");
  await expect(
    page.getByRole("heading", { name: "Administration." }),
  ).toBeVisible();
  await page.getByLabel("Admin password").fill(process.env.ADMIN_E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Platform overview." }),
  ).toBeVisible();
  await expect(page.locator(".admin-stat")).toHaveCount(4);
  await expect(page.locator(".admin-course-bars>div")).toHaveCount(4);
  await page.screenshot({
    path: "../docs/luma-admin.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Users", exact: true }).click();
  await expect(page.getByRole("table")).toBeVisible();
  await page
    .getByRole("textbox", { name: "Search users" })
    .fill("no-user-with-this-name-12345");
  await expect(
    page.getByText("No profiles found.", { exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Administration." }),
  ).toBeVisible();
});
