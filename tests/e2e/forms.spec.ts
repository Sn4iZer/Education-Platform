import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { must, service } from "../rls/helpers";

const coursePath = "/fr/courses/python-basics";
const randomIp = () =>
  Array.from({ length: 4 }, () => randomInt(1, 255)).join(".");

let email: string;

test.beforeEach(async ({ page }) => {
  email = `${randomUUID()}@example.test`;
  // Each test gets its own address, so rate limits do not leak between tests.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": randomIp() });
});

test.afterEach(async () => {
  await must(service.from("waitlist").delete().eq("email", email).select());
  await must(service.from("leads").delete().eq("email", email).select());
});

const waitlistRows = () =>
  must(
    service.from("waitlist").select("phone, locale, utm").eq("email", email),
  );

async function joinWaitlist(page: Page) {
  await page.getByLabel("Adresse e-mail").fill(email);
  await page
    .getByRole("button", { name: "Rejoindre la liste d'attente" })
    .click();
}

test("a visitor from a video joins the waitlist and keeps their source", async ({
  page,
}) => {
  await page.goto("/fr/start?utm_source=tiktok&utm_content=video-1");
  await page.getByRole("link", { name: "Voir les cours" }).click();
  await page.getByRole("link", { name: "Les bases de Python" }).click();
  await page.getByLabel("Téléphone (facultatif)").fill("06 12 34 56 78");
  await joinWaitlist(page);

  await expect(page.getByText("C'est noté.")).toBeVisible();
  expect(await waitlistRows()).toEqual([
    {
      phone: "06 12 34 56 78",
      locale: "fr",
      utm: {
        utm_source: "tiktok",
        utm_content: "video-1",
        landing_path: "/fr/start",
      },
    },
  ]);
});

test("joining twice succeeds without a duplicate", async ({ page }) => {
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.goto(coursePath);
    await joinWaitlist(page);
    await expect(page.getByText("C'est noté.")).toBeVisible();
  }
  expect(await waitlistRows()).toHaveLength(1);
});

test("an invalid email is explained and the input is kept", async ({
  page,
}) => {
  await page.goto(coursePath);
  const field = page.getByLabel("Adresse e-mail");
  await field.fill("amina@example");
  await page
    .getByRole("button", { name: "Rejoindre la liste d'attente" })
    .click();

  await expect(page.getByText("Vérifie l'adresse")).toBeVisible();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("amina@example");
});

test("bots that fill the hidden field are ignored", async ({ page }) => {
  await page.goto(coursePath);
  await page.locator('input[name="website"]').fill("https://spam.test");
  await joinWaitlist(page);
  await expect(page.getByText("C'est noté.")).toBeVisible();
  expect(await waitlistRows()).toEqual([]);
});

test("the sixth attempt in a row is refused", async ({ page }) => {
  // Counters reset at fixed 10-minute marks; avoid starting right before one.
  const untilReset = 600_000 - (Date.now() % 600_000);
  test.setTimeout(90_000);
  if (untilReset < 30_000) await page.waitForTimeout(untilReset + 500);

  for (let attempt = 0; attempt < 5; attempt++) {
    await page.goto(coursePath);
    await joinWaitlist(page);
    await expect(page.getByText("C'est noté.")).toBeVisible();
  }
  await page.goto(coursePath);
  await joinWaitlist(page);
  await expect(page.getByText("Trop d'envois d'affilée.")).toBeVisible();
});

test("a contact message is saved", async ({ page }) => {
  await page.goto("/en/contact?utm_source=instagram");
  await page.getByLabel("Name").fill("Amina");
  await page.getByLabel("Email address").fill(email);
  await page
    .getByRole("textbox", { name: "Message" })
    .fill("I have a question about loops.");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByText("Message received.")).toBeVisible();
  expect(
    await must(
      service
        .from("leads")
        .select("name, message, source, status")
        .eq("email", email),
    ),
  ).toEqual([
    {
      name: "Amina",
      message: "I have a question about loops.",
      source: "instagram",
      status: "new",
    },
  ]);
});

test.describe("analytics consent", () => {
  async function recordAnalytics(page: Page) {
    // PostHog ignores automated browsers, so look like a normal one.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", { get: () => false });
      Object.defineProperty(navigator, "userAgentData", {
        get: () => undefined,
      });
    });
    const requests: string[] = [];
    await page.route("**/posthog-test/**", async (route) => {
      requests.push(route.request().url());
      await route.fulfill({ json: {} });
    });
    return requests;
  }

  const storedKeys = (page: Page) =>
    page.evaluate(() => Object.keys(localStorage));

  test("the banner never covers the bio-link buttons", async ({ page }) => {
    await page.goto("/fr/start");
    await expect(
      page.getByRole("region", { name: "Mesure d'audience" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Voir les cours" }).click();
    await expect(page).toHaveURL(/\/fr\/courses$/);
  });

  test("nothing is sent or stored before a choice or after declining", async ({
    page,
  }) => {
    const requests = await recordAnalytics(page);
    await page.goto(`${coursePath}?utm_source=tiktok`);
    const banner = page.getByRole("region", { name: "Mesure d'audience" });
    await expect(banner).toBeVisible();
    expect(await storedKeys(page)).toEqual([]);

    await banner.getByRole("button", { name: "Refuser" }).click();
    await expect(banner).toBeHidden();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(banner).toBeHidden();
    await page.waitForTimeout(1500);

    expect(await storedKeys(page)).toEqual(["analytics-consent"]);
    expect(requests).toEqual([]);
  });

  test("accepting starts analytics, and the choice can be withdrawn", async ({
    page,
    context,
  }) => {
    const requests = await recordAnalytics(page);
    await page.goto(`${coursePath}?utm_source=tiktok`);
    const banner = page.getByRole("region", { name: "Mesure d'audience" });
    await banner.getByRole("button", { name: "Accepter" }).click();
    await expect.poll(() => requests.length).toBeGreaterThan(0);
    expect(await storedKeys(page)).toContain("attribution");
    const cookies = await context.cookies();
    expect(cookies.map(({ name }) => name)).toEqual(["NEXT_LOCALE"]);

    await page.getByRole("button", { name: "Gérer mon choix" }).click();
    await banner.getByRole("button", { name: "Refuser" }).click();
    await expect.poll(() => storedKeys(page)).not.toContain("attribution");
    await page.waitForTimeout(3500);

    const sentBefore = requests.length;
    await page.goto("/fr/pricing");
    await page.waitForTimeout(3500);
    expect(requests.length).toBe(sentBefore);
  });
});
