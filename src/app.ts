import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { findProblems, summarise, type TestResult } from "./results.js";

// Each call builds a fresh app with its own empty list, so tests never share data.
export function createApp() {
  const app = express();
  const results: TestResult[] = [];

  // Turns the raw JSON text of a request into req.body.
  app.use(express.json());

  app.post("/results", (req: Request, res: Response) => {
    const problems = findProblems(req.body);

    if (problems.length > 0) {
      res.status(400).json({ errors: problems });
      return;
    }

    const { name, status, duration } = req.body as TestResult;
    const result: TestResult = { name, status, duration };
    results.push(result);
    res.status(201).json(result);
  });

  app.get("/results", (req: Request, res: Response) => {
    if (req.query.status === "failed") {
      const failed = results.filter((r) => r.status === "failed");
      res.json(failed);
      return;
    }
    if (req.query.slow === "true") {
      const slow = results.filter((r) => r.duration > 200);
      res.json(slow);
      return;
    }

    if (req.query.fast === "true") {
      const fast = results.filter((r) => r.duration <= 200);
      res.json(fast);
      return;
    }
    res.json(results);
  });

  app.get("/summary", (_req: Request, res: Response) => {
    res.json(summarise(results));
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
