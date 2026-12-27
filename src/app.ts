import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import {
  getAll,
  getFailed,
  getPassed,
  getFast,
  getSlow,
  saveResult,
  type Database,
} from "./db.js";
import { findProblems, summarise, type TestResult } from "./results.js";

// The database is passed in, so the tests can use their own instead of the live one.
export function createApp(db: Database) {
  const app = express();

  // Turns the raw JSON text of a request into req.body.
  app.use(express.json());

  app.post("/results", async (req: Request, res: Response) => {
    const problems = findProblems(req.body);

    if (problems.length > 0) {
      res.status(400).json({ errors: problems });
      return;
    }

    const { name, status, duration } = req.body as TestResult;
    const result: TestResult = { name, status, duration };
    await saveResult(db, result);
    res.status(201).json(result);
  });

  app.get("/results", async (req: Request, res: Response) => {
    if (req.query.status === "failed") {
      res.json(await getFailed(db));
      return;
    }
    if (req.query.status === "passed") {
      res.json(await getPassed(db));
      return;
    }
    if (req.query.status !== undefined) {
      res.status(400).json({ errors: ["status must be 'passed' or 'failed'"]});
      return;
    }
    if (req.query.slow === "true") {
      res.json(await getSlow(db));
      return;
    }
    if (req.query.fast === "true") {
      res.json(await getFast(db));
      return;
    }
    res.json(await getAll(db));
  });

  app.get("/summary", async (_req: Request, res: Response) => {
    res.json(summarise(await getAll(db)));
  });

  // Express recognises an error handler by its four parameters.
  app.use(
    (
      err: Error & { status?: number },
      _req: Request,
      res: Response,
      _next: NextFunction,
    ) => {
      if (err.status === 400) {
        res.status(400).json({ errors: ["body is not valid JSON"] });
        return;
      }
      console.error(err);
      res.status(err.status ?? 500).json({ errors: ["request failed"] });
    },
  );

  return app;
}
