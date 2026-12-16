# agent_runs.py

## import

```python
from collections.abc import Callable
from contextlib import AbstractContextManager
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import uuid4

from langgraph.types import Command
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.agents.contracts import (
    AgentDraftOutput,
    HarnessEvent,
    ProductContext,
    ReviewResumePayload,
)
from app.agents.definitions import (
    HUMAN_REVIEW_GATE,
    VERSION_MANIFEST,
    WORKFLOW_KEY,
    WORKFLOW_VERSION,
)
from app.agents.graph import AgentWorkflowDependencies, build_product_operation_graph
from app.agents.harness import redact_snapshot
from app.agents.persistence import open_postgres_checkpointer
from app.agents.registry import get_workflow, is_workflow_enabled
from app.agents.specialists import default_completion_client
from app.core.config import get_settings
from app.db.session import SessionLocal
from app.models import (
    AgentReviewDecision,
    AgentApproval,
    AgentApprovalStatus,
    AgentRiskLevel,
    AgentRun,
    AgentRunEvent,
    AgentRunOperation,
    AgentRunReview,
    AgentRunStatus,
    AgentTask,
    AgentTaskStatus,
    CreativePlan,
    CreativePlanType,
    MembershipStatus,
    Product,
    ProductDiagnosis,
    OutboxEvent,
    User,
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

## 模块级定义

```python
ACTIVE_AGENT_RUN_STATUSES = {
    AgentRunStatus.QUEUED,
    AgentRunStatus.RUNNING,
    AgentRunStatus.AWAITING_REVIEW,
    AgentRunStatus.RESUME_QUEUED,
}
CheckpointerFactory = Callable[[], AbstractContextManager[Any]]
```

---

## `L72` AgentRunConflictError

```python
class AgentRunConflictError(RuntimeError):
    """建 Run 时冲突（如并发/状态不允许）抛。"""
    pass
```

## `L76` AgentRunStateError

```python
class AgentRunStateError(RuntimeError):
    """Run 状态流转不合法时抛。"""
    pass
```

## `L80` create_agent_run_record

```python
def create_agent_run_record(db: Session, *, product: Product, requested_by: User) -> AgentRun:
    """建一条 AgentRun 记录（queued、thread_id 唯一）。"""
```

## `L169` dispatch_agent_run

```python
def dispatch_agent_run(run_id: int, resume_payload: dict[str, Any] | None = None) -> None:
    """把 run 投递执行：写 OutboxEvent（workflow.run.requested）再尝试异步派发；瞬时 Redis 故障不直接标失败。"""
```

## `L206` submit_agent_review

```python
def submit_agent_review(
    db: Session,
    *,
    run: AgentRun,
    reviewer: User,
    payload: ReviewResumePayload,
) -> AgentRunReview:
    """提交人工审核：approve / edit_and_approve / reject；更新 run 状态并持久化审核记录。"""
```

## `L285` _is_due

```python
def _is_due(value: datetime, now: datetime) -> bool:
    """时区无关的到期判断。"""
```

## `L292` run_agent_workflow

```python
def run_agent_workflow(
    run_id: int,
    resume_payload: dict[str, Any] | None = None,
    *,
    checkpointer_factory: CheckpointerFactory = open_postgres_checkpointer,
    workflow_dependencies: AgentWorkflowDependencies | None = None,
    lease_owner: str | None = None,
) -> None:
    """执行 run：claim → 加载商品上下文 → 跑 LangGraph 图 → 记录 harness 事件 → 落结果/终态。"""
```

## `L355` mark_agent_run_task_error

```python
def mark_agent_run_task_error(
    run_id: int,
    error: Exception,
    *,
    will_retry: bool,
    is_resume: bool,
    lease_owner: str | None = None,
) -> bool:
    """把 run 标失败并写错误信息。"""
```

## `L416` mark_agent_run_dispatch_failed

```python
def mark_agent_run_dispatch_failed(run_id: int, error: Exception) -> None:
    """投递失败时的兜底：标记 dispatch 失败。"""
```

## `L437` _claim_agent_run

```python
def _claim_agent_run(
    run_id: int,
    *,
    is_resume: bool,
    lease_owner: str,
) -> dict[str, Any] | None:
    """抢占执行权（claim）：检查状态、写 lease_owner / lease_expires_at。"""
```

## `L500` _load_product_context

```python
def _load_product_context(product_id: int) -> ProductContext:
    """加载 ProductContext 给 Agent 图用。"""
```

## `L537` _record_harness_event

```python
def _record_harness_event(
    run_id: int,
    event: HarnessEvent,
    *,
    lease_owner: str | None = None,
) -> None:
    """写运行事件（脱敏后）。"""
```

## `L568` _sync_agent_run_state

```python
def _sync_agent_run_state(
    run_id: int,
    values: dict[str, Any],
    *,
    interrupted: bool,
    lease_owner: str | None = None,
) -> None:
    """把图执行中的中间状态同步回 AgentRun 行。"""
```

## `L675` _finalize_agent_run

```python
def _finalize_agent_run(
    run_id: int,
    review: ReviewResumePayload,
    approved_output: AgentDraftOutput | None,
    *,
    lease_owner: str | None = None,
) -> dict[str, Any]:
    """收尾：写 final_output / quality_report / 状态 / 结束时间。"""
```

## `L788` _task_requester_has_active_access

```python
def _task_requester_has_active_access(db: Session, task: AgentTask) -> bool:
    """请求人是否仍有该 workspace 的有效成员关系（停用后不能继续）。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.agent_runs` | `AgentRunConflictError`, `AgentRunStateError`, `create_agent_run_record`, `dispatch_agent_run`, `mark_agent_run_dispatch_failed`, `submit_agent_review` |
| `app.services.agent_workflows` | `run_agent_workflow` |
| `app.worker.tasks` | `mark_agent_run_task_error`, `run_agent_workflow` |
