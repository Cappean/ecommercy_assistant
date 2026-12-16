# workspaces.py

## import

```python
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    MembershipStatus,
    User,
    UserRole,
    Workspace,
    WorkspaceMembership,
    WorkspaceStatus,
)
```

## 模块级定义

```python
DEFAULT_WORKSPACE_SLUG = "default"
```

模块级常量 `DEFAULT_WORKSPACE_SLUG = "default"`：默认工作区的唯一标识，bootstrap 时自动建。

---

## `L19` WorkspaceAccessError

```python
class WorkspaceAccessError(RuntimeError):
    """找不到可用的工作区成员关系时抛。"""
    pass
```

## `L24` WorkspaceAccess

```python
@dataclass(frozen=True)
class WorkspaceAccess:
    """一次请求解析出来的「工作区 + 成员关系 + 用户」三件套，frozen 只读。"""
    workspace: Workspace
    membership: WorkspaceMembership
    user: User

    @property
    def role(self) -> UserRole:
        """角色取 membership.role 而不是 user.role——同一用户在不同工作区可以不同角色。"""
```

## `L35` ensure_default_workspace

```python
def ensure_default_workspace(db: Session) -> Workspace:
    """按 slug=default 找默认工作区，没有就建（settings 里开 agent_platform_enabled）。"""
```

## `L51` ensure_workspace_membership

```python
def ensure_workspace_membership(
    db: Session,
    *,
    workspace: Workspace,
    user: User,
    role: UserRole | None = None,
) -> WorkspaceMembership:
    """按 (workspace, user) 找成员关系，没有就建；role 不传就用 user.role。"""
```

## `L78` resolve_workspace_access

```python
def resolve_workspace_access(
    db: Session,
    *,
    user: User,
    workspace_id: int | None,
) -> WorkspaceAccess:
    """校验 user 在这个工作区有 ACTIVE 成员关系、且工作区 ACTIVE；可选按 workspace_id 过滤。查不到抛 WorkspaceAccessError。"""
```

## `L105` list_user_workspaces

```python
def list_user_workspaces(db: Session, *, user: User) -> list[tuple[Workspace, WorkspaceMembership]]:
    """用户全部 ACTIVE 工作区 + 对应成员关系，按 workspace.id 升序。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.agent_platform` | `WorkspaceAccess`, `list_user_workspaces` |
| `app.api.routes.auth` | `WorkspaceAccess`, `WorkspaceAccessError`, `resolve_workspace_access`, `list_user_workspaces` |
| `app.api.routes.users` | `ensure_default_workspace`, `ensure_workspace_membership` |
| `app.services.bootstrap` | `ensure_default_workspace`, `ensure_workspace_membership` |
