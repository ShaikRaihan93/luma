import { test, expect } from "@playwright/test";
import fs from "node:fs";
const courses = JSON.parse(
  fs.readFileSync(
    new URL("../../backend/src/main/resources/courses.json", import.meta.url),
  ),
);

test("preview creates no profile; keyboard answers show immediate server feedback", async ({
  page,
  request,
}) => {
  let creations = 0;
  page.on("request", (r) => {
    if (r.method() === "POST" && new URL(r.url()).pathname === "/api/session")
      creations++;
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Spanish, in practice." }),
  ).toBeVisible();
  expect(creations).toBe(0);
  expect(
    await page.evaluate(() => localStorage.getItem("luma-token")),
  ).toBeNull();
  await expect(
    page.getByRole("link", { name: "Administration", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Continue learning" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Ready? Let’s practise" }).click();
  await page.keyboard.press("1");
  await expect(dialog.locator(".answer-option").first()).toHaveClass(
    /selected/,
  );
  const first = courses[0].units[0].lessons[0].questions[0];
  const wrong = first.options.find((_, i) => i !== first.answer);
  await dialog.locator(".answer-option").filter({ hasText: wrong }).click();
  await dialog
    .getByRole("button", { name: "Check answer", exact: true })
    .click();
  await expect(dialog.locator(".answer-feedback")).toContainText(
    "Correct answer:",
  );
  await expect(dialog.locator(".answer-feedback")).toContainText(
    first.explanation,
  );
  await expect(dialog.locator(".answer-option").first()).toBeDisabled();
  const token = await page.evaluate(() => localStorage.getItem("luma-token"));
  const me = await request.get("/api/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  expect((await me.json()).xp).toBe(0);
  await dialog
    .getByRole("button", { name: "Next question", exact: true })
    .click();
  await expect(dialog.locator(".question-progress")).toContainText("2 / 4");
  expect(creations).toBe(1);
});

test("optional account carries progress to another browser and can sign out", async ({
  page,
  browser,
  request,
  baseURL,
}) => {
  const username = `e2e-${Date.now()}`;
  const password = "portable-test-password";
  await page.goto("/");
  await page.getByRole("button", { name: "Continue learning" }).click();
  await expect(
    page.getByRole("heading", { name: "Words for this lesson." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  const token = await page.evaluate(() => localStorage.getItem("luma-token"));
  const lesson = courses[0].units[0].lessons[0];
  expect(
    (
      await request.post(`/api/lessons/${lesson.id}/submit`, {
        headers: { Authorization: `Bearer ${token}` },
        data: { answers: lesson.questions.map((q) => q.options[q.answer]) },
      })
    ).ok(),
  ).toBeTruthy();
  await page.reload();
  await page
    .getByRole("button", { name: "Edit your learning profile" })
    .click();
  const panel = page.locator(".account-panel");
  await panel
    .getByRole("button", { name: "Create an optional account", exact: true })
    .click();
  await panel.getByLabel("Sign-in name", { exact: true }).fill(username);
  await panel.getByLabel("Password", { exact: true }).fill(password);
  await Promise.all([
    page.waitForResponse(
      (r) => new URL(r.url()).pathname === "/api/me" && r.status() === 200,
    ),
    panel
      .getByRole("button", { name: "Create account & save progress" })
      .click(),
  ]);
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("luma-account")))
    .toBe(username);
  await expect(
    page.getByRole("heading", { name: "Spanish, in practice." }),
  ).toBeVisible();
  const other = await browser.newContext({ baseURL });
  try {
    const second = await other.newPage();
    await second.goto("/");
    await second
      .getByRole("button", { name: "Edit your learning profile" })
      .click();
    const account = second.locator(".account-panel");
    await account.getByLabel("Sign-in name", { exact: true }).fill(username);
    await account.getByLabel("Password", { exact: true }).fill(password);
    await Promise.all([
      second.waitForResponse(
        (r) => new URL(r.url()).pathname === "/api/me" && r.status() === 200,
      ),
      account.getByRole("button", { name: "Sign in to your account" }).click(),
    ]);
    await expect
      .poll(() => second.evaluate(() => localStorage.getItem("luma-account")))
      .toBe(username);
    await expect(
      second.getByRole("button", { name: /Hello, world/ }).first(),
    ).toContainText("100%");
    await second
      .getByRole("button", { name: "Edit your learning profile" })
      .click();
    await expect(second.locator(".account-panel")).toContainText(
      `Signed in as ${username}`,
    );
    await second
      .getByRole("button", { name: "Sign out of this device" })
      .click();
    await expect(
      second.getByRole("heading", { name: "Spanish, in practice." }),
    ).toBeVisible();
    await expect
      .poll(async () => {
        try {
          return await second.evaluate(() =>
            localStorage.getItem("luma-token"),
          );
        } catch {
          return "reloading";
        }
      })
      .toBeNull();
  } finally {
    await other.close();
  }
});

test("375px chat fits above navigation, corrects known grammar and reviews honestly", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/#speak");
  await page
    .getByRole("textbox", { name: "Your reply" })
    .fill("Yo es de Inglaterra.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator(".correction")).toContainText("Soy de Inglaterra");
  await page
    .getByRole("button", { name: "Review conversation", exact: true })
    .click();
  await expect(page.locator(".conversation-review")).toContainText(
    "no fluency score",
  );
  await expect(page.locator(".conversation-review")).toContainText(
    "Soy de Inglaterra",
  );
  await page.getByRole("textbox", { name: "Your reply" }).fill("a".repeat(480));
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.locator(".message-row.user")).toHaveCount(2);
  const composer = page.locator(".chat-composer");
  await composer.scrollIntoViewIfNeeded();
  await expect
    .poll(async () =>
      page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    )
    .toBeTruthy();
  const rect = await composer.boundingBox();
  const nav = await page.locator(".mobile-nav").boundingBox();
  expect(rect.x).toBeGreaterThanOrEqual(0);
  expect(rect.x + rect.width).toBeLessThanOrEqual(375);
  expect(rect.y + rect.height).toBeLessThanOrEqual(nav.y);
  await page.screenshot({
    path: "../docs/luma-review-mobile.png",
    fullPage: true,
  });
});

test("German wordbook deduplicates repeated number terms after filtering", async ({
  page,
}) => {
  const warnings = [];
  page.on("console", (m) => {
    if (/same key|unique.*key/.test(m.text())) warnings.push(m.text());
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Spanish", exact: false })
    .first()
    .click();
  await page
    .locator(".course-popover")
    .getByRole("button", { name: /German/ })
    .click();
  await page
    .getByRole("button", { name: /My wordbook/ })
    .first()
    .click();
  const search = page.getByRole("textbox", { name: "Search your wordbook" });
  await search.fill("eins");
  await expect(
    page.getByRole("heading", { name: "eins", exact: true }),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Save eins", exact: true }).click();
  await search.fill("zwanzig");
  await expect(
    page.getByRole("heading", { name: "zwanzig", exact: true }),
  ).toHaveCount(1);
  await search.fill("eins");
  await expect(
    page.getByRole("button", { name: "Unsave eins", exact: true }),
  ).toHaveCount(1);
  expect(warnings).toEqual([]);
});
