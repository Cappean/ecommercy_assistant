# outbox.py

## import

```python
from datetime import UTC, datetime, timedelta

from sqlalchemy import or_, select

from app.db.session import SessionLocal
from app.core.config import get_settings
from app.models import OutboxEvent, OutboxEventStatus
```

---

## `L10` dispatch_pending_outbox_events

```python
def dispatch_pending_outbox_events(*, limit: int = 50) -> int:
    """用 FOR UPDATE SKIP LOCKED 捞一批 PENDING 事件逐条发布；失败按 2^attempts 秒退避重试，10 次后置 FAILED；返回成功发布条数。"""
```

## `L48` kick_outbox_dispatcher

```python
def kick_outbox_dispatcher() -> None:
    """把 dispatch_outbox_events_task 丢进 celery_maintenance_queue 异步执行；延迟 import tasks 避免循环依赖。"""
```

## `L55` _publish_event

```python
def _publish_event(event: OutboxEvent) -> None:
    """目前只认 workflow.run.requested 一种事件，转成 run_registered_agent_workflow_task.apply_async。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.agent_platform` | `kick_outbox_dispatcher` |
| `app.services.agent_runs` | `kick_outbox_dispatcher` |
| `app.worker.tasks` | `dispatch_pending_outbox_events` |
