// The rules of the app. Nothing in this file knows about HTTP.

export type TestResult = {
  name: string;
  status: "passed" | "failed";
  duration: number; // milliseconds
};

export type Summary = {
  total: number;
  passRate: number | null; // percent, or null when there are no results
  slowest: TestResult[];
};

// Returns a list of problems. An empty list means the input is valid.
export function findProblems(input: unknown): string[] {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return ["body must be a JSON object"];
  }

  const { name, status, duration } = input as Record<string, unknown>;
  const problems: string[] = [];

  if (typeof name !== "string" || name.trim() === "") {
    problems.push("name must be a non-empty string");
  }
  if (status !== "passed" && status !== "failed") {
    problems.push("status must be 'passed' or 'failed'");
  }
  if (typeof duration !== "number" || duration < 0) {
    problems.push("duration must be a number of 0 or more");
  }

  return problems;
}

export function summarise(results: TestResult[]): Summary {
  const total = results.length;
  const passed = results.filter((r) => r.status === "passed").length;

  return {
    total,
    passRate: total === 0 ? null : Math.round((passed / total) * 100),
    // Copy with [...] first, because sort() changes the array it is called on.
    slowest: [...results].sort((a, b) => b.duration - a.duration).slice(0, 3),
  };
}
