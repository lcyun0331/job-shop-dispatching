// 화면을 그린다. 계산은 scheduler.js, 검사는 validator.js가 한다.
import { RULES, createSchedule, evaluate } from "./scheduler.js";
import { validateSchedule } from "./validator.js";

const RULE_HINTS = {
  FIFO: "FIFO: 기계에 먼저 도착한 작업부터 해요.",
  SPT: "SPT: 이번 공정의 가공 시간이 짧은 작업부터 해요.",
  EDD: "EDD: 납기가 빠른 작업부터 해요.",
  MWKR: "MWKR: 남은 가공 시간이 긴 작업부터 해요.",
};

// 모든 규칙을 계산한다. 검사를 통과하지 못한 스케줄이 하나라도 있으면 오류를 내서 화면에 나가지 않게 한다.
export function buildResults(problem, schedule = createSchedule) {
  return Object.keys(RULES).map((rule) => {
    const items = schedule(problem, rule);
    const errors = validateSchedule(problem, items);
    if (errors.length > 0) {
      throw new Error(`${rule} 스케줄이 검사를 통과하지 못했습니다.\n${errors.slice(0, 5).join("\n")}`);
    }
    const completion = problem.jobs.map((_, job) =>
      Math.max(...items.filter((item) => item.job === job).map((item) => item.end)),
    );
    const late = completion.map((end, job) => end > problem.jobs[job].due);
    return {
      rule,
      items,
      completion,
      late,
      lateCount: late.filter(Boolean).length,
      ...evaluate(problem, items),
    };
  });
}

const $ = (id) => document.getElementById(id);
const gapText = (makespan, optimum) => `+${((makespan / optimum - 1) * 100).toFixed(1)}%`;

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

