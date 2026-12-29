// 스케줄이 올바른지 검사한다. 계산 코드(scheduler.js)를 믿지 않고 따로 확인한다.
// 문제가 있으면 설명 목록을, 없으면 빈 목록을 돌려준다.
export function validateSchedule(problem, schedule) {
  const errors = [];
  const label = (item) => `J${item.job + 1}의 ${item.operation + 1}번째 공정`;
  const placed = problem.jobs.map(() => []);

  // 1. 모든 공정이 정확히 한 번, 정해진 기계와 시간으로 들어갔는지
  for (const item of schedule) {
    const expected = problem.jobs[item.job]?.operations[item.operation];
    if (!expected) {
      errors.push(`${label(item)}: 문제에 없는 공정입니다.`);
      continue;
    }
    if (placed[item.job][item.operation]) {
      errors.push(`${label(item)}: 두 번 들어갔습니다.`);
      continue;
    }
    placed[item.job][item.operation] = item;

    if (item.machine !== expected.machine) {
      errors.push(`${label(item)}: 기계가 다릅니다.`);
    }
    if (!Number.isFinite(item.start) || item.start < 0) {
      errors.push(`${label(item)}: 시작 시각이 잘못됐습니다.`);
    }
    if (item.end - item.start !== expected.duration) {
      errors.push(`${label(item)}: 가공 시간이 다릅니다.`);
    }
  }

  // 2. 작업 안의 공정 순서를 지켰는지
  problem.jobs.forEach((job, jobIndex) => {
    job.operations.forEach((_, operation) => {
      const current = placed[jobIndex][operation];
      const previous = placed[jobIndex][operation - 1];
      if (!current) {
        errors.push(`${label({ job: jobIndex, operation })}: 빠졌습니다.`);
      } else if (previous && current.start < previous.end) {
        errors.push(`${label(current)}: 앞 공정이 끝나기 전에 시작합니다.`);
      }
    });
  });

  // 3. 한 기계에서 두 공정이 겹치지 않는지
  const byMachine = Map.groupBy(schedule, (item) => item.machine);
  for (const items of byMachine.values()) {
    items.sort((a, b) => a.start - b.start || a.end - b.end);
    for (let i = 1; i < items.length; i += 1) {
      if (items[i].start < items[i - 1].end) {
        errors.push(`M${items[i].machine + 1}: ${label(items[i - 1])}과 ${label(items[i])}이 겹칩니다.`);
      }
    }
  }

  return errors;
}
