// 디스패칭 규칙으로 스케줄을 계산한다. 규칙의 뜻과 가정은 docs/rules.md에 있다.
//
// problem:  { machineCount, jobs: [{ due, operations: [{ machine, duration }] }] }
// schedule: [{ job, operation, machine, start, end }]  (번호는 모두 0부터)

// 규칙마다 점수를 계산하고, 점수가 가장 작은 작업을 먼저 한다.
export const RULES = {
  FIFO: (candidate) => candidate.arrival,
  SPT: (candidate) => candidate.duration,
  EDD: (candidate) => candidate.due,
  MWKR: (candidate) => -candidate.remaining, // 남은 시간이 클수록 먼저
};

export function createSchedule(problem, ruleName) {
  if (!Object.hasOwn(RULES, ruleName)) {
    throw new Error(`없는 규칙입니다: ${ruleName}`);
  }
  const score = RULES[ruleName];
  const schedule = [];
  const machineFreeAt = Array(problem.machineCount).fill(0);
  const states = problem.jobs.map((job, index) => ({
    job: index,
    due: job.due,
    operations: job.operations,
    next: 0, // 다음에 할 공정
    arrival: 0, // 다음 공정의 기계에 도착한 시각
    remaining: job.operations.reduce((sum, item) => sum + item.duration, 0),
  }));

  while (true) {
    // 남은 공정마다 가장 빨리 시작할 수 있는 시각을 구한다.
    const candidates = states
      .filter((state) => state.next < state.operations.length)
      .map((state) => {
        const { machine, duration } = state.operations[state.next];
        const start = Math.max(state.arrival, machineFreeAt[machine]);
        return { ...state, state, machine, duration, start };
      });
    if (candidates.length === 0) return schedule;

    // 가장 이른 시각에 시작할 수 있는 기계 하나를 고르고, 그 대기열에서 규칙으로 뽑는다.
    const now = Math.min(...candidates.map((item) => item.start));
    const { machine } = candidates.find((item) => item.start === now);
    const chosen = candidates
      .filter((item) => item.machine === machine && item.start === now)
      .reduce((best, item) => {
        const difference = score(item) - score(best);
        return difference < 0 || (difference === 0 && item.job < best.job) ? item : best;
      });

    const end = now + chosen.duration;
    schedule.push({ job: chosen.job, operation: chosen.next, machine, start: now, end });
    machineFreeAt[machine] = end;
    chosen.state.next += 1;
    chosen.state.arrival = end;
    chosen.state.remaining -= chosen.duration;
  }
}

export function evaluate(problem, schedule) {
  const completion = problem.jobs.map(() => 0);
  for (const item of schedule) {
    completion[item.job] = Math.max(completion[item.job], item.end);
  }
  return {
    makespan: Math.max(0, ...completion),
    totalTardiness: problem.jobs.reduce(
      (sum, job, index) => sum + Math.max(0, completion[index] - job.due),
      0,
    ),
  };
}
