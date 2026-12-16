# ad_experiment_stats.py

## import

```python
from datetime import date
from decimal import Decimal
from typing import Any

from app.models import AdExperiment, PerformanceRecord, Product
```

## 模块级定义

```python
ZERO = Decimal("0")
```

---

## `L11` build_ad_experiment_dashboard

```python
def build_ad_experiment_dashboard(product: Product) -> dict[str, Any]:
    """组装看板：每个实验一行汇总，再算总计与 overall_roi；best_experiment 是排序后第一个有数据的行。"""
```

## `L45` _summarize_experiment

```python
def _summarize_experiment(
    experiment: AdExperiment,
    records: list[PerformanceRecord],
) -> dict[str, Any]:
    """按 record.ad_experiment_id == experiment.id 取关联经营记录，求和并算 ctr / conversion_rate / roi / cpc / cpa。"""
```

## `L96` _experiment_decision

```python
def _experiment_decision(
    status: str,
    record_count: int,
    ctr: Decimal | None,
    roi: Decimal | None,
    spend: Decimal,
) -> tuple[str, str]:
    """只读决策标签：无数据→needs_data；暂停/归档→observe；ROI≥3 且 CTR≥4%→scale；ROI≥2→keep；花了钱且 ROI<1→pause。不触发任何自动动作。"""
```

## `L119` _ratio

```python
def _ratio(numerator: Decimal, denominator: Decimal) -> Decimal | None:
    """分母 ≤0 返回 None，避免除零。"""
```

## `L126` _min_date

```python
def _min_date(values: Any) -> date | None:
    """忽略 None 取最小值，全空返回 None。"""
```

## `L132` _max_date

```python
def _max_date(values: Any) -> date | None:
    """忽略 None 取最大值，全空返回 None。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.products` | `build_ad_experiment_dashboard` |
