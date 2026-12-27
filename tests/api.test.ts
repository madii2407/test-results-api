import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, afterEach, before, beforeEach, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { createApp } from "../src/app.js";
import { createTable } from "../src/db.js";

const db = new PGlite(); // a small Postgres in memory, only for the tests

let server: Server;
let url: string;

before(() => createTable(db));
after(() => db.close());

// Every test gets a new server and an empty table.
beforeEach(async () => {
  await db.query("TRUNCATE results");
  server = createApp(db).listen(0); // 0 = pick any free port
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  url = `http://localhost:${(server.address() as AddressInfo).port}`;
});

afterEach(async () => {
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

function post(body: unknown) {
  return fetch(`${url}/results`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const login = { name: "login works", status: "passed", duration: 120 };

test("saves a valid result and returns it", async () => {
  const res = await post(login);
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), login);

  const saved = await fetch(`${url}/results`);
  assert.deepEqual(await saved.json(), [login]);
});

const invalid: [string, unknown, string][] = [
  ["missing name", { status: "passed", duration: 1 }, "name"],
  ["missing duration", { name: "hello", status: "passed" }, "duration"],
  ["blank name", { ...login, name: "  " }, "name"],
  ["unknown status", { ...login, status: "maybe" }, "status"],
  ["duration as text", { ...login, duration: "120" }, "duration"],
  ["negative duration", { ...login, duration: -1 }, "duration"],
  ["an array", [], "object"],
  ["broken JSON", "{oops", "JSON"],
];

for (const [label, body, expected] of invalid) {
  test(`rejects ${label} and saves nothing`, async () => {
    const res = await post(body);
    assert.equal(res.status, 400);
    const { errors } = (await res.json()) as { errors: string[] };
    assert.equal(errors.length, 1);
    assert.ok(errors[0].includes(expected));

    const saved = await fetch(`${url}/results`);
    assert.deepEqual(await saved.json(), []);
  });
}

test("summary has no pass rate when nothing is stored", async () => {
  const res = await fetch(`${url}/summary`);
  assert.deepEqual(await res.json(), { total: 0, passRate: null, slowest: [] });
});

test("summary gives the pass rate and three slowest tests", async () => {
  await post({ name: "a", status: "passed", duration: 10 });
  await post({ name: "b", status: "failed", duration: 40 });
  await post({ name: "c", status: "passed", duration: 30 });
  await post({ name: "d", status: "passed", duration: 20 });

  const res = await fetch(`${url}/summary`);
  const summary = (await res.json()) as {
    total: number;
    passRate: number;
    slowest: { name: string }[];
  };
  assert.equal(summary.total, 4);
  assert.equal(summary.passRate, 75);
  assert.deepEqual(summary.slowest.map((r) => r.name), ["b", "c", "d"]);
});

test("returns only failed results when asked", async () => {
  const search = { name: "search works", status: "failed", duration: 300 };
  await post(login);
  await post(search);

  const failed = await fetch(`${url}/results?status=failed`);
  assert.deepEqual(await failed.json(), [search]);

  const all = await fetch(`${url}/results`);
  assert.deepEqual(await all.json(), [login, search]);
});

test("returns only passed results when asked", async () => {
  const search = { name: "search works", status: "failed", duration: 300 };
  await post(login);
  await post(search);

  const passed = await fetch(`${url}/results?status=passed`);
  assert.deepEqual(await passed.json(), [login]);

  const all = await fetch(`${url}/results`);
  assert.deepEqual(await all.json(), [login, search]);
});

test("returns only slow results when asked", async () => {
  const search = { name: "search works", status: "passed", duration: 300 };
  const edge = { name: "edge case", status: "failed", duration: 200 };
  await post(login);
  await post(search);
  await post(edge);

  const slow = await fetch(`${url}/results?slow=true`);
  assert.deepEqual(await slow.json(), [search]);

  const all = await fetch(`${url}/results`);
  assert.deepEqual(await all.json(), [login, search, edge]);
});

test("returns only fast results when asked", async () => {
  const search = { name: "search works", status: "passed", duration: 300 };
  const edge = { name: "edge case", status: "failed", duration: 200 };
  await post(login);
  await post(search);
  await post(edge);

  const fast = await fetch(`${url}/results?fast=true`);
  assert.deepEqual(await fast.json(), [login, edge]);

  const all = await fetch(`${url}/results`);
  assert.deepEqual(await all.json(), [login, search, edge]);
});

test("keeps results when the server restarts", async () => {
  await post(login);

  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  server = createApp(db).listen(0);
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  url = `http://localhost:${(server.address() as AddressInfo).port}`;

  const saved = await fetch(`${url}/results`);
  assert.deepEqual(await saved.json(), [login]);
});

test("rejects an unknown status filter", async () => {
  const res = await fetch(`${url}/results?status=banana`);
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), {errors: ["status must be 'passed' or 'failed'"]});
});
