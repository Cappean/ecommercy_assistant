# competitor_monitoring.py

## import

```python
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy.orm import Session

from app.models import Competitor, CompetitorMonitor, CompetitorMonitorSnapshot
from app.services.link_extraction import LinkExtractionError, fetch_competitor_profile
```

---

## `L10` next_check_time

```python
def next_check_time(interval_days: int, base: datetime | None = None) -> datetime:
    """下次检查时间 = base + interval_days 天。"""
```

## `L16` run_competitor_monitor

```python
def run_competitor_monitor(db: Session, monitor: CompetitorMonitor) -> CompetitorMonitorSnapshot:
    """跑一次监控：抓资料 → 对比变化 → 写快照 → 更新竞品档案 → 推进 next_check_at；失败也写一条 failed 快照。"""
```

## `L58` compare_competitor_changes

```python
def compare_competitor_changes(competitor: Competitor, payload: dict) -> list[str]:
    """只比 title / price / sales_hint / selling_points 四项；输出变化描述列表，无变化返回 [No obvious change detected]。"""
```

## `L82` _failed_snapshot

```python
def _failed_snapshot(
    monitor: CompetitorMonitor,
    checked_at: datetime,
    error: str,
) -> CompetitorMonitorSnapshot:
    """构造 status=failed 的快照。"""
```

## `L101` _apply_profile_to_competitor

```python
def _apply_profile_to_competitor(competitor: Competitor, payload: dict) -> None:
    """抓到的非空字段写回 Competitor；空值不覆盖——一次失败不会把手工资料抹掉。"""
```

## `L111` _decimal_or_none

```python
def _decimal_or_none(value: object) -> Decimal | None:
    """None/空串 → None；Decimal 原样；其他 Decimal(str(v))。"""
```

## `L121` _format_value

```python
def _format_value(value: object) -> str:
    """None/空串显示 -。"""
```

## `L128` _json_payload

```python
def _json_payload(payload: dict) -> dict:
    """把 Decimal 转成字符串，方便进 JSON。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.tool_gateway` | `run_competitor_monitor` |
| `app.api.routes.products` | `next_check_time`, `run_competitor_monitor` |
| `app.services.competitor_monitor_scheduler` | `run_competitor_monitor` |
