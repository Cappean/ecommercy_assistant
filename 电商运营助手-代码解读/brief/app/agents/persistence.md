# persistence.py

## import

```python
from collections.abc import Generator
from contextlib import contextmanager
from typing import Any

from langgraph.checkpoint.postgres import PostgresSaver

from app.core.config import get_settings
```

---

## `L11` open_postgres_checkpointer

```python
@contextmanager
def open_postgres_checkpointer() -> Generator[Any, None, None]:
    """打开 PostgresSaver checkpointer（用 agent_checkpoint_connection_url）并 setup 表；每个 Celery 任务独立持连接，防 fork 后复用父进程连接。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.services.agent_runs` | `open_postgres_checkpointer` |
| `app.services.agent_workflows` | `open_postgres_checkpointer` |
