# policy.py

## import

```python
from dataclasses import dataclass

from app.agents.registry import AGENT_REGISTRY, TOOL_REGISTRY
from app.models import AgentRiskLevel, UserRole
```

---

## `L7` AgentPolicyError

```python
class AgentPolicyError(RuntimeError):
    """策略校验不通过时抛。"""
    pass
```

## `L12` PolicyDecision

```python
@dataclass(frozen=True)
class PolicyDecision:
    """授权决策结果：allowed / requires_approval / risk_level / reason。"""
    allowed: bool
    requires_approval: bool
    risk_level: AgentRiskLevel
    reason: str
```

## `L19` authorize_tool

```python
def authorize_tool(
    *,
    agent_key: str,
    tool_key: str,
    workspace_role: UserRole,
) -> PolicyDecision:
    """按 Agent 白名单 + Workspace 角色 + 工具风险级返回决策；白名单外直接抛。VIEWER 只能 R0，owner_only 工具仅 owner，R2/R3 需审批。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.tool_gateway` | `AgentPolicyError`, `authorize_tool` |
