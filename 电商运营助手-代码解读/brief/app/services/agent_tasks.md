# agent_tasks.py

## import

```python
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import uuid4

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.agents.harness import redact_snapshot
from app.agents.registry import WorkflowDefinition, get_workflow, is_workflow_enabled, route_intent
from app.core.config import get_settings
from app.models import (
    AgentApproval,
    AgentApprovalStatus,
    AgentConversation,
    AgentMemory,
    AgentMemoryStatus,
    AgentRiskLevel,
    AgentRun,
    AgentRunEvent,
    AgentRunStatus,
    AgentTask,
    AgentTaskStatus,
    OutboxEvent,
    Product,
    Store,
    User,
    UserRole,
    Workspace,
)
from app.schemas import AgentMemoryCreate, AgentTaskCreate
```

## 模块级定义

```python
ACTIVE_RUN_STATUSES = {
    AgentRunStatus.QUEUED,
    AgentRunStatus.RUNNING,
    AgentRunStatus.AWAITING_REVIEW,
    AgentRunStatus.RESUME_QUEUED,
}
```

---

## `L41` AgentTaskConflictError

```python
class AgentTaskConflictError(RuntimeError):
    """并发冲突（比如超出工作区任务上限）时抛。"""
    pass
```

## `L45` AgentTaskStateError

```python
class AgentTaskStateError(RuntimeError):
    """状态流转不合法时抛。"""
    pass
```

## `L49` AgentApprovalExpiredError

```python
class AgentApprovalExpiredError(AgentTaskStateError):
    """审批已过期时抛（AgentTaskStateError 子类）。"""
    pass
```

## `L53` create_agent_task

```python
def create_agent_task(
    db: Session,
    *,
    workspace_id: int,
    requested_by: User,
    payload: AgentTaskCreate,
) -> tuple[AgentTask, AgentRun, OutboxEvent]:
    """建 AgentTask + 首次 AgentRun：校验版本/上下文范围/会话归属/并发上限（锁 Workspace 行串行化），写 OutboxEvent 入队。"""
```

## `L126` cancel_agent_task

```python
def cancel_agent_task(db: Session, *, task: AgentTask) -> None:
    """取消 Task 及关联的未结束 Run（置 CANCELLED 并写事件）。"""
```

## `L162` decide_agent_approval

```python
def decide_agent_approval(
    db: Session,
    *,
    approval: AgentApproval,
    reviewer: User,
    reviewer_role: UserRole,
    decision: str,
    note: str | None,
    decision_payload: dict[str, Any],
) -> OutboxEvent | None:
    """审批决策：approve / reject；校验决策人权限与审批是否过期，更新状态并写运行事件。"""
```

## `L246` create_agent_memory

```python
def create_agent_memory(
    db: Session,
    *,
    workspace_id: int,
    created_by: User,
    payload: AgentMemoryCreate,
) -> AgentMemory:
    """建长期记忆：校验 scope 与来源，落 AgentMemory。"""
```

## `L290` revoke_agent_memory

```python
def revoke_agent_memory(memory: AgentMemory) -> None:
    """撤销记忆（status=revoked + revoked_at）。"""
```

## `L298` _resolve_workflow

```python
def _resolve_workflow(
    db: Session,
    *,
    workspace_id: int,
    payload: AgentTaskCreate,
) -> WorkflowDefinition:
    """按 workflow_key / version 在注册表里找 workflow 定义，找不到抛冲突。"""
```

## `L319` _validate_context_scope

```python
def _validate_context_scope(
    db: Session,
    *,
    workspace_id: int,
    workflow: WorkflowDefinition,
    context: dict[str, Any],
) -> None:
    """校验 context_scope 符合该 workflow 的 required_context_any 要求。"""
```

## `L347` _validate_conversation

```python
def _validate_conversation(db: Session, *, workspace_id: int, conversation_id: int | None) -> None:
    """会话必须属于当前 workspace（传了 conversation_id 时）。"""
```

## `L357` _validate_memory_scope

```python
def _validate_memory_scope(
    db: Session,
    *,
    workspace_id: int,
    scope_type: str,
    scope_id: str | None,
    user_id: int | None = None,
) -> None:
    """记忆 scope 合法性校验。"""
```

## `L386` _validate_memory_source

```python
def _validate_memory_source(
    db: Session,
    *,
    workspace_id: int,
    source_type: str,
    source_reference: dict[str, Any],
) -> None:
    """记忆来源类型校验。"""
```

## `L409` _enforce_workspace_concurrency

```python
def _enforce_workspace_concurrency(db: Session, *, workspace_id: int) -> None:
    """锁 Workspace 行并查未结束任务数，超上限抛 AgentTaskConflictError。"""
```

## `L426` _enqueue_run_event

```python
def _enqueue_run_event(
    db: Session,
    *,
    run: AgentRun,
    resume_payload: dict[str, Any] | None,
    suffix: str,
) -> OutboxEvent:
    """追加一条 AgentTask 相关事件。"""
```

## `L451` _optional_int

```python
def _optional_int(value: Any) -> int | None:
    """可选 int 转换（None/空串→None）。"""
```

## `L462` _is_due

```python
def _is_due(value: datetime, now: datetime) -> bool:
    """时区无关的到期判断。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.agent_platform` | `AgentApprovalExpiredError`, `AgentTaskConflictError`, `AgentTaskStateError`, `cancel_agent_task`, `create_agent_memory`, `create_agent_task`, `decide_agent_approval`, `revoke_agent_memory` |
