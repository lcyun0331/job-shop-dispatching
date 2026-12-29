import test from "node:test";
import assert from "node:assert/strict";
import { buildResults } from "../src/ui.js";
import { createSchedule } from "../src/scheduler.js";

const problem = {
  machineCount: 2,
  jobs: [
    { due: 9, operations: [{ machine: 0, duration: 3 }, { machine: 1, duration: 2 }] },
    { due: 5, operations: [{ machine: 0, duration: 1 }, { machine: 1, duration: 4 }] },
  ],
};

test("화면에 보여줄 결과에 늦은 작업이 표시된다", () => {
  const results = buildResults(problem);
  const fifo = results.find((result) => result.rule === "FIFO");
  assert.deepEqual(fifo.completion, [5, 9]);
  assert.deepEqual(fifo.late, [false, true]);
  assert.equal(results.find((result) => result.rule === "SPT").lateCount, 0);
});

test("검사를 통과하지 못한 스케줄은 화면으로 나가지 않는다", () => {
  const broken = (...input) => createSchedule(...input).slice(1);
  assert.throws(() => buildResults(problem, broken), /검사를 통과하지 못했습니다/);
});
