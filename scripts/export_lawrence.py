"""Lawrence 문제(LA01~LA40)를 data/lawrence.json으로 저장한다. 처음 한 번만 실행한다.

실행: .venv\\Scripts\\python.exe scripts\\export_lawrence.py
"""

import json
import random
import sys
from pathlib import Path

from job_shop_lib.benchmarking import load_benchmark_instance

OUTPUT = Path(__file__).resolve().parent.parent / "data" / "lawrence.json"
SEED = 2026  # 다시 만들어도 같은 납기가 나오게 고정한다
DUE_MIN, DUE_MAX = 1.2, 2.0  # docs/rules.md의 납기 기준


def main():
    if OUTPUT.exists():
        sys.exit(f"이미 있어서 만들지 않았습니다: {OUTPUT}")

    rng = random.Random(SEED)
    problems = []
    for number in range(1, 41):
        instance = load_benchmark_instance(f"la{number:02d}")
        jobs = []
        for machines, durations in zip(
            instance.machines_matrix, instance.durations_matrix
        ):
            jobs.append(
                {
                    "due": round(sum(durations) * rng.uniform(DUE_MIN, DUE_MAX)),
                    "operations": [
                        {"machine": int(m), "duration": int(d)}
                        for m, d in zip(machines, durations)
                    ],
                }
            )
        problems.append(
            {
                "name": f"LA{number:02d}",
                "machineCount": instance.num_machines,
                "optimum": instance.metadata["optimum"],
                "jobs": jobs,
            }
        )

    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(json.dumps(problems, separators=(",", ":")), encoding="utf-8")
    print(f"{len(problems)}개 문제 저장: {OUTPUT}")


if __name__ == "__main__":
    main()
