import test from "node:test";
import assert from "node:assert/strict";
import { validateSchedule } from "../src/validator.js";

const problem = {
  machineCount: 2,
  jobs: [
    { due: 9, operations: [{ machine: 0, duration: 3 }, { machine: 1, duration: 2 }] },
    { due: 5, operations: [{ machine: 0, duration: 1 }, { machine: 1, duration: 4 }] },
  ],
};

// 손으로 만든 올바른 스케줄. 테스트마다 새로 만들어 일부를 망가뜨린다.
const valid = () => [
  { job: 1, operation: 0, machine: 0, start: 0, end: 1 },
  { job: 0, operation: 0, machine: 0, start: 1, end: 4 },
  { job: 1, operation: 1, machine: 1, start: 1, end: 5 },
  { job: 0, operation: 1, machine: 1, start: 5, end: 7 },
];

const expectError = (schedule, pattern) =>
  assert.match(validateSchedule(problem, schedule).join("\n"), pattern);

test("올바른 스케줄은 통과한다", () => {
  assert.deepEqual(validateSchedule(problem, valid()), []);
});

test("한 기계에서 겹치면 잡아낸다", () => {
  const schedule = valid();
  Object.assign(schedule[1], { start: 0, end: 3 });
  expectError(schedule, /겹칩니다/);
});

test("공정 순서가 어긋나면 잡아낸다", () => {
  const schedule = valid();
  Object.assign(schedule[2], { start: 0, end: 4 });
  expectError(schedule, /앞 공정/);
});

test("빠진 공정을 잡아낸다", () => {
  expectError(valid().slice(0, 3), /빠졌습니다/);
});

test("두 번 들어간 공정을 잡아낸다", () => {
  expectError([...valid(), { job: 0, operation: 1, machine: 1, start: 7, end: 9 }], /두 번/);
});

test("틀린 가공 시간을 잡아낸다", () => {
  const schedule = valid();
  schedule[3].end = 6;
  expectError(schedule, /가공 시간/);
});

test("틀린 기계를 잡아낸다", () => {
  const schedule = valid();
  schedule[3].machine = 0;
  expectError(schedule, /기계가 다릅니다/);
});

test("없는 공정과 잘못된 시각을 잡아낸다", () => {
  expectError([...valid(), { job: 5, operation: 0, machine: 0, start: 9, end: 10 }], /없는 공정/);
  const schedule = valid();
  schedule[0].start = NaN;
  expectError(schedule, /시작 시각/);
});
