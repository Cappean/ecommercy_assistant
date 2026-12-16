# bootstrap.py

## import

```python
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import User, UserRole, UserStatus
from app.services.users import hash_password
from app.services.workspaces import ensure_default_workspace, ensure_workspace_membership
```

`users.hash_password` 做密码摘要；`workspaces` 的两个 `ensure_*` 负责默认工作区和成员关系。

---

## `L9` ensure_bootstrap_user

```python
def ensure_bootstrap_user(
    db: Session,
    *,
    email: str,
    display_name: str,
    password: str,
    role: UserRole = UserRole.OWNER,
) -> tuple[User, bool]:
    """email 已存在 → 补齐默认工作区/成员关系并返回 (user, False)；不存在 → 新建用户 + 默认工作区 + 成员关系，返回 (user, True)。"""
```
