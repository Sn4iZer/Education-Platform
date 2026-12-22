import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createUser,
  createVisitor,
  deleteUsers,
  must,
  service,
  type Client,
} from "./helpers";

const DAY = 86_400_000;
const daysFromNow = (days: number) =>
  new Date(Date.now() + days * DAY).toISOString();

async function createCourse(isPublished: boolean) {
  const suffix = randomUUID();
  const title = { fr: "Test" };
  const course = await must(
    service
      .from("courses")
      .insert({ slug: `course-${suffix}`, title, is_published: isPublished })
      .select("id")
      .single(),
  );
  const courseModule = await must(
    service
      .from("modules")
      .insert({ course_id: course.id, slug: "module", title })
      .select("id")
      .single(),
  );

  async function createLesson(isFree: boolean) {
    const kind = isFree ? "free" : "paid";
    const lesson = await must(
      service
        .from("lessons")
        .insert({
          module_id: courseModule.id,
          slug: `lesson-${kind}-${suffix}`,
          title,
          is_free: isFree,
        })
        .select("id")
        .single(),
    );
    const exercise = await must(
      service
        .from("exercises")
        .insert({
          lesson_id: lesson.id,
          slug: `exercise-${kind}-${suffix}`,
          title,
          is_free: isFree,
        })
        .select("id")
        .single(),
    );
    await must(
      service
        .from("lesson_content")
        .insert({ lesson_id: lesson.id, body_md: { fr: "Contenu" } })
        .select(),
    );
    await must(
      service
        .from("exercise_content")
        .insert({ exercise_id: exercise.id, statement_md: { fr: "Énoncé" } })
        .select(),
    );
    await must(
      service
        .from("exercise_tests")
        .insert([
          {
            exercise_id: exercise.id,
            kind: "visible",
            label: "a",
            test_code: "assert True",
          },
          {
            exercise_id: exercise.id,
            kind: "hidden",
            label: "b",
            test_code: "assert True",
          },
        ])
        .select(),
    );
    await must(
      service
        .from("exercise_solutions")
        .insert({ exercise_id: exercise.id, solution_code: "pass" })
        .select(),
    );
    return { lessonId: lesson.id, exerciseId: exercise.id };
  }

  return {
    id: course.id,
    free: await createLesson(true),
    paid: await createLesson(false),
  };
}

type Course = Awaited<ReturnType<typeof createCourse>>;
type Item = Course["free"];

/** Counts the protected rows a client can read for one lesson and exercise. */
async function readContent(client: Client, item: Item) {
  const [lesson, exercise, tests] = await Promise.all([
    must(
      client
        .from("lesson_content")
        .select("lesson_id")
        .eq("lesson_id", item.lessonId),
    ),
    must(
      client
        .from("exercise_content")
        .select("exercise_id")
        .eq("exercise_id", item.exerciseId),
    ),
    must(
      client
        .from("exercise_tests")
        .select("id")
        .eq("exercise_id", item.exerciseId),
    ),
  ]);
  return {
    lesson: lesson.length,
    exercise: exercise.length,
    tests: tests.length,
  };
}

const ALL = { lesson: 1, exercise: 1, tests: 2 };
const NONE = { lesson: 0, exercise: 0, tests: 0 };
const PERMISSION_DENIED = "42501";

const roles = [
  "visitor",
  "student",
  "entitled",
  "allCourses",
  "expired",
  "revoked",
  "future",
  "otherCourse",
  "admin",
] as const;
type Role = (typeof roles)[number];

const clients = {} as Record<Role, Client>;
const userIds = {} as Record<Exclude<Role, "visitor">, string>;
let course: Course;
let draft: Course;
let other: Course;

beforeAll(async () => {
  course = await createCourse(true);
  draft = await createCourse(false);
  other = await createCourse(true);

  clients.visitor = createVisitor();
  for (const role of roles) {
    if (role === "visitor") continue;
    const user = await createUser();
    clients[role] = user.client;
    userIds[role] = user.id;
  }

  await must(
    service
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", userIds.admin)
      .select(),
  );

  const scope = { scope: "course", scope_id: course.id };
  await must(
    service
      .from("entitlements")
      .insert([
        {
          ...scope,
          user_id: userIds.entitled,
          status: "active",
          starts_at: daysFromNow(-1),
          expires_at: daysFromNow(1),
        },
        {
          scope: "all_courses",
          scope_id: null,
          user_id: userIds.allCourses,
          status: "active",
          starts_at: daysFromNow(-1),
          expires_at: null,
        },
        {
          ...scope,
          user_id: userIds.expired,
          status: "active",
          starts_at: daysFromNow(-2),
          expires_at: daysFromNow(-1),
        },
        {
          ...scope,
          user_id: userIds.revoked,
          status: "revoked",
          starts_at: daysFromNow(-1),
          expires_at: null,
        },
        {
          ...scope,
          user_id: userIds.future,
          status: "active",
          starts_at: daysFromNow(1),
          expires_at: null,
        },
        {
          scope: "course",
          scope_id: other.id,
          user_id: userIds.otherCourse,
          status: "active",
          starts_at: daysFromNow(-1),
          expires_at: null,
        },
      ])
      .select(),
  );
});

