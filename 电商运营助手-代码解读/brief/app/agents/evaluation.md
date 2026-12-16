# evaluation.py

## import

```python
import json
from pathlib import Path
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field
```

## 模块级定义

```python
EVALS_DIR = Path(__file__).resolve().parents[2] / "evals"
```

---

## `L11` FixedEvalCase

```python
class FixedEvalCase(BaseModel):
    """固定评测用例。"""
    model_config = ConfigDict(extra="forbid")

    case_id: str
    category: Literal["workflow", "quality", "human_review", "policy"]
    description: str
    fake_model_profile: str
    resume_decision: Literal["approve", "edit_and_approve", "reject"] | None = None
    expected: dict[str, Any] = Field(default_factory=dict)
```

## `L22` load_fixed_eval_cases

```python
def load_fixed_eval_cases() -> list[FixedEvalCase]:
    """加载并校验内置固定评测用例。"""
```

## `L29` PlatformEvalCase

```python
class PlatformEvalCase(BaseModel):
    """平台评测用例：覆盖路由 / 租户上下文 / 策略 / 质量 / 恢复 / 审批六类生产边界。"""
    model_config = ConfigDict(extra="forbid")

    case_id: str
    workflow_key: str
    category: Literal["routing", "context", "policy", "quality", "resilience", "approval"]
    description: str
    expected: dict[str, Any] = Field(default_factory=dict)


PLATFORM_WORKFLOW_EXPECTATIONS = {
    "product_diagnosis_optimization": {"context": "product_id", "risk": "R2"},
    "creative_content_production": {"context": "product_id", "risk": "R1"},
    "competitor_continuous_monitoring": {"context": "product_id|store_id", "risk": "R1"},
    "growth_ad_experiment_loop": {"context": "product_id", "risk": "R2"},
    "periodic_performance_review": {"context": "product_id|store_id", "risk": "R1"},
    "inventory_operations": {"context": "product_id|store_id", "risk": "R1"},
    "store_portfolio_inspection": {"context": "store_id", "risk": "R1"},
}
```

## `L50` load_platform_eval_cases

```python
def load_platform_eval_cases() -> list[PlatformEvalCase]:
    """加载并返回平台评测用例列表。"""
```
