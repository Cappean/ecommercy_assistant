# base.py

## import

```python
from app.models import Base
```

`Base` 本体定义在 `app/models.py`，这里只转一道手。

```python
__all__ = ["Base"]
```

唯一的使用方是 `alembic/env.py`：它从 `app.db.base` 取 `Base` 当 `target_metadata`，迁移才能扫到 `models.py` 里全部表。
