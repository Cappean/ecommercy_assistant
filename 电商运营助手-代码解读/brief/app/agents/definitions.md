# definitions.py

## import

```python
from typing import Final
```

## 模块级定义

```python
WORKFLOW_KEY: Final = "product_operation"
WORKFLOW_VERSION: Final = "1.0.0"

PRODUCT_CONTEXT_AGENT: Final = "product_context_agent"
DIAGNOSIS_AGENT: Final = "diagnosis_agent"
CREATIVE_STRATEGY_AGENT: Final = "creative_strategy_agent"
QUALITY_REVIEW_AGENT: Final = "quality_review_agent"
HUMAN_REVIEW_GATE: Final = "human_review_gate"
FINALIZE_NODE: Final = "finalize_output"

AGENT_TOOL_ALLOWLIST: Final[dict[str, frozenset[str]]] = {
    PRODUCT_CONTEXT_AGENT: frozenset({"product_context.read"}),
    DIAGNOSIS_AGENT: frozenset({"model.complete"}),
    CREATIVE_STRATEGY_AGENT: frozenset({"model.complete"}),
    QUALITY_REVIEW_AGENT: frozenset(),
    HUMAN_REVIEW_GATE: frozenset(),
    FINALIZE_NODE: frozenset({"agent_output.persist"}),
}

VERSION_MANIFEST: Final = {
    "workflow": {"key": WORKFLOW_KEY, "version": WORKFLOW_VERSION},
    "agents": {
        PRODUCT_CONTEXT_AGENT: "1.0.0",
        DIAGNOSIS_AGENT: "1.0.0",
        CREATIVE_STRATEGY_AGENT: "1.0.0",
        QUALITY_REVIEW_AGENT: "1.0.0",
    },
    "prompts": {"diagnosis": "1.0.0", "creative_strategy": "1.0.0"},
    "policies": {"tool_allowlist": "1.0.0", "quality_rules": "1.0.0"},
}
```

纯常量：WORKFLOW_KEY / VERSION、各节点名、AGENT_TOOL_ALLOWLIST（每个 Agent 可用工具白名单）、VERSION_MANIFEST（各组件版本）。

---

## `L36` AgentPolicyError

```python
class AgentPolicyError(RuntimeError):
    """调用不在白名单里的工具时抛。"""
    pass
```

## `L40` require_tool_permission

```python
def require_tool_permission(agent_name: str, tool_name: str) -> None:
    """查 AGENT_TOOL_ALLOWLIST；不在白名单就抛 AgentPolicyError。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.graph` | `CREATIVE_STRATEGY_AGENT`, `DIAGNOSIS_AGENT`, `FINALIZE_NODE`, `HUMAN_REVIEW_GATE`, `PRODUCT_CONTEXT_AGENT`, `QUALITY_REVIEW_AGENT`, `require_tool_permission` |
| `app.services.agent_runs` | `HUMAN_REVIEW_GATE`, `VERSION_MANIFEST`, `WORKFLOW_KEY`, `WORKFLOW_VERSION` |
