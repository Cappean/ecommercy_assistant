# auth.py

## import

```python
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import User, UserRole, Workspace
from app.schemas import AuthTokenRead, LoginRequest, UserRead
from app.services.auth import AuthTokenError, create_access_token, ensure_user_can_login, parse_access_token
from app.services.users import user_to_read, verify_password
from app.services.workspaces import WorkspaceAccess, WorkspaceAccessError, resolve_workspace_access
```

## 模块级定义

```python
router = APIRouter(prefix="/auth", tags=["auth"])
SessionDep = Annotated[Session, Depends(get_db)]
```

---

## `L20` login

```python
@router.post("/login", response_model=AuthTokenRead)
def login(payload: LoginRequest, db: SessionDep) -> dict:
    """POST /login：归一化邮箱后校验密码，签发 token；失败 401。也处理权限不足 403。"""
```

## `L38` get_current_user

```python
def get_current_user(
    db: SessionDep,
    authorization: Annotated[str | None, Header()] = None,
) -> User:
    """依赖：从 Authorization 取 Bearer token 解析出当前用户。"""
```

## `L55` require_edit_permission

```python
def require_edit_permission(
    db: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
    x_workspace_id: Annotated[int | None, Header(alias="X-Workspace-ID")] = None,
) -> User:
    """要求 can_edit（owner / operator）。"""
```

## `L69` require_view_permission

```python
def require_view_permission(
    db: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
    x_workspace_id: Annotated[int | None, Header(alias="X-Workspace-ID")] = None,
) -> User:
    """要求已激活账号（任何能读的角色）。"""
```

## `L79` get_current_workspace

```python
def get_current_workspace(
    db: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
    x_workspace_id: Annotated[int | None, Header(alias="X-Workspace-ID")] = None,
) -> WorkspaceAccess:
    """依赖：按 X-Workspace-ID 解析出当前 WorkspaceAccess 并绑定到 db.info。"""
```

## `L92` require_workspace_edit_permission

```python
def require_workspace_edit_permission(
    access: Annotated[WorkspaceAccess, Depends(get_current_workspace)],
) -> WorkspaceAccess:
    """要求在该工作区有编辑权限。"""
```

## `L101` require_workspace_owner_permission

```python
def require_workspace_owner_permission(
    access: Annotated[WorkspaceAccess, Depends(get_current_workspace)],
) -> WorkspaceAccess:
    """要求在该工作区是 owner。"""
```

## `L110` require_manage_users_permission

```python
def require_manage_users_permission(current_user: Annotated[User, Depends(get_current_user)]) -> User:
    """全局用户管理权限（目前仅 owner）。"""
```

## `L118` require_ad_confirmation_permission

```python
def require_ad_confirmation_permission(
    db: SessionDep,
    current_user: Annotated[User, Depends(get_current_user)],
    x_workspace_id: Annotated[int | None, Header(alias="X-Workspace-ID")] = None,
) -> User:
    """投放建议确认权限（can_confirm_ad_actions）。"""
```

## `L132` _bearer_token

```python
def _bearer_token(authorization: str | None) -> str:
    """从 Authorization: Bearer xxx 里取 token；缺失或格式错 401。"""
```

## `L143` _bind_workspace_to_session

```python
def _bind_workspace_to_session(
    db: Session,
    *,
    current_user: User,
    workspace_id: int | None,
) -> WorkspaceAccess | None:
    """把解析出的 workspace_id 写进 db.info，供下游服务按租户过滤。"""
```

## `L173` get_me

```python
@router.get("/me", response_model=UserRead)
def get_me(current_user: Annotated[User, Depends(get_current_user)]) -> dict:
    """GET /me：返回当前登录用户的资料与权限。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.agent_platform` | `get_current_user`, `get_current_workspace`, `require_workspace_edit_permission` |
| `app.api.routes.agent_runs` | `require_edit_permission`, `require_view_permission` |
| `app.api.routes.model_settings` | `require_edit_permission` |
| `app.api.routes.products` | `require_ad_confirmation_permission`, `require_edit_permission`, `require_view_permission` |
| `app.api.routes.stores` | `require_edit_permission`, `require_view_permission` |
| `app.api.routes.users` | `require_manage_users_permission` |
| `app.api.routes.workspace` | `require_edit_permission` |
