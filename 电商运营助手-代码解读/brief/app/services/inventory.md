# inventory.py

## import

```python
from sqlalchemy.orm import Session

from app.models import InventoryItem, InventoryMovement, InventoryMovementType, ProductSku
```

---

## `L6` InventoryAdjustmentError

```python
class InventoryAdjustmentError(ValueError):
    """库存变更越界、或动作与 delta 方向不匹配时抛。"""
    pass
```

## `L10` create_inventory_item_for_sku

```python
def create_inventory_item_for_sku(
    db: Session,
    sku: ProductSku,
    *,
    initial_quantity: int = 0,
    warning_threshold: int = 0,
    location: str | None = None,
    operator_name: str | None = None,
) -> InventoryItem:
    """给新 SKU 建库存档案（数量从 0 起）；initial_quantity > 0 时顺手写一条 INBOUND 流水。"""
```

## `L43` adjust_inventory

```python
def adjust_inventory(
    db: Session,
    item: InventoryItem,
    *,
    movement_type: InventoryMovementType,
    quantity_delta: int = 0,
    locked_delta: int = 0,
    reason: str | None = None,
    reference_type: str | None = None,
    reference_id: str | None = None,
    operator_name: str | None = None,
) -> InventoryMovement:
    """库存唯一写入口：改 quantity / locked_quantity 并追加一条带前后值的 InventoryMovement；违规抛 InventoryAdjustmentError。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.products` | `InventoryAdjustmentError`, `adjust_inventory`, `create_inventory_item_for_sku` |
| `app.api.routes.workspace` | `create_inventory_item_for_sku`, `adjust_inventory` |
| `app.services.sku_inventory_import` | `create_inventory_item_for_sku` |
