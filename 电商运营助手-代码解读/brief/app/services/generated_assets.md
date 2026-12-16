# generated_assets.py

## import

```python
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CreativePlan, GeneratedAsset
```

---

## `L7` create_generated_asset

```python
def create_generated_asset(
    db: Session,
    creative_plan: CreativePlan,
    asset_type: str,
    asset: dict,
    generation_job_id: int | None = None,
) -> GeneratedAsset:
    """按 url 去重建 GeneratedAsset；没提升成列的字段统一塞进 asset_metadata。"""
```

## `L46` sync_generated_assets_from_creative_plans

```python
def sync_generated_assets_from_creative_plans(db: Session, product_id: int) -> int:
    """兼容旧数据：把 creative_plan.content 里的 generated_images / generated_videos 同步进素材库；返回新增条数。"""
```

## `L68` _assets_from_content

```python
def _assets_from_content(content: dict | None, key: str) -> list[dict]:
    """从 content 里取列表，只留 dict 且 url 是字符串的项。"""
```

## `L76` _count_assets

```python
def _count_assets(db: Session, url: str) -> int:
    """url 已存在返回 1，否则 0。"""
```

## `L81` _asset_columns

```python
def _asset_columns() -> set[str]:
    """已提升为列名的字段集合；不在集合里的进 metadata。"""
```

## `L98` _optional_str

```python
def _optional_str(value: object) -> str | None:
    """非空字符串才返回，否则 None。"""
```

## `L103` _optional_int

```python
def _optional_int(value: object) -> int | None:
    """int 或纯数字字符串转 int，否则 None。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.products` | `sync_generated_assets_from_creative_plans` |
| `app.services.generation_jobs` | `create_generated_asset` |