afterAll(async () => {
  await deleteUsers();
  const ids = [course, draft, other].filter(Boolean).map(({ id }) => id);
  await must(service.from("courses").delete().in("id", ids).select());
});

describe("course content", () => {
  it.each(roles)("%s can read free content", async (role) => {
    expect(await readContent(clients[role], course.free)).toEqual(ALL);
  });

  it.each(["entitled", "allCourses", "admin"] as const)(
    "%s can read paid content",
    async (role) => {
      expect(await readContent(clients[role], course.paid)).toEqual(ALL);
    },
  );

  it.each([
    "visitor",
    "student",
    "expired",
    "revoked",
    "future",
    "otherCourse",
  ] as const)("%s cannot read paid content", async (role) => {
    expect(await readContent(clients[role], course.paid)).toEqual(NONE);
  });

  it.each(["visitor", "student", "allCourses"] as const)(
    "%s cannot read any content of an unpublished course",
    async (role) => {
      expect(await readContent(clients[role], draft.free)).toEqual(NONE);
      expect(await readContent(clients[role], draft.paid)).toEqual(NONE);
    },
  );
});

describe("catalog", () => {
  it.each(["visitor", "student"] as const)(
    "%s sees locked exercises listed, but no drafts",
    async (role) => {
      const listed = await must(
        clients[role]
          .from("exercises")
          .select("id")
          .in("id", [course.paid.exerciseId, draft.free.exerciseId]),
      );
      expect(listed).toEqual([{ id: course.paid.exerciseId }]);

      const courses = await must(
        clients[role]
          .from("courses")
          .select("id")
          .in("id", [course.id, draft.id]),
      );
      expect(courses).toEqual([{ id: course.id }]);
    },
  );

  it("admin sees drafts", async () => {
    const courses = await must(
      clients.admin.from("courses").select("id").eq("id", draft.id),
    );
    expect(courses).toHaveLength(1);
  });
});

describe("solutions", () => {
  it("visitors have no access to the table", async () => {
    const { error } = await clients.visitor
      .from("exercise_solutions")
      .select("exercise_id");
    expect(error?.code).toBe(PERMISSION_DENIED);
  });

  it.each(["student", "entitled", "allCourses"] as const)(
    "%s cannot read solutions, even for free exercises",
    async (role) => {
      const rows = await must(
        clients[role].from("exercise_solutions").select("exercise_id"),
      );
      expect(rows).toEqual([]);
    },
  );

  it("admin can read solutions", async () => {
    const rows = await must(
      clients.admin
        .from("exercise_solutions")
        .select("exercise_id")
        .eq("exercise_id", course.paid.exerciseId),
    );
    expect(rows).toHaveLength(1);
  });
});

describe("profiles", () => {
  it("students see only their own profile", async () => {
    const rows = await must(clients.student.from("profiles").select("id"));
    expect(rows).toEqual([{ id: userIds.student }]);
  });

  it("students can update their name but not their role", async () => {
    const updated = await must(
      clients.student
        .from("profiles")
        .update({ full_name: "Amina" })
        .eq("id", userIds.student)
        .select("full_name"),
    );
    expect(updated).toEqual([{ full_name: "Amina" }]);

    const { error } = await clients.student
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", userIds.student);
    expect(error?.code).toBe(PERMISSION_DENIED);
  });

  it("students cannot update someone else's profile", async () => {
    const rows = await must(
      clients.student
        .from("profiles")
        .update({ full_name: "Hacked" })
        .eq("id", userIds.entitled)
        .select("id"),
    );
    expect(rows).toEqual([]);
  });

  it("a role in signup metadata is ignored", async () => {
    const user = await createUser({ role: "admin", full_name: "Mallory" });
    const profile = await must(
      user.client.from("profiles").select("role, full_name").single(),
    );
    expect(profile).toEqual({ role: "student", full_name: "Mallory" });
  });

  it("admin sees other profiles", async () => {
    const rows = await must(
      clients.admin.from("profiles").select("id").eq("id", userIds.student),
    );
    expect(rows).toHaveLength(1);
  });
});

