import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RULES, createSchedule, evaluate } from "../src/scheduler.js";
import { validateSchedule } from "../src/validator.js";

// 짧게 쓰기: job(납기, [기계, 시간], [기계, 시간], ...)
const job = (due, ...operations) => ({
  due,
  operations: operations.map(([machine, duration]) => ({ machine, duration })),
});

// 작업 번호와 기계 번호는 코드 안에서 0부터 센다. (J1 = 0, M1 = 0)
const times = (schedule, jobIndex) =>
  schedule
    .filter((item) => item.job === jobIndex)
    .sort((a, b) => a.operation - b.operation)
    .map((item) => [item.start, item.end]);

// 손으로 푼 예제
const sample = { machineCount: 2, jobs: [job(9, [0, 3], [1, 2]), job(5, [0, 1], [1, 4])] };

const j1First = { j1: [[0, 3], [3, 5]], j2: [[3, 4], [5, 9]], makespan: 9, totalTardiness: 4 };
const j2First = { j1: [[1, 4], [5, 7]], j2: [[0, 1], [1, 5]], makespan: 7, totalTardiness: 0 };
const answers = {
  FIFO: j1First, // 동시에 도착 → 작업 번호순
  SPT: j2First,
  EDD: j2First,
  MWKR: j1First, // 남은 시간이 5로 같음 → 작업 번호순
};

for (const [rule, answer] of Object.entries(answers)) {
  test(`손으로 푼 예제: ${rule}`, () => {
    const schedule = createSchedule(sample, rule);
    assert.deepEqual(validateSchedule(sample, schedule), []);
    assert.deepEqual(times(schedule, 0), answer.j1);
    assert.deepEqual(times(schedule, 1), answer.j2);
    const { makespan, totalTardiness } = evaluate(sample, schedule);
    assert.equal(makespan, answer.makespan);
    assert.equal(totalTardiness, answer.totalTardiness);
  });
}

test("MWKR은 남은 가공 시간이 긴 작업을 먼저 한다", () => {
  const problem = { machineCount: 2, jobs: [job(99, [0, 2], [1, 1]), job(99, [0, 3], [1, 5])] };
  const schedule = createSchedule(problem, "MWKR");
  assert.deepEqual(times(schedule, 1), [[0, 3], [3, 8]]);
  assert.deepEqual(times(schedule, 0), [[3, 5], [8, 9]]);
});

test("FIFO는 작업 번호보다 도착 순서를 먼저 본다", () => {
  // M2는 J3이 0~5에 사용. J2는 시각 2, J1은 시각 3에 M2에 도착.
  const problem = {
    machineCount: 3,
    jobs: [job(99, [0, 3], [1, 1]), job(99, [2, 2], [1, 1]), job(99, [1, 5])],
  };
  const schedule = createSchedule(problem, "FIFO");
  assert.deepEqual(times(schedule, 1), [[0, 2], [5, 6]]);
  assert.deepEqual(times(schedule, 0), [[0, 3], [6, 7]]);
});

test("없는 규칙은 거부한다", () => {
  assert.throws(() => createSchedule(sample, "없는규칙"));
});

const lawrence = JSON.parse(
  readFileSync(new URL("../data/lawrence.json", import.meta.url), "utf8"),
);

test("Lawrence 문제 40개가 있고 납기가 기준 범위 안에 있다", () => {
  assert.equal(lawrence.length, 40);
  for (const problem of lawrence) {
    for (const { due, operations } of problem.jobs) {
      const total = operations.reduce((sum, item) => sum + item.duration, 0);
      assert.ok(due >= Math.round(total * 1.2) && due <= Math.round(total * 2), problem.name);
    }
  }
});

for (const rule of Object.keys(RULES)) {
  test(`Lawrence 40개: ${rule} 결과가 유효하고 최적값보다 작지 않다`, () => {
    for (const problem of lawrence) {
      const schedule = createSchedule(problem, rule);
      assert.deepEqual(validateSchedule(problem, schedule), [], problem.name);
      const { makespan } = evaluate(problem, schedule);
      assert.ok(makespan >= problem.optimum, `${problem.name}: ${makespan} < ${problem.optimum}`);
    }
  });
}
