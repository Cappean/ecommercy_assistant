# agent_platform.py

## import

```python
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.agents.registry import (
    AGENT_REGISTRY,
    COORDINATOR_AGENT,
    WORKFLOW_REGISTRY,
    is_workflow_enabled,
)
from app.api.routes.auth import (
    get_current_user,
    get_current_workspace,
    require_workspace_edit_permission,
)
from app.db.session import get_db
from app.models import (
    AgentApproval,
    AgentApprovalStatus,
    AgentConversation,
    AgentConversationMessage,
    AgentMemory,
    AgentMemoryStatus,
    AgentRun,
    AgentTask,
    AgentTaskStatus,
    User,
)
from app.schemas import (
    AgentApprovalDecisionCreate,
    AgentApprovalRead,
    AgentCatalogRead,
    AgentConversationCreate,
    AgentConversationMessageCreate,
    AgentConversationMessageRead,
    AgentConversationRead,
    AgentDefinitionRead,
    AgentMemoryCreate,
    AgentMemoryRead,
    AgentRunRead,
    AgentTaskCreate,
    AgentTaskRead,
    WorkflowDefinitionRead,
    WorkspaceAccessRead,
)
from app.services.agent_tasks import (
    AgentApprovalExpiredError,
    AgentTaskConflictError,
    AgentTaskStateError,
    cancel_agent_task,
    create_agent_memory,
    create_agent_task,
    decide_agent_approval,
    revoke_agent_memory,
)
from app.services.outbox import kick_outbox_dispatcher
from app.services.workspaces import WorkspaceAccess, list_user_workspaces
```

## 模块级定义

```python
router = APIRouter(tags=["agent-platform"])
SessionDep = Annotated[Session, Depends(get_db)]
WorkspaceDep = Annotated[WorkspaceAccess, Depends(get_current_workspace)]
WorkspaceEditDep = Annotated[WorkspaceAccess, Depends(require_workspace_edit_permission)]
```

---

## `L69` list_workspaces

```python
@router.get("/workspaces", response_model=list[WorkspaceAccessRead])
def list_workspaces(
    db: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
) -> list[dict]:
    """GET /workspaces：列当前用户有权限的工作区。"""
```

## `L81` get_agent_catalog

```python
@router.get("/workspaces/{workspace_id}/agent/catalog", response_model=AgentCatalogRead)
def get_agent_catalog(workspace_id: int, access: WorkspaceDep) -> AgentCatalogRead:
    """GET /workspaces/{id}/agent/catalog：返回 coordinator / agents / workflows 目录。"""
```

## `L114` create_conversation

```python
@router.post(
    "/workspaces/{workspace_id}/agent/conversations",
    response_model=AgentConversationRead,
    status_code=status.HTTP_201_CREATED,
)
def create_conversation(
    workspace_id: int,
    payload: AgentConversationCreate,
    db: SessionDep,
    access: WorkspaceEditDep,
) -> AgentConversation:
    """POST：建会话（AgentConversation）。"""
```

## `L139` list_conversations

```python
@router.get(
    "/workspaces/{workspace_id}/agent/conversations",
    response_model=list[AgentConversationRead],
)
def list_conversations(
    workspace_id: int,
    db: SessionDep,
    access: WorkspaceDep,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[AgentConversation]:
    """GET：列会话。"""
```

## `L163` create_conversation_message

```python
@router.post(
    "/workspaces/{workspace_id}/agent/conversations/{conversation_id}/messages",
    response_model=AgentConversationMessageRead,
    status_code=status.HTTP_201_CREATED,
)
def create_conversation_message(
    workspace_id: int,
    conversation_id: int,
    payload: AgentConversationMessageCreate,
    db: SessionDep,
    access: WorkspaceEditDep,
) -> AgentConversationMessage:
    """POST：往会话里加一条消息。"""
```

## `L195` create_task

```python
@router.post(
    "/workspaces/{workspace_id}/agent/tasks",
    response_model=AgentTaskRead,
    status_code=status.HTTP_202_ACCEPTED,
)
def create_task(
    workspace_id: int,
    payload: AgentTaskCreate,
    db: SessionDep,
    access: WorkspaceEditDep,
) -> AgentTask:
    """POST：建 Agent 任务（create_agent_task）。"""
```

