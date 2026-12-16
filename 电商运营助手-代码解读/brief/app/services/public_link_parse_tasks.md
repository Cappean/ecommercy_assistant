# public_link_parse_tasks.py

## import

```python
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.models import Competitor, Product, PublicLinkParseTask
from app.schemas import CompetitorUrlImport
from app.services.link_extraction import LinkExtractionError, fetch_competitor_profile
```

---

## `L10` enqueue_competitor_import_task

```python
def enqueue_competitor_import_task(
    db: Session,
    product: Product,
    payload: CompetitorUrlImport,
) -> PublicLinkParseTask:
    """只落一条 pending 任务就返回，不立刻抓取——实际解析留给后台跑。"""
```

## `L33` run_public_link_parse_task

```python
def run_public_link_parse_task(db: Session, task: PublicLinkParseTask) -> PublicLinkParseTask:
    """执行任务：仅 pending/failed 可跑；调 fetch_competitor_profile 成功就建 Competitor 并写 result；失败走 _mark_failed。"""
```

## `L76` _mark_failed

```python
def _mark_failed(task: PublicLinkParseTask, error: str) -> None:
    """失败后 attempts 未到 max_attempts 回 pending 并延后 5×attempts 分钟；到上限置 failed。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.products` | `enqueue_competitor_import_task`, `run_public_link_parse_task` |
