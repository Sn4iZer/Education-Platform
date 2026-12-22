import { expect, test, type Page } from "@playwright/test";

const paths = [
  "",
  "/start",
  "/courses",
  "/courses/python-basics",
  "/practice",
  "/practice/python-basics/py-basics-w1-first-program/py-basics-w1-hello",
  "/pricing",
  "/about",
  "/faq",
  "/contact",
  "/terms",
  "/privacy",
  "/refunds",
  "/cookies",
  "/login",
];

const horizontalOverflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );

for (const locale of ["fr", "en", "ar"]) {
  test(`every ${locale} page renders without errors or sideways scrolling`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });

    for (const path of paths) {
      await test.step(path || "/", async () => {
        const response = await page.goto(`/${locale}${path}`);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page.locator("html")).toHaveAttribute(
          "dir",
          locale === "ar" ? "rtl" : "ltr",
        );
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
        expect(await horizontalOverflow(page)).toBe(0);
      });
    }
    expect(errors).toEqual([]);
  });
}

test("the language switcher keeps the current page", async ({ page }) => {
  await page.goto("/fr/courses/python-basics");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/courses\/python-basics$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Python Basics",
  );
});

test("a visitor goes from the bio link to filtered exercises", async ({
  page,
}) => {
  await page.goto("/fr/start");
  await page.getByRole("link", { name: "Voir les exercices gratuits" }).click();
  await expect(page).toHaveURL(/\/fr\/practice$/);
  await expect(page.getByRole("status")).toHaveText("10 exercices");

  await page.getByLabel("Sujet").selectOption("errors");
  await expect(page.getByRole("status")).toHaveText("2 exercices");

  await page.getByLabel("Difficulté").selectOption("2");
  await expect(page.getByRole("status")).toHaveText("Aucun exercice");
  await page.getByRole("button", { name: "Effacer les filtres" }).click();
  await expect(page.getByRole("status")).toHaveText("10 exercices");
});

test("prices and the WhatsApp number come from the database", async ({
  page,
}) => {
  await page.goto("/fr/pricing");
  await expect(page.getByText(/^700\sMAD$/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Poser une question sur WhatsApp" }),
  ).toHaveAttribute("href", /^https:\/\/wa\.me\/212\d{9}\?text=/);
});

test("unknown URLs return a localized 404", async ({ page }) => {
  const response = await page.goto("/fr/does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Cette page n'existe pas" }),
  ).toBeVisible();
});

test("unknown courses show the not-found page and stay out of search", async ({
  page,
}) => {
  // The first visit streams a shell with status 200, so noindex is what matters.
  await page.goto(`/fr/courses/unknown-${Date.now()}`);
  await expect(
    page.getByRole("heading", { name: "Cette page n'existe pas" }),
  ).toBeVisible();
  await expect(
    page.locator('meta[name="robots"][content*="noindex"]').first(),
  ).toBeAttached();
});

test.describe("without a supported browser language", () => {
  test.use({ locale: "de-DE" });

  test("the root path falls back to French", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/fr$/);
  });
});

test("the health route responds", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBe(true);
  expect(await response.json()).toEqual({ status: "ok" });
});
