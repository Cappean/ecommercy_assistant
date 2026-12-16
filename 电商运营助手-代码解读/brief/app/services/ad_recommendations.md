# ad_recommendations.py

## import

```python
import json
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, Field, ValidationError

from app.models import CreativePlanStatus, CreativePlanType, PerformanceRecord, Product
from app.services.llm import (
    LLMNotConfiguredError,
    LLMResponseError,
    create_json_chat_completion,
)
```

`app.models` 提供 `Product` / `PerformanceRecord` 和两个创意方案枚举；`app.services.llm` 提供 JSON 补全调用与两类可预期的失败异常。

---

## `L15` AudienceSegmentOutput

```python
class AudienceSegmentOutput(BaseModel):
    """投放建议里的一类定向人群。"""

    name: str = Field(min_length=1)
    """人群名，如「核心需求人群」"""
    rationale: str = Field(min_length=1)
    """为什么投这群人"""
    targeting: list[str] = Field(min_length=1, max_length=8)
    """定向标签，1-8 条"""
```

## `L21` BudgetPlanOutput

```python
class BudgetPlanOutput(BaseModel):
    """预算方案。一份建议里只有一个，字段不是列表。"""

    daily_budget: str = Field(min_length=1)
    """日预算建议，建议值用文本而不是数字，模型更爱写「先小预算测试」"""
    allocation: list[str] = Field(min_length=1, max_length=8)
    """预算怎么分"""
    stop_loss_rule: str = Field(min_length=1)
    """止损线"""
```

## `L27` CreativeTestOutput

```python
class CreativeTestOutput(BaseModel):
    """一条 A/B 创意测试计划。"""

    name: str = Field(min_length=1)
    """测试名"""
    hypothesis: str = Field(min_length=1)
    """假设：换这个素材方向应该带来什么变化"""
    asset_direction: str = Field(min_length=1)
    """素材要往哪个方向做"""
    success_metric: str = Field(min_length=1)
    """用什么指标判断成败"""
```

## `L34` AdRecommendationOutput

```python
class AdRecommendationOutput(BaseModel):
    """LLM 整份投放建议的校验壳，模型返回的 JSON 必须长成这个结构。"""

    summary: str = Field(min_length=1)
    objective: str = Field(min_length=1)
    audience_segments: list[AudienceSegmentOutput] = Field(min_length=1, max_length=5)
    budget_plan: BudgetPlanOutput
    creative_tests: list[CreativeTestOutput] = Field(min_length=1, max_length=6)
    bid_strategy: list[str] = Field(min_length=1, max_length=8)
    risk_controls: list[str] = Field(min_length=1, max_length=8)
    next_steps: list[str] = Field(min_length=1, max_length=8)
```

**这四个类只服务 LLM 那条路**：`generate_llm_ad_recommendation` 用 `model_validate` 校验模型输出，规则版不经过它们（直接拼 dict，字段名与这边逐项对齐）。`Field(min_length=1)` 是「必填且非空」的简写；集合字段另带 `max_length`（人群 ≤5、测试 ≤6、其余 ≤8），压住模型一次吐太多的倾向。

---

## `L45` generate_ad_recommendation

```python
def generate_ad_recommendation(product: Product) -> dict[str, Any]:
```

**本文件唯一的对外入口**。调 LLM 版，任一 `LLMNotConfiguredError` / `LLMResponseError` / `ValidationError` 落空就整份退到规则版，并把失败原因追加为 `content["risk_controls"]` 的最后一条。两条路返回同构的 `{"source", "summary", "content"}`，调用方不用分情况处理。

## `L56` generate_llm_ad_recommendation

```python
def generate_llm_ad_recommendation(product: Product) -> dict[str, Any]:
```

`source` 固定 `"llm"`；`content` 是 `AdRecommendationOutput.model_dump()` 再补一个 `llm_model`（原始响应的 `model` 名）。

## `L76` generate_rule_based_ad_recommendation

```python
def generate_rule_based_ad_recommendation(product: Product) -> dict[str, Any]:
```

`source` 固定 `"rules"`；`content` 字段名与 `AdRecommendationOutput` 逐项对齐。**不依赖任何模型 Key**，只读 `Product` 上已经挂着的卖点、创意方案和经营记录。

---

## `L158` _build_ad_messages

```python
def _build_ad_messages(product: Product) -> list[dict[str, str]]:
```

两条消息（system + user）：system 定「资深投放策略专家、只许输出合法 JSON」，user 里嵌完整输出结构与 `_ad_context_payload(product)`。

## `L191` _ad_context_payload

```python
def _ad_context_payload(product: Product) -> str:
```

商品 + 最新一条诊断 + 最近 5 条经营记录 + 最近 8 个创意方案，序列化成 JSON 字符串。只取本系统已有数据，不含平台账号密钥或未授权抓取内容。

---

## `L248` _latest_record

```python
def _latest_record(records: list[PerformanceRecord]) -> PerformanceRecord | None:
```

空列表返回 `None`（调用方按「无历史数据」处理），否则按 `(period_end, created_at)` 取最大。

## `L255` _objective

```python
def _objective(record: PerformanceRecord | None) -> str:
```

投放目标一句话，五档：无记录 → 冷启动；ROI ≥ 2 → 小步放量；CTR < 0.02 → 提升点击；转化率 < 0.02 → 提升转化；其余 → 持续测试。

## `L269` _budget

```python
def _budget(record: PerformanceRecord | None) -> str:
```

三档：无记录或无消耗 → 小预算测试；ROI ≥ 2 → 可加 20%-30%；其余 → 不加量只做平行测试。

## `L279` _bid_strategy

```python
def _bid_strategy(record: PerformanceRecord | None) -> list[str]:
```

出价建议，只分「无记录 / ROI ≥ 2 / 其余」三档，每档两条。

## `L289` _plan_direction

```python
def _plan_direction(content: dict) -> str:
```

从创意方案的 `content` 里依次找 `visual_focus` / `layout` / `angle` / `hook` 第一个非空字符串；都没有就返回一句默认素材方向。

---

## 谁在用它

| 模块 | 用法 |
|---|---|
| `app/api/routes/products.py` | 导入时改名 `build_ad_recommendation`，投放建议生成路由调用 |
| `app/agents/tool_gateway.py` | 工具名 `ad.recommendation.draft` 直接调 `generate_ad_recommendation` |
