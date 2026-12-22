import { randomUUID } from "node:crypto";
import { basename, join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PYODIDE_URL } from "@/lib/python/protocol";
import { must, service } from "../rls/helpers";

const lesson = "/practice/python-basics/py-basics-w1-first-program";
const hello = `${lesson}/py-basics-w1-hello`;
const greeting =
  "/practice/python-basics/py-basics-w1-input-output/py-basics-w1-greeting";

// Python takes a few seconds to start.
test.setTimeout(90_000);
const pythonTimeout = { timeout: 30_000 };

// Serve the same Python files from the installed package instead of the CDN, so
// tests do not depend on the connection. A unit test keeps both versions equal.
test.beforeEach(async ({ context }) => {
  await context.route(`${PYODIDE_URL}**`, (route) =>
    route.fulfill({
      path: join("node_modules/pyodide", basename(route.request().url())),
      headers: { "access-control-allow-origin": "*" },
    }),
  );
});

const editor = (page: Page) =>
  page.getByRole("textbox", { name: "Python code editor" });

async function writeCode(page: Page, code: string) {
  await editor(page).click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  // Pasting avoids automatic indentation, like a learner pasting code.
  await editor(page).evaluate((element, text) => {
    const data = new DataTransfer();
    data.setData("text/plain", text);
    element.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: data,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, code);
}

/** The program's output, not the same text typed in the editor. */
const output = (page: Page) =>
  page.locator("section").filter({ hasText: "Output" }).locator("pre");

const run = (page: Page) =>
  page.getByRole("button", { name: "Run", exact: true }).click();
const check = (page: Page) =>
  page.getByRole("button", { name: "Check", exact: true }).click();

test("a visitor finds, fixes and solves an exercise without an account", async ({
  page,
}) => {
  await page.goto("/en/practice");
  await page.getByRole("link", { name: "Say hello" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Say hello");

  await writeCode(page, 'print("Hello")');
  await check(page);
  await expect(page.getByText("0 of 1 tests passed")).toBeVisible(
    pythonTimeout,
  );
  await expect(page.getByText("Your result")).toBeVisible();

  await writeCode(page, 'print("Salam, Python!")');
  await check(page);
  await expect(page.getByText("Well done, all tests pass.")).toBeVisible();

  await page.goto("/en/practice");
  const row = page.getByRole("listitem").filter({ hasText: "Say hello" });
  await expect(row.getByText("Solved")).toBeVisible();

  await page.goto(`/en${hello}`);
  await expect(editor(page)).toContainText('print("Salam, Python!")');
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(editor(page)).not.toContainText("Salam");
});

test("an endless loop is stopped and the page stays usable", async ({
  page,
}) => {
  await page.goto(`/en${hello}`);
  await writeCode(page, "while True:\n    pass");
  await run(page);
  await expect(page.getByText("Running...")).toBeVisible(pythonTimeout);

  // The page still reacts while Python is stuck.
  await page.getByRole("button", { name: "Show a hint" }).click();
  await expect(page.getByText("Hint 1.")).toBeVisible();

  await expect(page.getByText("ran for 10 seconds")).toBeVisible({
    timeout: 20_000,
  });
  await writeCode(page, 'print("back again")');
  await run(page);
  await expect(output(page)).toHaveText(/back again/, pythonTimeout);
});

test("an error is explained and its line is marked", async ({ page }) => {
  await page.goto(`/en${hello}`);
  await writeCode(page, 'name = "Sara"\nif name == "Sara"\n    print(name)');
  await run(page);
  await expect(page.getByText("SyntaxError: expected ':'")).toBeVisible(
    pythonTimeout,
  );
  await expect(page.getByText("Line 2.")).toBeVisible();
  await expect(page.locator(".cm-errorLine")).toHaveText('if name == "Sara"');
});

test("everything fits on a small phone in French", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`/fr${greeting}`);
  await expect(page.getByRole("textbox", { name: "Éditeur" })).toBeVisible();
  for (const name of ["Exécuter", "Vérifier", "Annuler", "Recommencer"]) {
    const box = await page.getByRole("button", { name }).boundingBox();
    expect(box!.x + box!.width, name).toBeLessThanOrEqual(360);
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("input() reads the answers box", async ({ page }) => {
  await page.goto(`/en${greeting}`);
  await writeCode(page, 'name = input("Name: ")\nprint(f"Salam {name}!")');
  await page.getByLabel("What the program will read").fill("Yassine");
  await run(page);
  await expect(page.getByText("Salam Yassine!")).toBeVisible(pythonTimeout);

  await check(page);
  await expect(page.getByText("Well done, all tests pass.")).toBeVisible();
  await expect(page.getByText("Hidden test")).toBeVisible();
});

test("a failed Python download can be retried", async ({ page, context }) => {
  await context.route("**/pyodide.mjs", (route) => route.abort());
  await page.goto(`/en${hello}`);
  await run(page);
  await expect(page.getByText("could not be downloaded")).toBeVisible(
    pythonTimeout,
  );

  await context.unroute("**/pyodide.mjs");
  await writeCode(page, 'print("online")');
  await run(page);
  await expect(output(page)).toHaveText(/online/, pythonTimeout);
});

test("pages never contain solutions", async ({ request }) => {
  const { data } = await service
    .from("exercises")
    .select(
      "slug, exercise_solutions (solution_code, explanation_md), lessons (slug)",
    )
    .like("slug", "py-basics-w1-%")
    .throwOnError();
  expect(data).toHaveLength(10);
  for (const { slug, lessons, exercise_solutions } of data) {
    const page = await request.get(
      `/en/practice/python-basics/${lessons.slug}/${slug}`,
    );
    const html = await page.text();
    const explanation = exercise_solutions?.explanation_md as { en: string };
    expect(html).toContain("<h1");
    expect(html, slug).not.toContain(explanation.en.slice(0, 40));
    expect(html, slug).not.toContain("solution_code");
  }
});

test("a paid exercise shows a lock and leaks nothing", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Same result on any device");
  const slug = `paid-${randomUUID()}`;
  const secret = `secret-${randomUUID()}`;
  const paidLesson = await must(
    service
      .from("lessons")
      .select("id, slug")
      .eq("slug", "py-basics-w3-loops")
      .single(),
  );
  const exercise = await must(
    service
      .from("exercises")
      .insert({ lesson_id: paidLesson.id, slug, title: { en: "Paid" } })
      .select("id")
      .single(),
  );
  try {
    await must(
      service
        .from("exercise_content")
        .insert({ exercise_id: exercise.id, statement_md: { en: secret } })
        .select(),
    );
    await page.goto(`/en/practice/python-basics/${paidLesson.slug}/${slug}`);
    await expect(
      page.getByRole("heading", { name: "for enrolled students" }),
    ).toBeVisible();
    expect(await page.content()).not.toContain(secret);
  } finally {
    await must(
      service.from("exercises").delete().eq("id", exercise.id).select(),
    );
  }
});
