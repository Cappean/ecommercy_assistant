# competitor_monitor_scheduler.py

## import

```python
from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import CompetitorMonitor
from app.schemas import CompetitorMonitorSchedulerRunResult
from app.services.competitor_monitoring import run_competitor_monitor
```

---

## `L11` run_due_competitor_monitors

```python
def run_due_competitor_monitors(
    db: Session,
    *,
    limit: int = 20,
    now: datetime | None = None,
) -> CompetitorMonitorSchedulerRunResult:
    """只查 active 且 next_check_at <= now 的监控（按 next_check_at 排序、limit 20），逐个调 run_competitor_monitor；单个失败记 errors 继续下一条。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.workspace` | `run_due_competitor_monitors` |
