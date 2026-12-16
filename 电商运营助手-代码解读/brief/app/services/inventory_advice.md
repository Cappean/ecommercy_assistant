# inventory_advice.py

## import

```python
import json
from typing import Any

from pydantic import BaseModel, Field, ValidationError

from app.models import Store
from app.schemas import StoreInventoryRow
from app.services.llm import LLMNotConfiguredError, LLMResponseError, create_json_chat_completion
```

---

## `L11` InventoryAdviceOutput

```python
class InventoryAdviceOutput(BaseModel):
    """LLM 返回的库存建议校验壳。"""
    summary: str = Field(min_length=1)
    risks: list[str] = Field(default_factory=list)
    replenishment_actions: list[str] = Field(default_factory=list)
    operation_actions: list[str] = Field(default_factory=list)
    ad_controls: list[str] = Field(default_factory=list)
```

## `L19` generate_inventory_advice

```python
def generate_inventory_advice(store: Store, rows: list[StoreInventoryRow]) -> dict[str, Any]:
    """对外入口：先试 LLM 版，失败降级规则版，并把失败原因写进 raw_output.fallback_reason。"""
```

## `L30` generate_llm_inventory_advice

```python
def generate_llm_inventory_advice(store: Store, rows: list[StoreInventoryRow]) -> dict[str, Any]:
    """调 create_json_chat_completion 并校验为 InventoryAdviceOutput；返回 source=llm + raw_output（model / usage / llm_output）。"""
```

## `L51` generate_rule_based_inventory_advice

```python
def generate_rule_based_inventory_advice(store: Store, rows: list[StoreInventoryRow]) -> dict[str, Any]:
    """规则版：按「低库存 / 锁定占比≥50% / 可用≤0」三类挑 SKU，拼 summary / risks / replenishment_actions / operation_actions / ad_controls。"""
```

## `L109` _build_inventory_messages

```python
def _build_inventory_messages(store: Store, rows: list[StoreInventoryRow]) -> list[dict[str, str]]:
    """拼 system + user 两条消息；user 里带输出 JSON 结构和库存数据。"""
```

## `L141` _inventory_payload

```python
def _inventory_payload(store: Store, rows: list[StoreInventoryRow]) -> str:
    """序列化 {store 摘要, skus 行} 为 JSON 字符串（ensure_ascii=False）。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.tool_gateway` | `generate_inventory_advice` |
| `app.api.routes.stores` | `generate_inventory_advice` |