function svg(tag, attributes = {}, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function table(headers, rows) {
  const headRow = element("tr", {}, ...headers.map((text) => element("th", { scope: "col" }, text)));
  return element("table", {}, element("thead", {}, headRow), element("tbody", {}, ...rows));
}

// 눈금 간격을 1, 2, 5 × 10ⁿ 가운데서 고른다.
function tickStep(max, count) {
  const rough = max / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  return power * [1, 2, 5, 10].find((unit) => unit * power >= rough);
}

function drawChart(problem, result, timeMax) {
  const container = $("chart");
  const width = Math.max(300, container.clientWidth);
  const left = 40;
  const right = 16;
  const top = 26;
  const rowHeight = 38;
  const barHeight = 28;
  const bottom = top + problem.machineCount * rowHeight;
  const x = (time) => left + (time / timeMax) * (width - left - right);

  const chart = svg("svg", {
    width,
    height: bottom + 28,
    role: "img",
    "aria-label": `${problem.name} ${result.rule} 간트 차트. makespan ${result.makespan}. 자세한 값은 아래 표에 있습니다.`,
  });

  const step = tickStep(timeMax, width / 90);
  for (let time = 0; time <= timeMax; time += step) {
    chart.append(
      svg("line", { class: "grid", x1: x(time), x2: x(time), y1: top, y2: bottom }),
      svg("text", { x: x(time), y: bottom + 18, "text-anchor": "middle" }, time),
    );
  }
  chart.append(svg("line", { class: "axis", x1: left, x2: width - right, y1: bottom, y2: bottom }));
  for (let machine = 0; machine < problem.machineCount; machine += 1) {
    const y = top + machine * rowHeight + rowHeight / 2 + 4;
    chart.append(svg("text", { x: left - 10, y, "text-anchor": "end" }, `M${machine + 1}`));
  }

  for (const item of result.items) {
    const late = result.late[item.job];
    const barX = x(item.start) + 1; // 막대 사이를 2px 띄운다
    const barWidth = Math.max(1, x(item.end) - x(item.start) - 2);
    const y = top + item.machine * rowHeight + (rowHeight - barHeight) / 2;
    const group = svg("g", { class: late ? "bar late" : "bar", "data-job": item.job });
    group.append(svg("rect", { x: barX, y, width: barWidth, height: barHeight, rx: Math.min(4, barWidth / 2) }));
    if (late && barWidth > 6) {
      const lineY = y + barHeight - 4;
      group.append(svg("line", { class: "late-mark", x1: barX + 3, x2: barX + barWidth - 3, y1: lineY, y2: lineY }));
    }
    const label = `J${item.job + 1}`;
    if (barWidth >= label.length * 8 + 4) {
      group.append(svg("text", { x: barX + barWidth / 2, y: y + barHeight / 2 + 3, "text-anchor": "middle" }, label));
    }
    group.addEventListener("pointerenter", () => focusJob(chart, item.job));
    group.addEventListener("pointermove", (event) => showTooltip(event, problem, result, item));
    group.addEventListener("pointerleave", () => {
      focusJob(chart, null);
      $("tooltip").hidden = true;
    });
    chart.append(group);
  }

  const optimumX = x(problem.optimum);
  chart.append(
    svg("line", { class: "optimum", x1: optimumX, x2: optimumX, y1: top - 6, y2: bottom }),
    svg("text", { x: optimumX, y: 14, "text-anchor": optimumX > width - 60 ? "end" : "middle" }, `최적 ${problem.optimum}`),
  );
  container.replaceChildren(chart);
}

function focusJob(chart, job) {
  chart.classList.toggle("focusing", job !== null);
  for (const bar of chart.querySelectorAll(".bar")) {
    bar.classList.toggle("active", Number(bar.dataset.job) === job);
  }
}

function showTooltip(event, problem, result, item) {
  const { due, operations } = problem.jobs[item.job];
  const end = result.completion[item.job];
  const tooltip = $("tooltip");
  tooltip.textContent = [
    `J${item.job + 1} · ${item.operation + 1}/${operations.length}번째 공정 · M${item.machine + 1}`,
    `${item.start} ~ ${item.end} (${item.end - item.start} 걸림)`,
    `완료 ${end} / 납기 ${due}${end > due ? ` → ${end - due} 늦음` : ""}`,
  ].join("\n");
  tooltip.hidden = false;
  const { width, height } = tooltip.getBoundingClientRect();
  const above = event.clientY - height - 14;
  tooltip.style.left = `${Math.max(8, Math.min(event.clientX + 14, innerWidth - width - 8))}px`;
  tooltip.style.top = `${above < 8 ? event.clientY + 18 : above}px`;
}

function drawComparison(problem, results, selectedRule) {
  const best = (key) => Math.min(...results.map((result) => result[key]));
  const bests = { makespan: best("makespan"), totalTardiness: best("totalTardiness"), lateCount: best("lateCount") };
  const cell = (result, key, text) =>
    element("td", result[key] === bests[key] ? { class: "best" } : {}, text);

  const rows = results.map((result) =>
    element(
      "tr",
      result.rule === selectedRule ? { class: "selected" } : {},
      element("th", { scope: "row" }, result.rule),
      cell(result, "makespan", String(result.makespan)),
      element("td", {}, gapText(result.makespan, problem.optimum)),
      cell(result, "totalTardiness", String(result.totalTardiness)),
      cell(result, "lateCount", `${result.lateCount} / ${problem.jobs.length}`),
    ),
  );
  $("compare").replaceChildren(table(["규칙", "makespan", "최적값보다", "총 납기 지연", "늦은 작업"], rows));
}

function drawScheduleTable(result) {
  const rows = [...result.items]
    .sort((a, b) => a.job - b.job || a.operation - b.operation)
    .map((item) =>
      element(
        "tr",
        {},
        ...[`J${item.job + 1}`, item.operation + 1, `M${item.machine + 1}`, item.start, item.end].map((value) =>
          element("td", {}, String(value)),
        ),
      ),
    );
  $("schedule-table").replaceChildren(table(["작업", "공정", "기계", "시작", "끝"], rows));
}

function showError(error) {
  $("results").hidden = true;
  $("error").hidden = false;
  $("error").textContent = error.message;
}

function render(problems) {
  $("tooltip").hidden = true;
  const problem = problems[Number($("problem").value)];
  const rule = document.querySelector('input[name="rule"]:checked').value;
  $("rule-hint").textContent = RULE_HINTS[rule];

  let results;
  try {
    results = buildResults(problem);
  } catch (error) {
    showError(error);
    return;
  }
  $("error").hidden = true;
  $("results").hidden = false;

  const result = results.find((item) => item.rule === rule);
  $("chart-title").textContent = `${problem.name} · ${rule}`;
  $("summary").textContent =
    `makespan ${result.makespan} (최적 ${problem.optimum}보다 ${gapText(result.makespan, problem.optimum)}), 총 납기 지연 ${result.totalTardiness}`;
  // 규칙을 바꿔도 길이를 바로 비교할 수 있게 같은 시간 축을 쓴다.
  drawChart(problem, result, Math.max(...results.map((item) => item.makespan)));
  drawComparison(problem, results, rule);
  drawScheduleTable(result);
}

async function start() {
  let problems;
  try {
    const response = await fetch("data/lawrence.json");
    if (!response.ok) throw new Error(`응답 ${response.status}`);
    problems = await response.json();
  } catch (error) {
    showError(new Error(`문제 데이터를 불러오지 못했습니다. (${error.message})`));
    return;
  }

  $("problem").append(
    ...problems.map((problem, index) =>
      element("option", { value: index }, `${problem.name} (작업 ${problem.jobs.length}개, 기계 ${problem.machineCount}대)`),
    ),
  );
  $("rules").append(
    ...Object.keys(RULES).map((rule, index) => {
      const input = element("input", { type: "radio", name: "rule", value: rule, autocomplete: "off" });
      input.checked = index === 0;
      return element("label", {}, input, rule);
    }),
  );

  $("controls").addEventListener("change", () => render(problems));
  $("controls").addEventListener("submit", (event) => event.preventDefault());
  let lastWidth = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === lastWidth) return;
    lastWidth = innerWidth;
    render(problems);
  });
  render(problems);
}

// 테스트에서는 브라우저가 없으므로 화면을 그리지 않는다.
if (typeof document !== "undefined") start();
