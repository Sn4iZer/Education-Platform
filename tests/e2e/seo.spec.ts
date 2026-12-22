import { expect, test } from "@playwright/test";

test("the sitemap lists reachable, indexable pages", async ({
  page,
  request,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Same result on any device");
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
  expect(urls.length).toBeGreaterThan(10);
  expect(xml).toContain('hreflang="x-default"');

  for (const url of urls) {
    const { pathname } = new URL(url);
    const response = await page.goto(pathname);
    expect(response?.status(), pathname).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp(`${pathname}$`),
    );
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  }
});

test("untranslated Arabic pages point to the French original", async ({
  page,
}) => {
  await page.goto("/ar/pricing");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/fr\/pricing$/,
  );
});

test("course and FAQ pages have valid structured data", async ({ page }) => {
  for (const [path, type] of [
    ["/fr/courses/python-basics", "Course"],
    ["/fr/faq", "FAQPage"],
  ]) {
    await page.goto(path);
    const json = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(JSON.parse(json ?? "")).toMatchObject({
      "@context": "https://schema.org",
      "@type": type,
    });
  }
});

test("private pages stay out of search", async ({ page, request }) => {
  await page.goto("/fr/login");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /*/dashboard");
  expect(robots).toContain("/sitemap.xml");
});

test("the social preview image loads", async ({ page, request }) => {
  await page.goto("/fr");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /\/og\.png$/,
  );
  const image = await request.get("/og.png");
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toBe("image/png");
});
