# agent_maintenance.py

## import

```python
from datetime import UTC, datetime

from sqlalchemy import or_, select

from app.db.session import SessionLocal
from app.models import (
    AgentApproval,
    AgentApprovalStatus,
    AgentMemory,
    AgentMemoryStatus,
    AgentRun,
    AgentRunEvent,
    AgentRunStatus,
    AgentTask,
    AgentTaskStatus,
    OutboxEvent,
)
```

---

## `L20` maintain_agent_runtime

```python
def maintain_agent_runtime() -> dict[str, int]:
    """一次维护扫三类：RUNNING 且（已请求取消 / 超时 / 租约过期）的 run、过期的 PENDING 审批、到期的 ACTIVE 记忆；返回各计数。租约过期的 run 会 attempt+1 并写一条 OutboxEvent 重新入队。"""
```

## `L134` _finish_run

```python
def _finish_run(
    run: AgentRun,
    task: AgentTask | None,
    run_status: AgentRunStatus,
    task_status: AgentTaskStatus,
    now: datetime,
) -> None:
    """把 run / task 置终态，并清空 lease_owner 与 lease_expires_at。"""
```

## `L152` _is_due

```python
def _is_due(value: datetime | None, now: datetime) -> bool:
    """None 返回 False；naive 时间拿 now 的 naive 形式比。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.worker.tasks` | `maintain_agent_runtime` |
