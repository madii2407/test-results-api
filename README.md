# Test Results API

A small API that stores automated test results and summarises them. Built with Node, TypeScript, Express and Postgres.

**Live demo:** https://test-results-api.onrender.com/summary

It runs on a free plan, so the first request can take about a minute. New versions go live automatically once the tests pass.

## Run it

Needs Node 22 or later and a Postgres database. [Neon](https://neon.com) has a free one.

Create a file called `.env` with your database's connection string:

```
DATABASE_URL=postgresql://user:password@host/dbname
```

`.env` holds a password, so Git ignores it. Then run:

```bash
npm install
npm run dev
```

The API runs at http://localhost:3000.

## Endpoints

| Request | What it does |
|---|---|
| `POST /results` | Saves a result. Returns 201, or 400 with a list of problems |
| `GET /results` | Returns every saved result |
| `GET /results?status=failed` | Returns only failed results |
| `GET /results?status=passed` | Returns only passed results |
| `GET /results?slow=true` | Returns only results over 200 ms |
| `GET /results?fast=true` | Returns only results of 200 ms or less |
| `GET /summary` | Returns the total, pass rate and three slowest tests |

Example body for `POST /results`:

```json
{ "name": "login works", "status": "passed", "duration": 120 }
```

`status` is `passed` or `failed`. `duration` is in milliseconds.

Use one filter at a time. If a request has several, only the first match applies, in the order shown above.
A `status` other than `passed` or `failed` returns 400

## Test it

```bash
npm test
npm run typecheck
```

The tests start a real server on a free port and send it HTTP requests. They use PGlite, a small Postgres that runs in memory, so they need no setup and never touch the live data. They also run on GitHub for every push.

## Limits

There is no login, so anyone with the link can add and read results.
