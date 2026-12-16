# product_import.py

## import

```python
import csv
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from io import StringIO

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Platform, Product, Store
from app.schemas import ProductImportRowResult
```

---

## `L14` ParsedProductRow

```python
@dataclass
class ParsedProductRow:
    """解析后的商品导入行，全部字段已校验标准化。"""
    row_number: int
    store_name: str | None
    platform: Platform
    name: str
    category: str | None
    price: Decimal | None
    cost: Decimal | None
    target_audience: str | None
    selling_points: list[str]
    external_product_id: str | None
    platform_status: str | None
```

## `L28` preview_product_import

```python
def preview_product_import(csv_text: str) -> tuple[list[ParsedProductRow], list[ProductImportRowResult]]:
    """只校验不写库：返回 (有效行, 逐行结果)。表头同时认英文与中文列名（name / 商品名称 等）。"""
```

## `L64` import_products

```python
def import_products(db: Session, csv_text: str) -> list[ProductImportRowResult]:
    """先跑预览，只把 valid 行写库；店铺按 (name, platform) 复用或新建；回填 status=created 与 product_id，整批结束时 commit 一次。"""
```

## `L99` _read_csv_rows

```python
def _read_csv_rows(csv_text: str) -> list[tuple[int, dict[str, str]]]:
    """DictReader 读 CSV，去 BOM、跳过空行；返回 (行号从 2 起, 行字典)。"""
```

## `L111` _parse_row

```python
def _parse_row(row_number: int, row: dict[str, str]) -> tuple[ParsedProductRow | None, list[str]]:
    """解析一行：name 必填、platform 必须能转枚举、price/cost 必须非负数字，任一不合规进 errors。"""
```

## `L145` _get_or_create_store

```python
def _get_or_create_store(db: Session, store_name: str | None, platform: Platform) -> Store | None:
    """同名店铺按 platform 找（workspace_id 有值就加过滤），找不到就新建。"""
```

## `L166` _value

```python
def _value(row: dict[str, str], *keys: str) -> str:
    """按候选列名依次取值并 strip，用来兼容中文表头。"""
```

## `L176` _parse_platform

```python
def _parse_platform(value: str, errors: list[str]) -> Platform | None:
    """值转 Platform 枚举；非法记错误并返回 None。"""
```

## `L185` _parse_decimal

```python
def _parse_decimal(value: str, field: str, errors: list[str]) -> Decimal | None:
    """空串返回 None；Decimal 解析失败或负数记错误。"""
```

## `L200` _split_points

```python
def _split_points(value: str) -> list[str]:
    """卖点按中英文逗号、分号、换行拆成列表。"""
```

## `L212` _empty_to_none

```python
def _empty_to_none(value: str) -> str | None:
    """非空字符串才返回，否则 None。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.workspace` | `import_products`, `preview_product_import` |
