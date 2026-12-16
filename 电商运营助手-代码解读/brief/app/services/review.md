# review.py

## import

```python
import json
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, Field, ValidationError

from app.models import PerformanceRecord, Product
from app.services.llm import (
    LLMNotConfiguredError,
    LLMResponseError,
    create_json_chat_completion,
)
```

---

## `L15` ReviewReportOutput

```python
class ReviewReportOutput(BaseModel):
    """LLM 复盘报告输出的校验壳。"""
    summary: str = Field(min_length=1)
    insights: list[str] = Field(min_length=1, max_length=8)
    next_actions: list[str] = Field(min_length=1, max_length=8)
```

## `L21` enrich_performance_metrics

```python
def enrich_performance_metrics(payload: dict) -> dict:
    """给经营数据入参补算：用户没填 ctr / conversion_rate / roi 时用 impressions/clicks/conversions/spend/revenue 算；已填的不覆盖。"""
```

## `L41` generate_review

```python
def generate_review(product: Product) -> dict:
    """对外入口：先 LLM 复盘，失败退规则版。"""
```

## `L52` generate_llm_review

```python
def generate_llm_review(product: Product) -> dict[str, Any]:
    """调 create_json_chat_completion 并校验 ReviewReportOutput；只复盘最近一期、历史期做上下文。"""
```

## `L74` _build_review_messages

```python
def _build_review_messages(
    product: Product,
    latest_record: PerformanceRecord,
) -> list[dict[str, str]]:
    """拼 system + user 消息。"""
```

## `L113` generate_rule_based_review

```python
def generate_rule_based_review(product: Product) -> dict:
    """规则版复盘：按最新一期数据拼 summary / insights / next_actions。"""
```

## `L138` _review_context_payload

```python
def _review_context_payload(product: Product, latest_record: PerformanceRecord) -> str:
    """经营记录 + 诊断 + 素材实验上下文 → JSON 字符串进 prompt，不含广告账号凭据。"""
```

## `L174` _performance_record_payload

```python
def _performance_record_payload(record: PerformanceRecord) -> dict[str, Any]:
    """把单条 PerformanceRecord 变成 prompt 用的 dict。"""
```

## `L215` _ratio

```python
def _ratio(numerator: Decimal | int | None, denominator: Decimal | int | None) -> Decimal | None:
    """安全除法：任一为空、分母为 0 返回 None；结果 quantize 到 4 位。"""
```

## `L229` _latest_record

```python
def _latest_record(records: list[PerformanceRecord]) -> PerformanceRecord | None:
    """按 (period_end, created_at) 取最新记录，空列表返回 None。"""
```

## `L236` _insights

```python
def _insights(
    record: PerformanceRecord,
    creative_title: str,
    experiment_name: str | None = None,
) -> list[str]:
    """规则版 insights 列表。"""
```

## `L276` _next_actions

```python
def _next_actions(
    record: PerformanceRecord,
    product: Product,
    experiment_name: str | None = None,
) -> list[str]:
    """规则版 next_actions 列表。"""
```

## `L304` _format_decimal

```python
def _format_decimal(value: Decimal | None) -> str:
    """Decimal 格式化成两位小数；None 显示 -。"""
```

## `L311` _format_percent

```python
def _format_percent(value: Decimal | None) -> str:
    """Decimal 转百分比字符串（乘以 100 加 %）；None 显示 -。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.tool_gateway` | `generate_review` |
| `app.api.routes.products` | `enrich_performance_metrics`, `generate_review` |
| `app.api.routes.workspace` | `enrich_performance_metrics` |
| `app.services.performance_import` | `enrich_performance_metrics` |
