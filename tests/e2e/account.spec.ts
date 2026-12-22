import { randomUUID } from "node:crypto";
import { expect, test, type BrowserContext } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import {
  apiUrl,
  createUser,
  deleteUsers,
  mailUrl,
  must,
  publishableKey,
  service,
} from "../rls/helpers";

const site = "http://localhost:3000";

test.afterEach(deleteUsers);

/** A Supabase client that writes its cookies to the browser, like the site does. */
function browserSession(context: BrowserContext) {
  const jar = new Map<string, string>();
  return createServerClient(apiUrl, publishableKey, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      async setAll(cookies) {
        cookies.forEach(({ name, value }) => jar.set(name, value));
        await context.addCookies(
          cookies
            .filter(({ value }) => value)
            .map(({ name, value }) => ({ name, value, url: site })),
        );
      },
    },
  });
}

async function signIn(context: BrowserContext, fullName: string) {
  const user = await createUser({ full_name: fullName });
  const { error } = await browserSession(context).auth.signInWithPassword(
    user.credentials,
  );
  if (error) throw error;
  return user;
}

test("the dashboard sends signed-out visitors to the login page", async ({
  page,
}) => {
  await page.goto("/en/dashboard");
  await expect(page).toHaveURL(/\/en\/login$/);
});

test("a forged session cookie is rejected", async ({ page, context }) => {
  const claims = { sub: randomUUID(), exp: 4_102_444_800, role: "admin" };
  const encode = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  const token = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}.forged`;
  const session = {
    access_token: token,
    refresh_token: "forged",
    expires_at: claims.exp,
    expires_in: 3600,
    token_type: "bearer",
    user: { id: claims.sub },
  };
  await context.addCookies([
    {
      name: "sb-127-auth-token",
      value: `base64-${encode(session)}`,
      url: site,
    },
  ]);
  await page.goto("/fr/dashboard");
  await expect(page).toHaveURL(/\/fr\/login$/);
});

test("the Google button starts sign-in and asks to come back here", async ({
  page,
}) => {
  await page.route("**/auth/v1/authorize**", (route) =>
    route.fulfill({ body: "Google" }),
  );
  await page.goto("/fr/pricing");
  await page.getByRole("link", { name: "Connexion" }).click();
  await page.getByRole("button", { name: "Continuer avec Google" }).click();
  await page.waitForURL("**/auth/v1/authorize**");

  const { searchParams } = new URL(page.url());
  expect(searchParams.get("provider")).toBe("google");
  expect(searchParams.get("redirect_to")).toBe(
    `${site}/auth/callback?locale=fr`,
  );
});

test("a failed sign-in is explained", async ({ page }) => {
  await page.goto("/auth/callback?locale=en&code=invalid");
  await expect(page).toHaveURL(/\/en\/login\?error=1$/);
  await expect(page.getByText("Sign-in did not work.")).toBeVisible();
});

test("the callback turns a one-time code into a session", async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Sends a real local email");
  const { credentials } = await createUser({ full_name: "Amina" });
  // An email link uses the same callback and code exchange as Google.
  const { error } = await browserSession(context).auth.signInWithOtp({
    email: credentials.email,
    options: { emailRedirectTo: `${site}/auth/callback?locale=fr` },
  });
  expect(error).toBeNull();

  let link = "";
  await expect
    .poll(async () => {
      const search = await fetch(
        `${mailUrl}/api/v1/search?query=to:${credentials.email}`,
      );
      const { messages } = await search.json();
      if (!messages?.length) return "";
      const message = await fetch(
        `${mailUrl}/api/v1/message/${messages[0].ID}`,
      );
      const { HTML } = await message.json();
      link = /href="([^"]+verify[^"]+)"/.exec(HTML)?.[1] ?? "";
      return link;
    })
    .not.toBe("");

  await page.goto(link.replaceAll("&amp;", "&"));
  await expect(page).toHaveURL(`${site}/fr/dashboard`);
  await expect(
    page.getByRole("heading", { name: "Bonjour Amina" }),
  ).toBeVisible();
});

test("a student sees their access and can sign out", async ({
  page,
  context,
}) => {
  const user = await signIn(context, "Yassine");
  const course = await must(
    service.from("courses").select("id").eq("slug", "python-basics").single(),
  );
  await must(
    service
      .from("entitlements")
      .insert([
        {
          user_id: user.id,
          scope: "course",
          scope_id: course.id,
          starts_at: "2026-01-01T00:00:00Z",
          expires_at: "2099-06-15T12:00:00Z",
        },
        {
          user_id: user.id,
          scope: "all_courses",
          scope_id: null,
          starts_at: "2025-01-01T00:00:00Z",
          expires_at: "2025-02-01T00:00:00Z",
        },
      ])
      .select(),
  );

  await page.goto("/en/login");
  await expect(page).toHaveURL(/\/en\/dashboard$/);
  await expect(
    page.getByRole("heading", { name: "Hello Yassine" }),
  ).toBeVisible();
  await expect(page.getByText("Until June 15, 2099")).toBeVisible();
  await expect(page.getByText("All courses")).toBeHidden();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await page.goto("/en/dashboard");
  await expect(page).toHaveURL(/\/en\/login$/);
});
