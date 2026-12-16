# agent_workflows.py

## import

```python
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from typing import Any

from langgraph.types import Command
from sqlalchemy import and_, or_, select

from app.agents.harness import redact_snapshot
from app.agents.persistence import open_postgres_checkpointer
from app.agents.platform_graph import PlatformWorkflowDependencies, build_platform_workflow_graph
from app.agents.registry import (
    CONTENT_PRODUCTION_AGENT,
    CREATIVE_STRATEGY_AGENT,
    GROWTH_EXPERIMENT_AGENT,
    INVENTORY_OPERATIONS_AGENT,
    MARKET_INTELLIGENCE_AGENT,
    PERFORMANCE_REVIEW_AGENT,
    PRODUCT_STRATEGY_AGENT,
    get_workflow,
)
from app.agents.tool_gateway import ToolExecutionContext, ToolGateway
from app.db.session import SessionLocal
from app.models import (
    AdExperiment,
    AdRecommendation,
    AgentApproval,
    AgentApprovalStatus,
    AgentMemory,
    AgentMemoryStatus,
    AgentRiskLevel,
    AgentRun,
    AgentRunEvent,
    AgentRunOperation,
    AgentRunStatus,
    AgentTask,
    AgentTaskStatus,
    Competitor,
    CreativePlan,
    CreativePlanType,
    InventoryItem,
    MembershipStatus,
    PerformanceRecord,
    Product,
    ProductSku,
    ReviewReport,
    Store,
    User,
    UserRole,
    UserStatus,
    Workspace,
    WorkspaceMembership,
    WorkspaceStatus,
)
from app.services.agent_leases import (
    AgentLeaseLostError,
    agent_lease_heartbeat,
    create_lease_owner,
    renew_active_lease,
    require_active_lease,
)
```

---

## `L63` RegisteredWorkflowStateError

```python
class RegisteredWorkflowStateError(RuntimeError):
    """注册版工作流执行状态异常。"""
    pass
```

## `L67` run_registered_agent_workflow

```python
def run_registered_agent_workflow(
    run_id: int,
    resume_payload: dict[str, Any] | None = None,
    *,
    lease_owner: str | None = None,
) -> None:
    """注册工作流执行入口：claim run → 加载任务上下文 → 调 specialist / 图 → 质检 → 落产物 → 终态。"""
```

## `L142` mark_registered_workflow_error

```python
def mark_registered_workflow_error(
    run_id: int,
    error: Exception,
    *,
    will_retry: bool,
    lease_owner: str | None = None,
) -> bool:
    """工作流出错时标失败并写事件。"""
```

## `L208` _claim_run

```python
def _claim_run(
    run_id: int,
    *,
    is_resume: bool,
    lease_owner: str,
) -> dict[str, Any] | None:
    """抢占 run（租约）。"""
```

## `L269` _load_task_context

```python
def _load_task_context(task_id: int) -> dict[str, Any]:
    """从 AgentTask 加载任务上下文（脱敏快照）。"""
```

## `L320` _task_requester_has_active_access

```python
def _task_requester_has_active_access(db, task: AgentTask) -> bool:
    """请求人是否仍与任务同 workspace 且成员关系 active。"""
```

## `L338` _product_context

```python
def _product_context(db, product: Product) -> dict[str, Any]:
    """加载商品上下文（workspace 过滤）。"""
```

## `L413` _store_context

```python
def _store_context(db, store: Store) -> dict[str, Any]:
    """加载店铺上下文，显式带 workspace 条件。"""
```

## `L428` _memory_context

```python
def _memory_context(db, task: AgentTask) -> list[dict[str, Any]]:
    """加载任务可用的长期记忆（AgentMemory）。"""
```

## `L478` _run_specialist

```python
def _run_specialist(
    agent_key: str,
    context: dict[str, Any],
    previous_outputs: dict[str, Any],
    *,
    lease_owner: str | None = None,
) -> dict[str, Any]:
    """调一个 specialist（子 Agent）执行并收集输出。"""
```

## `L623` _evaluate_quality

```python
def _evaluate_quality(context: dict[str, Any], outputs: dict[str, Any]) -> dict[str, Any]:
    """对输出做质量检查（QualityReport）。"""
```

## `L646` _finalize_generic_run

```python
def _finalize_generic_run(
    run_id: int,
    outputs: dict[str, Any],
    *,
    lease_owner: str | None = None,
) -> dict[str, Any]:
    """通用收尾：把最终产物写回 run/task 并置终态。"""
```

## `L706` _persist_generic_artifacts

```python
def _persist_generic_artifacts(
    db,
    *,
    run: AgentRun,
    task: AgentTask,
    outputs: dict[str, Any],
) -> dict[str, list[int]]:
    """把产物持久化成诊断 / 创意方案 / 素材 / 记忆等。"""
```

## `L757` _sync_generic_state

```python
def _sync_generic_state(
    run_id: int,
    values: dict[str, Any],
    *,
    interrupted: bool,
    lease_owner: str | None = None,
) -> None:
    """同步中间状态到 AgentRun。"""
```

## `L856` _record_event

```python
def _record_event(
    run_id: int,
    event_type: str,
    agent_key: str | None,
    payload: dict[str, Any],
    *,
    lease_owner: str | None = None,
) -> None:
    """写一条运行事件。"""
```

## `L882` _price_band

```python
def _price_band(product: dict[str, Any]) -> str:
    """从商品 dict 算价格带文案。"""
```

## `L895` _product_risks

```python
def _product_risks(product: dict[str, Any]) -> list[str]:
    """从商品资料提风险点。"""
```

## `L908` _performance_insights

```python
def _performance_insights(records: list[dict[str, Any]]) -> list[str]:
    """从经营记录提洞察。"""
```

## `L919` _inventory_risks

```python
def _inventory_risks(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """从库存行提风险。"""
```

## `L939` _decimal_text

```python
def _decimal_text(value: Decimal | None) -> str | None:
    """Decimal → 文本（None 保持 None）。"""
```

## `L944` _decimal

```python
def _decimal(value: Any) -> Decimal | None:
    """值 → Decimal（失败 None）。"""
```

## `L952` _optional_int

```python
def _optional_int(value: Any) -> int | None:
    """可选 int 转换。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.worker.tasks` | `mark_registered_workflow_error`, `run_registered_agent_workflow` |
