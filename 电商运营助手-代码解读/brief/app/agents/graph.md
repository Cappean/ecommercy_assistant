# graph.py

## import

```python
from collections.abc import Callable
from dataclasses import dataclass
from time import perf_counter
from typing import Any

from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt
from opentelemetry import trace

from app.agents.contracts import (
    AgentDraftOutput,
    AgentWorkflowState,
    CreativePlanDraft,
    DiagnosisDraft,
    HarnessEvent,
    ProductContext,
    QualityReport,
    ReviewResumePayload,
)
from app.agents.definitions import (
    CREATIVE_STRATEGY_AGENT,
    DIAGNOSIS_AGENT,
    FINALIZE_NODE,
    HUMAN_REVIEW_GATE,
    PRODUCT_CONTEXT_AGENT,
    QUALITY_REVIEW_AGENT,
    require_tool_permission,
)
from app.agents.harness import merge_model_usage, redact_snapshot, remaining_model_tokens
from app.agents.specialists import (
    CompletionClient,
    CreativeStrategyAgent,
    DiagnosisAgent,
    QualityReviewAgent,
)
```

## 模块级定义

```python
ProductContextLoader = Callable[[int], ProductContext]
EventRecorder = Callable[[int, HarnessEvent], None]
WorkflowFinalizer = Callable[[int, ReviewResumePayload, AgentDraftOutput | None], dict[str, Any]]
```

---

## `L44` AgentWorkflowDependencies

```python
@dataclass(frozen=True)
class AgentWorkflowDependencies:
    """图执行依赖：模型客户端等检查点之外的依赖。"""
    load_product_context: ProductContextLoader
    completion_client: CompletionClient
    record_event: EventRecorder
    finalize_run: WorkflowFinalizer
```

## `L51` build_product_operation_graph

```python
def build_product_operation_graph(*, checkpointer: Any, deps: AgentWorkflowDependencies):
    """构建商品运营 LangGraph 图：context → diagnosis → creative_strategy → quality_review，条件边决定 revise 循环 / human_review 中断 / finalize。"""
```

## `L276` _quality_route

```python
def _quality_route(state: AgentWorkflowState) -> str:
    """条件边：质检通过 → review，否则 → revise。"""
```

## `L286` _draft_from_state

```python
def _draft_from_state(state: AgentWorkflowState) -> AgentDraftOutput:
    """从 state 还原 AgentDraftOutput 草稿。"""
```

## `L296` _run_observed

```python
def _run_observed(
    state: AgentWorkflowState,
    deps: AgentWorkflowDependencies,
    *,
    agent_name: str,
    operation_name: str,
    input_snapshot: dict[str, Any],
    execute: Callable[[], dict[str, Any]],
) -> dict[str, Any]:
    """执行节点并记录观测事件。"""
```

## `L356` _span_ids

```python
def _span_ids(span: Any) -> tuple[str | None, str | None]:
    """从 span context 取 trace_id / span_id。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents` | `AgentWorkflowDependencies`, `build_product_operation_graph` |
| `app.services.agent_runs` | `AgentWorkflowDependencies`, `build_product_operation_graph` |