## `L228` list_tasks

```python
@router.get("/workspaces/{workspace_id}/agent/tasks", response_model=list[AgentTaskRead])
def list_tasks(
    workspace_id: int,
    db: SessionDep,
    access: WorkspaceDep,
    task_status: AgentTaskStatus | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[AgentTask]:
    """GET：列任务。"""
```

## `L245` get_task

```python
@router.get("/workspaces/{workspace_id}/agent/tasks/{task_id}", response_model=AgentTaskRead)
def get_task(workspace_id: int, task_id: int, db: SessionDep, access: WorkspaceDep) -> AgentTask:
    """GET：任务详情。"""
```

## `L255` list_task_runs

```python
@router.get(
    "/workspaces/{workspace_id}/agent/tasks/{task_id}/runs",
    response_model=list[AgentRunRead],
)
def list_task_runs(
    workspace_id: int,
    task_id: int,
    db: SessionDep,
    access: WorkspaceDep,
) -> list[AgentRun]:
    """GET：某任务下的 runs。"""
```

## `L278` cancel_task

```python
@router.post(
    "/workspaces/{workspace_id}/agent/tasks/{task_id}/cancel",
    response_model=AgentTaskRead,
)
def cancel_task(
    workspace_id: int,
    task_id: int,
    db: SessionDep,
    access: WorkspaceEditDep,
) -> AgentTask:
    """POST：取消任务（cancel_agent_task）。"""
```

## `L299` list_approvals

```python
@router.get("/workspaces/{workspace_id}/agent/approvals", response_model=list[AgentApprovalRead])
def list_approvals(
    workspace_id: int,
    db: SessionDep,
    access: WorkspaceDep,
    approval_status: AgentApprovalStatus | None = AgentApprovalStatus.PENDING,
) -> list[AgentApproval]:
    """GET：列审批。"""
```

## `L318` decide_approval

```python
@router.post(
    "/workspaces/{workspace_id}/agent/approvals/{approval_id}/decision",
    response_model=AgentApprovalRead,
)
def decide_approval(
    workspace_id: int,
    approval_id: int,
    payload: AgentApprovalDecisionCreate,
    db: SessionDep,
    access: WorkspaceEditDep,
) -> AgentApproval:
    """POST：对审批做决定（decide_agent_approval）。"""
```

## `L364` list_memories

```python
@router.get("/workspaces/{workspace_id}/agent/memories", response_model=list[AgentMemoryRead])
def list_memories(
    workspace_id: int,
    db: SessionDep,
    access: WorkspaceDep,
    include_inactive: bool = False,
) -> list[AgentMemory]:
    """GET：列长期记忆。"""
```

## `L391` create_memory

```python
@router.post(
    "/workspaces/{workspace_id}/agent/memories",
    response_model=AgentMemoryRead,
    status_code=status.HTTP_201_CREATED,
)
def create_memory(
    workspace_id: int,
    payload: AgentMemoryCreate,
    db: SessionDep,
    access: WorkspaceEditDep,
) -> AgentMemory:
    """POST：建长期记忆（create_agent_memory）。"""
```

## `L419` revoke_memory

```python
@router.post(
    "/workspaces/{workspace_id}/agent/memories/{memory_id}/revoke",
    response_model=AgentMemoryRead,
)
def revoke_memory(
    workspace_id: int,
    memory_id: int,
    db: SessionDep,
    access: WorkspaceEditDep,
) -> AgentMemory:
    """POST：撤销记忆（revoke_agent_memory）。"""
```

## `L447` _require_path_workspace

```python
def _require_path_workspace(workspace_id: int, access: WorkspaceAccess) -> None:
    """校验路径里的 workspace_id 与当前 access 一致，不一致 403。"""
```

## `L453` _task_or_404

```python
def _task_or_404(
    db: Session,
    *,
    workspace_id: int,
    task_id: int,
    for_update: bool = False,
) -> AgentTask:
    """按 (workspace_id, task_id) 取任务，404。"""
```

## `L474` _agent_read

```python
def _agent_read(definition) -> AgentDefinitionRead:
    """把注册表里的定义转成 AgentDefinitionRead。"""
```
