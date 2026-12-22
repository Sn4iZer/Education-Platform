import { randomUUID } from "node:crypto";
import { afterAll, expect, it } from "vitest";
import {
  createUser,
  createVisitor,
  deleteUsers,
  must,
  service,
} from "./helpers";

afterAll(deleteUsers);

const hit = (key: string) =>
  must(
    service.rpc("hit_rate_limit", {
      p_key: key,
      p_max: 2,
      p_window_seconds: 86_400,
    }),
  );

it("blocks attempts over the limit, separately for each key", async () => {
  const key = randomUUID();
  expect([await hit(key), await hit(key), await hit(key)]).toEqual([
    true,
    true,
    false,
  ]);
  expect(await hit(randomUUID())).toBe(true);
});

it("cannot be called by visitors or students", async () => {
  const student = await createUser();
  for (const client of [createVisitor(), student.client]) {
    const { error } = await client.rpc("hit_rate_limit", {
      p_key: "test",
      p_max: 1,
      p_window_seconds: 60,
    });
    expect(error?.code).toBe("42501");
  }
});

it("keeps one waitlist entry per email, even without a course", async () => {
  const email = `${randomUUID()}@example.test`;
  await must(service.from("waitlist").insert({ email }).select());
  const { error } = await service.from("waitlist").insert({ email });
  expect(error?.code).toBe("23505");
  await must(service.from("waitlist").delete().eq("email", email).select());
});
