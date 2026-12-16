# users.py

## import

```python
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.routes.auth import require_manage_users_permission
from app.db.session import get_db
from app.models import User, WorkspaceMembership
from app.schemas import UserCreate, UserRead, UserUpdate
from app.services.users import hash_password, user_to_read
from app.services.workspaces import ensure_default_workspace, ensure_workspace_membership
```

## 模块级定义

```python
router = APIRouter(prefix="/users", tags=["users"])
SessionDep = Annotated[Session, Depends(get_db)]
```

---

## `L20` list_users

```python
@router.get("", response_model=list[UserRead])
def list_users(
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_manage_users_permission)],
) -> list[dict]:
    """GET /users：列用户。"""
```

## `L30` create_user

```python
@router.post("", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: UserCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_manage_users_permission)],
) -> dict:
    """POST /users：创建用户（需 manage_users）。"""
```

## `L60` update_user

```python
@router.patch("/{user_id}", response_model=UserRead)
def update_user(
    user_id: int,
    payload: UserUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_manage_users_permission)],
) -> dict:
    """PATCH /users/{user_id}：改角色 / 状态 / 资料。"""
```
