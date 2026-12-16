# users.py

## import

```python
import base64
import hashlib
import hmac
import os

from app.models import User, UserRole
```

## 模块级定义

```python
ROLE_PERMISSIONS = {
    UserRole.OWNER: {
        "can_read": True,
        "can_edit": True,
        "can_manage_users": True,
        "can_confirm_ad_actions": True,
    },
    UserRole.OPERATOR: {
        "can_read": True,
        "can_edit": True,
        "can_manage_users": False,
        "can_confirm_ad_actions": True,
    },
    UserRole.VIEWER: {
        "can_read": True,
        "can_edit": False,
        "can_manage_users": False,
        "can_confirm_ad_actions": False,
    },
}
```

---

## `L31` user_permissions

```python
def user_permissions(user: User) -> dict[str, bool]:
    """按 ROLE_PERMISSIONS 查表返回四个布尔权限；权限不是数据库字段。"""
```

## `L37` user_to_read

```python
def user_to_read(user: User) -> dict:
    """User → 返回字典，额外带 permissions 字段。"""
```

## `L53` hash_password

```python
def hash_password(password: str) -> str:
    """PBKDF2-HMAC-SHA256，16 字节随机盐，迭代 12 万次，格式 pbkdf2_sha256$salt$digest。"""
```

## `L61` verify_password

```python
def verify_password(password: str, password_hash: str) -> bool:
    """格式/算法不对直接 False；摘要用 hmac.compare_digest 常量时间比较。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.auth` | `user_to_read`, `verify_password` |
| `app.api.routes.users` | `hash_password`, `user_to_read` |
| `app.services.bootstrap` | `hash_password` |
