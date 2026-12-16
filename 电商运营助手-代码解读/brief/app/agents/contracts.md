# contracts.py

## import

```python
from typing import Any, Literal, TypedDict

from pydantic import BaseModel, ConfigDict, Field, model_validator
```

Agent 层的全部结构化契约（Pydantic 模型 + LangGraph 状态 TypedDict），模型与子 Agent 之间只交换这些对象。

---

## `L6` StrictModel

```python
class StrictModel(BaseModel):
    """统一父类：集中设 StrictModel 的 model_config。"""
    model_config = ConfigDict(extra="forbid")
```

## `L10` CompetitorContext

```python
class CompetitorContext(StrictModel):
    """竞品上下文，喂给诊断 / 创意 Agent。"""
    name: str
    platform: str | None = None
    price: str | None = None
    sales_hint: str | None = None
    title: str | None = None
    selling_points: list[str] = Field(default_factory=list)
    review_keywords: list[str] = Field(default_factory=list)
```

## `L20` ProductContext

```python
class ProductContext(StrictModel):
    """商品上下文：商品、诊断、创意、经营记录等摘要。"""
    product_id: int
    name: str
    platform: str
    category: str | None = None
    price: str | None = None
    cost: str | None = None
    target_audience: str | None = None
    selling_points: list[str] = Field(default_factory=list)
    product_url: str | None = None
    images: list[str] = Field(default_factory=list)
    competitors: list[CompetitorContext] = Field(default_factory=list)
```

## `L34` DiagnosisDraft

```python
class DiagnosisDraft(StrictModel):
    """诊断子 Agent 的输出草稿。"""
    source: Literal["llm", "rules"]
    positioning: str = Field(min_length=1)
    price_band: str = Field(min_length=1)
    audience_insights: list[str] = Field(default_factory=list)
    pain_points: list[str] = Field(default_factory=list)
    selling_point_analysis: list[str] = Field(default_factory=list)
    risks: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
    provenance: dict[str, Any] = Field(default_factory=dict)
```

## `L46` CreativePlanDraft

```python
class CreativePlanDraft(StrictModel):
    """创意方案草稿（一条）。"""
    title: str = Field(min_length=1)
    angle: str = Field(min_length=1)
    layout: str = Field(min_length=1)
    headline: str = Field(min_length=1)
    sub_headline: str = Field(min_length=1)
    visual_focus: str = Field(min_length=1)
    proof_points: list[str] = Field(default_factory=list)
    suitable_audience: str = Field(min_length=1)
    image_prompt: str = Field(min_length=1)
    source: Literal["llm", "rules"]
    provenance: dict[str, Any] = Field(default_factory=dict)
```

## `L60` AgentDraftOutput

```python
class AgentDraftOutput(StrictModel):
    """整份 Agent 草稿输出：汇总诊断与创意。"""
    diagnosis: DiagnosisDraft
    creative_plans: list[CreativePlanDraft] = Field(min_length=3, max_length=6)
```

## `L65` QualityIssue

```python
class QualityIssue(StrictModel):
    """质检发现的一条问题。"""
    code: str
    severity: Literal["warning", "error"]
    message: str
    field: str | None = None
```

## `L72` QualityReport

```python
class QualityReport(StrictModel):
    """质检报告：passed + issues。"""
    passed: bool
    score: int = Field(ge=0, le=100)
    issues: list[QualityIssue] = Field(default_factory=list)
    revision_recommended: bool = False
    checked_rules: list[str] = Field(default_factory=list)
```

## `L80` ModelUsage

```python
class ModelUsage(StrictModel):
    """模型 token 用量。"""
    input_tokens: int = Field(default=0, ge=0)
    output_tokens: int = Field(default=0, ge=0)
    total_tokens: int = Field(default=0, ge=0)
    calls: int = Field(default=0, ge=0)
```

## `L87` ReviewResumePayload

```python
class ReviewResumePayload(StrictModel):
    """人工审核恢复载荷：decision + edited_output。"""
    decision: Literal["approve", "edit_and_approve", "reject"]
    edited_output: AgentDraftOutput | None = None
    note: str | None = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def validate_edited_output(self) -> "ReviewResumePayload":
        """edit_and_approve 必须带 edited_output；其它 decision 不许带，违反抛 ValueError。"""
```

## `L103` HarnessEvent

```python
class HarnessEvent(StrictModel):
    """Harness 节点事件。"""
    event_type: str
    agent_name: str | None = None
    operation_name: str | None = None
    status: str | None = None
    message: str | None = None
    input_snapshot: dict[str, Any] = Field(default_factory=dict)
    output_snapshot: dict[str, Any] = Field(default_factory=dict)
    metrics: dict[str, Any] = Field(default_factory=dict)
    trace_id: str | None = None
    span_id: str | None = None
```

## `L116` AgentWorkflowState

```python
class AgentWorkflowState(TypedDict, total=False):
    """LangGraph 图状态 TypedDict（total=False 允许只带部分字段）。"""
    run_id: int
    product_id: int
    context: dict[str, Any]
    diagnosis: dict[str, Any]
    creative_plans: list[dict[str, Any]]
    quality_report: dict[str, Any]
    revision_feedback: list[dict[str, Any]]
    revision_count: int
    max_revisions: int
    budget: dict[str, Any]
    usage: dict[str, Any]
    review: dict[str, Any]
    approved_output: dict[str, Any]
    final_output: dict[str, Any]
    final_status: str
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.graph` | `AgentDraftOutput`, `AgentWorkflowState`, `CreativePlanDraft`, `DiagnosisDraft`, `HarnessEvent`, `ProductContext`, `QualityReport`, `ReviewResumePayload` |
| `app.agents.harness` | `ModelUsage` |
| `app.agents.specialists` | `CreativePlanDraft`, `DiagnosisDraft`, `ModelUsage`, `ProductContext`, `QualityIssue`, `QualityReport` |
| `app.api.routes.agent_runs` | `ReviewResumePayload` |
| `app.schemas` | `AgentDraftOutput`, `ReviewResumePayload` |
| `app.services.agent_runs` | `AgentDraftOutput`, `HarnessEvent`, `ProductContext`, `ReviewResumePayload` |
