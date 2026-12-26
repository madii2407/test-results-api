# Test Results API

A small API that stores automated test results and summarises them. Built with Node, TypeScript and Express.

**Live demo:** https://test-results-api.onrender.com/summary

It runs on a free plan, so the first request can take about a minute. New versions go live automatically once the tests pass.

## Run it

Needs Node 22 or later.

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
| `GET /results?slow=true` | Returns only results over 200 ms |
| `GET /results?fast=true` | Returns only results of 200 ms or less |
| `GET /summary` | Returns the total, pass rate and three slowest tests |

Example body for `POST /results`:

```json
{ "name": "login works", "status": "passed", "duration": 120 }
```

`status` is `passed` or `failed`. `duration` is in milliseconds.

Use one filter at a time. If a request has several, only the first match applies, in the order shown above.

## Test it

```bash
npm test
npm run typecheck
```

The tests start a real server on a free port and send it HTTP requests. They also run on GitHub for every push.

## Limits

Results are kept in memory, so they are lost when the server stops. A database is the next step.
