# ad_experiments.py

## import

```python
from collections import defaultdict
from datetime import date
from decimal import Decimal
from typing import Any

from app.models import GeneratedAsset, PerformanceRecord, Product, PromotionLink
```

---

## `L9` build_ad_experiment_payload

```python
def build_ad_experiment_payload(product: Product) -> dict[str, Any]:
    """拼一个 draft 实验计划：挑表现最好的素材和链接，默认日预算 300 元、status=draft——只是计划，不创建广告。"""
```

## `L45` _best_asset

```python
def _best_asset(
    assets: list[GeneratedAsset],
    records: list[PerformanceRecord],
) -> dict[str, Any] | None:
    """素材侧最佳：转调 _best_by_records(..., 'generated_asset_id')。"""
```

## `L53` _best_link

```python
def _best_link(
    links: list[PromotionLink],
    records: list[PerformanceRecord],
) -> dict[str, Any] | None:
    """链接侧最佳：转调 _best_by_records(..., 'promotion_link_id')。"""
```

## `L61` _best_by_records

```python
def _best_by_records(
    items: list[GeneratedAsset] | list[PromotionLink],
    records: list[PerformanceRecord],
    record_field: str,
) -> dict[str, Any] | None:
    """按 record 上的外键字段归组汇总 impressions/clicks/revenue/spend，按 (roi, ctr, record_count) 降序取第一；完全没有记录时返回第一个候选项、roi/ctr 为 None。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.products` | `build_ad_experiment_payload` |
