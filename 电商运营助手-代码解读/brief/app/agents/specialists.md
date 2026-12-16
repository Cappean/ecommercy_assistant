# specialists.py

## import

```python
import json
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Any, Protocol

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.agents.contracts import (
    CreativePlanDraft,
    DiagnosisDraft,
    ModelUsage,
    ProductContext,
    QualityIssue,
    QualityReport,
)
from app.agents.harness import normalize_model_usage
from app.services.diagnosis import ProductDiagnosisOutput
from app.services.llm import (
    LLMNotConfiguredError,
    LLMResponseError,
    create_json_chat_completion,
)
```

---

## `L25` ModelCallResult

```python
class ModelCallResult(BaseModel):
    """一次模型调用的结果：结构化内容 + 用量。"""
    model_config = ConfigDict(extra="forbid")

    output: dict[str, Any]
    model: str | None = None
    usage: ModelUsage = Field(default_factory=ModelUsage)
```

## `L33` CompletionClient

```python
class CompletionClient(Protocol):
    """模型客户端协议（可注入，方便测试替换）。"""
    def __call__(
        self,
        *,
        agent_name: str,
        messages: list[dict[str, str]],
        max_tokens: int,
        temperature: float,
    ) -> ModelCallResult:
        """协议签名：消息列表 → ModelCallResult。"""
```

## `L46` default_completion_client

```python
def default_completion_client(
    *,
    agent_name: str,
    messages: list[dict[str, str]],
    max_tokens: int,
    temperature: float,
) -> ModelCallResult:
    """默认模型客户端：内部调 llm.create_json_chat_completion。"""
```

## `L68` SpecialistResult

```python
@dataclass(frozen=True)
class SpecialistResult:
    """specialist 结果：输出 dict + usage。"""
    output: dict[str, Any] | list[dict[str, Any]]
    usage: ModelUsage
```

## `L73` DiagnosisAgent

```python
class DiagnosisAgent:
    """诊断 Agent。"""
    def __init__(self, completion_client: CompletionClient) -> None:
        """注入 completion client。"""
    def run(
        self,
        context: ProductContext,
        *,
        max_tokens: int,
        revision_feedback: list[dict[str, Any]] | None = None,
    ) -> SpecialistResult:
        """跑诊断：调模型校验 DiagnosisDraft；失败退规则版。"""
```

## `L106` _CreativePlansOutput

```python
class _CreativePlansOutput(BaseModel):
    """创意方案列表的校验壳。"""
    plans: list[dict[str, Any]] = Field(min_length=3, max_length=6)
```

## `L110` CreativeStrategyAgent

```python
class CreativeStrategyAgent:
    """创意策略 Agent。"""
    def __init__(self, completion_client: CompletionClient) -> None:
        """注入 completion client。"""
    def run(
        self,
        context: ProductContext,
        diagnosis: DiagnosisDraft,
        *,
        max_tokens: int,
        revision_feedback: list[dict[str, Any]] | None = None,
    ) -> SpecialistResult:
        """跑创意策略：调模型校验 CreativePlansOutput；失败退规则版。"""
```

## `L154` QualityReviewAgent

```python
class QualityReviewAgent:
    """质检 Agent。"""
    BANNED_CLAIMS = ("全网第一", "百分百", "100%有效", "绝对", "保证治愈", "永久")

    def run(
        self,
        diagnosis: DiagnosisDraft,
        creative_plans: list[CreativePlanDraft],
    ) -> QualityReport:
        """跑质检：检查草稿是否满足要求，返回 QualityReport。"""
```

## `L235` _diagnosis_messages

```python
def _diagnosis_messages(
    context: ProductContext,
    revision_feedback: list[dict[str, Any]],
) -> list[dict[str, str]]:
    """诊断 prompt 消息。"""
```

## `L262` _creative_messages

```python
def _creative_messages(
    context: ProductContext,
    diagnosis: DiagnosisDraft,
    revision_feedback: list[dict[str, Any]],
) -> list[dict[str, str]]:
    """创意策略 prompt 消息。"""
```

## `L291` _rule_based_diagnosis

```python
def _rule_based_diagnosis(context: ProductContext, *, fallback_reason: str) -> DiagnosisDraft:
    """规则版诊断草稿（模型不可用时兜底）。"""
```

## `L336` _rule_based_creative_plans

```python
def _rule_based_creative_plans(
    context: ProductContext,
    diagnosis: DiagnosisDraft,
    *,
    fallback_reason: str,
) -> list[CreativePlanDraft]:
    """规则版创意方案草稿。"""
```

## `L373` _decimal

```python
def _decimal(value: str | None) -> Decimal | None:
    """字符串 → Decimal（失败返回 None）。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.graph` | `CompletionClient`, `CreativeStrategyAgent`, `DiagnosisAgent`, `QualityReviewAgent` |
| `app.services.agent_runs` | `default_completion_client` |
