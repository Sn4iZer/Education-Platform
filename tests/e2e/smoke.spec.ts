import { expect, test } from "@playwright/test";

const pages = [
  { locale: "fr", dir: "ltr", heading: "Bientôt disponible" },
  { locale: "en", dir: "ltr", heading: "Coming soon" },
  { locale: "ar", dir: "rtl", heading: "قريبًا" },
];

for (const { locale, dir, heading } of pages) {
  test(`${locale} home renders with the right language and direction`, async ({
    page,
  }) => {
    await page.goto(`/${locale}`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test("the language switcher changes language and direction", async ({
  page,
}) => {
  await page.goto("/fr");
  await page.getByRole("link", { name: "العربية" }).click();
  await expect(page).toHaveURL(/\/ar$/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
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
