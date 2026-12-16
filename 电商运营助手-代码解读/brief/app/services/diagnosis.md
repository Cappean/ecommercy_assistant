# diagnosis.py

## import

```python
import json
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, Field, ValidationError

from app.models import Product
from app.services.llm import (
    LLMNotConfiguredError,
    LLMResponseError,
    create_json_chat_completion,
)
```

---

## `L15` ProductDiagnosisOutput

```python
class ProductDiagnosisOutput(BaseModel):
    """LLM 诊断输出的校验壳。"""
    positioning: str = Field(min_length=1)
    price_band: str = Field(min_length=1)
    audience_insights: list[str] = Field(default_factory=list)
    pain_points: list[str] = Field(default_factory=list)
    selling_point_analysis: list[str] = Field(default_factory=list)
    risks: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
```

## `L25` generate_product_diagnosis

```python
def generate_product_diagnosis(product: Product) -> dict[str, Any]:
    """对外入口：先 LLM 版，异常则退规则版。"""
```

## `L36` generate_llm_diagnosis

```python
def generate_llm_diagnosis(product: Product) -> dict[str, Any]:
    """调 create_json_chat_completion，并按 ProductDiagnosisOutput 校验。"""
```

## `L58` _build_diagnosis_messages

```python
def _build_diagnosis_messages(product: Product) -> list[dict[str, str]]:
    """拼 system + user 两条消息（含输出结构与商品上下文）。"""
```

## `L93` _product_payload

```python
def _product_payload(product: Product) -> str:
    """商品 + 竞品等已有资料序列化成 JSON（ensure_ascii=False），不加平台账号信息。"""
```

## `L122` generate_rule_based_diagnosis

```python
def generate_rule_based_diagnosis(product: Product) -> dict:
    """规则版诊断：拼出完整诊断字段（positioning / price_band / audience_insights / pain_points / selling_point_analysis / risks / recommendations）。"""
```

## `L165` _price_band

```python
def _price_band(product_price: Decimal | None, competitor_prices: list[Decimal]) -> str:
    """价格带：无售价或无竞品价时给提示文案；有则给 min-max 区间与均价。"""
```

## `L190` _positioning

```python
def _positioning(
    product: Product,
    differentiated_points: list[str],
    overlap_points: list[str],
) -> str:
    """定位描述。"""
```

## `L211` _audience_insights

```python
def _audience_insights(product: Product) -> list[str]:
    """人群洞察只读 product.target_audience；缺就提示补充画像。"""
```

## `L226` _pain_points

```python
def _pain_points(product: Product, competitor_points: list[str]) -> list[str]:
    """痛点：商品卖点与竞品卖点对比得出缺口。"""
```

## `L256` _selling_point_analysis

```python
def _selling_point_analysis(
    selling_points: list[str],
    differentiated_points: list[str],
    overlap_points: list[str],
) -> list[str]:
    """卖点分析。"""
```

## `L274` _risks

```python
def _risks(
    product: Product,
    competitor_prices: list[Decimal],
    overlap_points: list[str],
) -> list[str]:
    """风险列表。"""
```

## `L295` _recommendations

```python
def _recommendations(
    product: Product,
    competitor_prices: list[Decimal],
    differentiated_points: list[str],
) -> list[str]:
    """下一步建议列表。"""
```

## `L317` _flatten

```python
def _flatten(values: list[list[str]]) -> list[str]:
    """拍平「列表的列表」。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.specialists` | `ProductDiagnosisOutput` |
| `app.agents.tool_gateway` | `generate_product_diagnosis` |
| `app.api.routes.products` | `generate_product_diagnosis` |
