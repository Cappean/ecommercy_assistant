# sku_inventory_import.py

## import

```python
import csv
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from io import StringIO

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Product, ProductSku
from app.schemas import SkuInventoryImportRowResult
from app.services.inventory import create_inventory_item_for_sku
```

---

## `L15` ParsedSkuInventoryRow

```python
@dataclass
class ParsedSkuInventoryRow:
    """解析后的 SKU+库存导入行，product 已经是 ORM 实例。"""
    row_number: int
    product: Product
    sku_code: str
    sku_name: str
    price: Decimal | None
    cost: Decimal | None
    initial_quantity: int
    warning_threshold: int
    location: str | None
```

## `L27` preview_sku_inventory_import

```python
def preview_sku_inventory_import(
    db: Session,
    csv_text: str,
) -> tuple[list[ParsedSkuInventoryRow], list[SkuInventoryImportRowResult]]:
    """预览：按 product_name 找商品（找不到报错）、sku_code / sku_name 必填、同商品下 SKU 编码不能重复；不写库。"""
```

## `L68` import_sku_inventory

```python
def import_sku_inventory(db: Session, csv_text: str) -> list[SkuInventoryImportRowResult]:
    """只处理 valid 行：建 ProductSku 后调 create_inventory_item_for_sku 写初始库存，和手工录入同一口径；一次 commit。"""
```

## `L105` _read_csv_rows

```python
def _read_csv_rows(csv_text: str) -> list[tuple[int, dict[str, str]]]:
    """DictReader 读 CSV，去 BOM、跳过空行。"""
```

## `L117` _parse_row

```python
def _parse_row(
    db: Session,
    row_number: int,
    row: dict[str, str],
) -> tuple[ParsedSkuInventoryRow | None, list[str], str | None, str | None, str | None]:
    """解析一行并查库：商品必须已存在；同一商品下 SKU 编码不能已存在。"""
```

## `L181` _value

```python
def _value(row: dict[str, str], *keys: str) -> str:
    """按候选列名取值并 strip。"""
```

## `L191` _parse_decimal

```python
def _parse_decimal(value: str, field: str, errors: list[str]) -> Decimal | None:
    """空串返回 None；非法或负数记错误。"""
```

## `L206` _parse_int

```python
def _parse_int(value: str, field: str, errors: list[str]) -> int:
    """空串按 0；非整数或负数记错误。"""
```

## `L221` _empty_to_none

```python
def _empty_to_none(value: str) -> str | None:
    """非空字符串才返回，否则 None。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.workspace` | `import_sku_inventory`, `preview_sku_inventory_import` |
