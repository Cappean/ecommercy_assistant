# agent_leases.py

## import

```python
from collections.abc import Generator
from contextlib import contextmanager
from datetime import UTC, datetime, timedelta
from threading import Event, Thread
from uuid import uuid4

from sqlalchemy import or_, select, update
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models import AgentRun, AgentRunStatus
```

## 模块级定义

```python
LEASE_DURATION = timedelta(minutes=5)
HEARTBEAT_INTERVAL_SECONDS = 60
```

---

## `L18` AgentLeaseLostError

```python
class AgentLeaseLostError(RuntimeError):
    """租约丢失 / 被替换 / 已请求取消 / 超时时抛。"""
    pass
```

## `L22` create_lease_owner

```python
def create_lease_owner(prefix: str, run_id: int) -> str:
    """生成 lease_owner：{prefix}:{run_id}:{uuid4}。"""
```

## `L27` require_active_lease

```python
def require_active_lease(
    db: Session,
    *,
    run_id: int,
    lease_owner: str | None,
    for_update: bool = False,
) -> AgentRun:
    """校验这次运行还能干：存在、RUNNING、lease_owner 没被换、未请求取消、未超时；否则抛 AgentLeaseLostError。"""
```

## `L54` renew_active_lease

```python
def renew_active_lease(db: Session, *, run: AgentRun) -> None:
    """把 lease_expires_at 续到 now + 5 分钟。"""
```

## `L60` agent_lease_heartbeat

```python
@contextmanager
def agent_lease_heartbeat(run_id: int, lease_owner: str) -> Generator[None, None, None]:
    """with 上下文：起 daemon 线程每 60 秒续租一次，退出时停线程。续租的 UPDATE 带 lease_owner 条件，rowcount≠1 就主动退出。"""
```

## `L100` _is_due

```python
def _is_due(value: datetime, now: datetime) -> bool:
    """时区处理：naive 时间拿 now 的 naive 形式比。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.tool_gateway` | `require_active_lease` |
| `app.services.agent_runs` | `AgentLeaseLostError`, `agent_lease_heartbeat`, `create_lease_owner`, `renew_active_lease`, `require_active_lease` |
| `app.services.agent_workflows` | `AgentLeaseLostError`, `agent_lease_heartbeat`, `create_lease_owner`, `renew_active_lease`, `require_active_lease` |