describe("entitlements", () => {
  it("users see only their own", async () => {
    const rows = await must(
      clients.entitled.from("entitlements").select("user_id"),
    );
    expect(rows).toEqual([{ user_id: userIds.entitled }]);
  });

  it("students cannot grant themselves access", async () => {
    const { error } = await clients.student
      .from("entitlements")
      .insert({ user_id: userIds.student, scope: "all_courses" });
    expect(error?.code).toBe(PERMISSION_DENIED);
  });
});

describe("products and prices", () => {
  const slug = `product-${randomUUID()}`;

  beforeAll(async () => {
    const products = await must(
      service
        .from("products")
        .insert([
          { slug, kind: "cohort", name: { fr: "Test" }, active: true },
          {
            slug: `${slug}-old`,
            kind: "cohort",
            name: { fr: "Test" },
            active: false,
          },
        ])
        .select("id"),
    );
    await must(
      service
        .from("prices")
        .insert(
          products.flatMap(({ id }) => [
            {
              product_id: id,
              currency: "MAD",
              amount_minor: 60000,
              active: true,
            },
            {
              product_id: id,
              currency: "MAD",
              amount_minor: 50000,
              active: false,
            },
          ]),
        )
        .select(),
    );
  });

  afterAll(async () => {
    await must(
      service.from("products").delete().like("slug", `${slug}%`).select(),
    );
  });

  const read = (client: Client) =>
    must(
      client
        .from("products")
        .select("slug, prices (amount_minor)")
        .like("slug", `${slug}%`),
    );

  it.each(["visitor", "student"] as const)(
    "%s sees only active products and prices",
    async (role) => {
      expect(await read(clients[role])).toEqual([
        { slug, prices: [{ amount_minor: 60000 }] },
      ]);
    },
  );

  it("admin sees inactive ones too", async () => {
    const products = await read(clients.admin);
    expect(products.map(({ prices }) => prices.length)).toEqual([2, 2]);
  });
});

describe("private operations data", () => {
  const key = `test-${randomUUID()}`;
  const contact = { email: `${randomUUID()}@example.test` };

  beforeAll(async () => {
    await must(service.from("leads").insert(contact).select());
    await must(service.from("waitlist").insert(contact).select());
    await must(
      service
        .from("audit_log")
        .insert({ action: "test", entity: key })
        .select(),
    );
    await must(
      service
        .from("settings")
        .insert([
          { key: `${key}-public`, value: 1, is_public: true },
          { key: `${key}-private`, value: 1, is_public: false },
        ])
        .select(),
    );
  });

  afterAll(async () => {
    await must(
      service.from("leads").delete().eq("email", contact.email).select(),
    );
    await must(
      service.from("waitlist").delete().eq("email", contact.email).select(),
    );
    await must(
      service.from("settings").delete().like("key", `${key}%`).select(),
    );
  });

  it.each(["leads", "waitlist", "audit_log"] as const)(
    "only admin reads %s",
    async (table) => {
      const visitor = await clients.visitor.from(table).select("id");
      expect(visitor.error?.code).toBe(PERMISSION_DENIED);
      expect(await must(clients.student.from(table).select("id"))).toEqual([]);
      expect(
        (await must(clients.admin.from(table).select("id"))).length,
      ).toBeGreaterThan(0);
    },
  );

  it.each(["leads", "waitlist"] as const)(
    "visitors cannot insert into %s directly",
    async (table) => {
      const { error } = await clients.visitor.from(table).insert(contact);
      expect(error?.code).toBe(PERMISSION_DENIED);
    },
  );

  it("only public settings are visible to visitors", async () => {
    const query = (client: Client) =>
      must(client.from("settings").select("key").like("key", `${key}%`));
    expect(await query(clients.visitor)).toEqual([{ key: `${key}-public` }]);
    expect(await query(clients.admin)).toHaveLength(2);
  });

  it("the audit log is append-only, even for the server", async () => {
    const { error } = await service
      .from("audit_log")
      .delete()
      .eq("entity", key);
    expect(error?.code).toBe(PERMISSION_DENIED);
  });
});
