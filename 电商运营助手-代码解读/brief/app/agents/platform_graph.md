# platform_graph.py

## import

```python
from dataclasses import dataclass
from typing import Any, Callable, TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.types import interrupt

from app.agents.registry import QUALITY_COMPLIANCE_AGENT, WorkflowDefinition
```

---

## `L10` PlatformWorkflowState

```python
class PlatformWorkflowState(TypedDict, total=False):
    """平台工作流状态。"""
    run_id: int
    task_id: int
    workspace_id: int
    context_scope: dict[str, Any]
    context: dict[str, Any]
    agent_outputs: dict[str, Any]
    quality_report: dict[str, Any]
    approval: dict[str, Any]
    final_output: dict[str, Any]
    final_status: str
```

## `L24` PlatformWorkflowDependencies

```python
@dataclass(frozen=True)
class PlatformWorkflowDependencies:
    """平台工作流依赖。"""
    load_context: Callable[[int], dict[str, Any]]
    run_specialist: Callable[[str, dict[str, Any], dict[str, Any]], dict[str, Any]]
    evaluate_quality: Callable[[dict[str, Any], dict[str, Any]], dict[str, Any]]
    finalize: Callable[[int, dict[str, Any]], dict[str, Any]]
    record_event: Callable[[int, str, str | None, dict[str, Any]], None]
```

## `L32` build_platform_workflow_graph

```python
def build_platform_workflow_graph(
    *,
    workflow: WorkflowDefinition,
    checkpointer: Any,
    deps: PlatformWorkflowDependencies,
):
    """构建平台工作流图：多 specialist + 质量门 + 审批中断。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.services.agent_workflows` | `PlatformWorkflowDependencies`, `build_platform_workflow_graph` |
