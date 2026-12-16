# harness.py

## import

```python
import re
from collections.abc import Mapping, Sequence
from typing import Any

from app.agents.contracts import ModelUsage
```

## 模块级定义

```python
SENSITIVE_KEY_PATTERN = re.compile(
    r"(api[_-]?key|authorization|password|secret|cookie|credential|"
    r"(access|refresh|auth|bearer|api)[_-]?token)",
    re.IGNORECASE,
)
MAX_SNAPSHOT_STRING_LENGTH = 2000
MAX_SNAPSHOT_DEPTH = 8
MAX_SNAPSHOT_ITEMS = 200
```

---

## `L18` AgentBudgetExceededError

```python
class AgentBudgetExceededError(RuntimeError):
    """模型 token 预算耗尽时抛。"""
    pass
```

## `L22` redact_snapshot

```python
def redact_snapshot(value: Any, *, depth: int = 0) -> Any:
    """递归脱敏快照：深度、集合长度、字符串长度都有上限。"""
```

## `L55` normalize_model_usage

```python
def normalize_model_usage(raw_usage: Mapping[str, Any] | None) -> ModelUsage:
    """原始 usage dict → ModelUsage。"""
```

## `L74` merge_model_usage

```python
def merge_model_usage(current: Mapping[str, Any] | None, addition: ModelUsage) -> dict[str, int]:
    """把一次用量累加进 current 并返回 dict。"""
```

## `L85` remaining_model_tokens

```python
def remaining_model_tokens(
    budget: Mapping[str, Any] | None,
    usage: Mapping[str, Any] | None,
    requested_output_tokens: int,
) -> int:
    """剩余 token = 预算 − 已用。"""
```

## `L100` _non_negative_int

```python
def _non_negative_int(value: Any) -> int:
    """coerce 成非负整数（非法值返回 0）。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.graph` | `merge_model_usage`, `redact_snapshot`, `remaining_model_tokens` |
| `app.agents.specialists` | `normalize_model_usage` |
| `app.agents.tool_gateway` | `redact_snapshot` |
| `app.services.agent_runs` | `redact_snapshot` |
| `app.services.agent_tasks` | `redact_snapshot` |
| `app.services.agent_workflows` | `redact_snapshot` |
