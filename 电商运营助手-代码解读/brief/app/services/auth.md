# auth.py

## import

```python
import base64
import hashlib
import hmac
import json
from datetime import UTC, datetime, timedelta
from typing import Any

from app.core.config import Settings, get_settings
from app.models import User, UserStatus
```

自己实现了一个迷你 JWT：`base64url(json).base64url(HMAC-SHA256)`，不依赖第三方 JWT 库。

---

## `L12` AuthTokenError

```python
class AuthTokenError(ValueError):
    """认证链路上所有可预期的失败统一抛它（ValueError 子类）。"""
    pass
```

## `L16` create_access_token

```python
def create_access_token(user: User, settings: Settings | None = None) -> str:
    """签 token：载荷只有 sub / email / role / exp 四项，有效期来自 auth_token_expire_minutes（默认 7 天）。"""
```

## `L33` parse_access_token

```python
def parse_access_token(token: str, settings: Settings | None = None) -> dict[str, Any]:
    """验 token：格式不对、签名不匹配、base64/JSON 解析失败、已过期——全部抛 AuthTokenError，不返回 None。"""
```

## `L58` ensure_user_can_login

```python
def ensure_user_can_login(user: User | None) -> User:
    """登录前回表检查：用户为空或 status != ACTIVE 抛 AuthTokenError。"""
```

## `L69` _sign

```python
def _sign(encoded_payload: str, secret_key: str) -> str:
    """HMAC-SHA256(secret, payload) → base64url。"""
```

## `L76` _base64url_encode

```python
def _base64url_encode(value: bytes) -> str:
    """base64url 编码并去掉 = padding。"""
```

## `L81` _base64url_decode

```python
def _base64url_decode(value: str) -> bytes:
    """解码前按长度补 = padding。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.auth` | `AuthTokenError`, `create_access_token`, `ensure_user_can_login`, `parse_access_token` |
