import { Client } from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";
import { dbUrl } from "./helpers";

const db = new Client({ connectionString: dbUrl });

beforeAll(() => db.connect());
afterAll(() => db.end());

it("every public table has RLS enabled", async () => {
  const { rows } = await db.query(`
    select relname, relrowsecurity
    from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')
  `);
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.filter((row) => !row.relrowsecurity)).toEqual([]);
});

it("client roles have no write access except to their own profile fields", async () => {
  const { rows } = await db.query(`
    select c.relname as table, r.role, p.privilege
    from pg_class c
    cross join unnest(array['anon', 'authenticated']) as r(role)
    cross join unnest(array['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) as p(privilege)
    where c.relnamespace = 'public'::regnamespace
      and c.relkind in ('r', 'p')
      and has_table_privilege(r.role, c.oid, p.privilege)
  `);
  expect(rows).toEqual([]);

  const columns = await db.query(`
    select table_name, column_name
    from information_schema.column_privileges
    where table_schema = 'public'
      and grantee in ('anon', 'authenticated')
      and privilege_type in ('INSERT', 'UPDATE')
    order by column_name
  `);
  expect(columns.rows).toEqual(
    ["full_name", "locale", "phone", "timezone"].map((column_name) => ({
      table_name: "profiles",
      column_name,
    })),
  );
});

it("security definer functions pin their search path", async () => {
  const { rows } = await db.query(`
    select proname
    from pg_proc
    where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
      and prosecdef
      and not coalesce(proconfig::text[] && array['search_path=""'], false)
  `);
  expect(rows).toEqual([]);
});
