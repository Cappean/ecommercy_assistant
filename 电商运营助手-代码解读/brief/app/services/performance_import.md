# performance_import.py

## import

```python
import csv
from dataclasses import dataclass
from datetime import date
from decimal import Decimal, InvalidOperation
from io import StringIO

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import AdExperiment, CreativePlan, GeneratedAsset, PerformanceRecord, Product, PromotionLink
from app.schemas import PerformanceImportRowResult
from app.services.review import enrich_performance_metrics
```

---

## `L16` ParsedPerformanceRow

```python
@dataclass
class ParsedPerformanceRow:
    """解析后的经营数据导入行。"""
    row_number: int
    product: Product
    period_start: date
    period_end: date
    creative_plan_id: int | None
    ad_experiment_id: int | None
    promotion_link_id: int | None
    generated_asset_id: int | None
    impressions: int | None
    clicks: int | None
    ctr: Decimal | None
    conversions: int | None
    conversion_rate: Decimal | None
    spend: Decimal | None
    revenue: Decimal | None
    roi: Decimal | None
    notes: str | None


HEADER_ALIASES = {
    "product_name": "product_name",
    "商品名称": "product_name",
    "external_product_id": "external_product_id",
    "平台商品id": "external_product_id",
    "period_start": "period_start",
    "start_date": "period_start",
    "start": "period_start",
    "日期": "period_start",
    "开始日期": "period_start",
    "period_end": "period_end",
    "end_date": "period_end",
    "end": "period_end",
    "结束日期": "period_end",
    "creative_plan_id": "creative_plan_id",
    "plan_id": "creative_plan_id",
    "ad_experiment_id": "ad_experiment_id",
    "experiment_id": "ad_experiment_id",
    "generated_asset_id": "generated_asset_id",
    "asset_id": "generated_asset_id",
    "promotion_link_id": "promotion_link_id",
    "promotion_tracking_code": "promotion_tracking_code",
    "tracking_code": "promotion_tracking_code",
    "eo_tracking_code": "promotion_tracking_code",
    "impressions": "impressions",
    "exposure": "impressions",
    "曝光": "impressions",
    "clicks": "clicks",
    "click": "clicks",
    "点击": "clicks",
    "ctr": "ctr",
    "conversions": "conversions",
    "conversion": "conversions",
    "成交": "conversions",
    "conversion_rate": "conversion_rate",
    "cvr": "conversion_rate",
    "spend": "spend",
    "cost": "spend",
    "花费": "spend",
    "revenue": "revenue",
    "sales": "revenue",
    "成交额": "revenue",
    "roi": "roi",
    "notes": "notes",
    "note": "notes",
    "备注": "notes",
}
```

## `L85` preview_performance_import

```python
def preview_performance_import(
    db: Session,
    csv_text: str,
) -> tuple[list[ParsedPerformanceRow], list[PerformanceImportRowResult]]:
    """预览：校验每行商品、日期、数值，不写库。"""
```

## `L126` import_performance_records

```python
def import_performance_records(db: Session, csv_text: str) -> list[PerformanceImportRowResult]:
    """提交：逐行建 PerformanceRecord；导入后补算 CTR/转化率/ROI，但不覆盖用户显式填的值。"""
```

## `L167` _read_csv_rows

```python
def _read_csv_rows(csv_text: str) -> list[tuple[int, dict[str, str]]]:
    """读 CSV（去 BOM、跳过空行）。"""
```

## `L183` _parse_row

```python
def _parse_row(
    db: Session,
    row_number: int,
    row: dict[str, str],
) -> tuple[ParsedPerformanceRow | None, list[str], str | None, date | None, date | None]:
    """解析一行（商品 / 周期 / 数值 / 归因外键）。"""
```

## `L259` _resolve_product

```python
def _resolve_product(db: Session, row: dict[str, str], errors: list[str]) -> Product | None:
    """按商品名找 Product（有 workspace_id 就加过滤），找不到记错误。"""
```

## `L281` _ensure_belongs

```python
def _ensure_belongs(db: Session, model, item_id: int | None, product_id: int, field: str, errors: list[str]) -> None:
    """校验关联外键（素材/链接/实验）确实属于该商品。"""
```

## `L291` _parse_date

```python
def _parse_date(value: str, field: str, errors: list[str]) -> date | None:
    """解析 ISO 日期，失败记错误。"""
```

## `L304` _parse_optional_int

```python
def _parse_optional_int(value: str, field: str, errors: list[str]) -> int | None:
    """可选整数；空串 None。"""
```

## `L320` _parse_optional_decimal

```python
def _parse_optional_decimal(value: str, field: str, errors: list[str]) -> Decimal | None:
    """可选 Decimal；空串 None。"""
```

## `L335` _parse_optional_decimal_or_rate

```python
def _parse_optional_decimal_or_rate(value: str, field: str, errors: list[str]) -> Decimal | None:
    """支持「4%」这种百分数写法，换算成 0.04 入库。"""
```

## `L348` _empty_to_none

```python
def _empty_to_none(value: str) -> str | None:
    """空串变 None，否则 strip。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.workspace` | `import_performance_records`, `preview_performance_import` |
