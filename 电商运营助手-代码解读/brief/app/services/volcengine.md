# volcengine.py

## import

```python
from datetime import UTC, datetime
import hashlib
import hmac
from urllib.parse import urlencode, urlparse
```

火山引擎（即梦）CV 服务的 SigV4 风格签名实现，纯标准库。

---

## `L7` VolcengineCredentialsError

```python
class VolcengineCredentialsError(RuntimeError):
    """api_key 不是 'VOLC_ACCESS_KEY:VOLC_SECRET_KEY' 格式时抛。"""
    pass
```

## `L11` parse_access_key_pair

```python
def parse_access_key_pair(api_key: str | None) -> tuple[str, str]:
    """把 AK:SK 拆成 (access_key, secret_key)；格式不对抛 VolcengineCredentialsError。"""
```

## `L28` signed_json_headers

```python
def signed_json_headers(
    *,
    access_key: str,
    secret_key: str,
    method: str,
    url: str,
    query: dict[str, str],
    body: bytes,
    region: str = "cn-north-1",
    service: str = "cv",
    request_time: datetime | None = None,
) -> dict[str, str]:
    """生成带 HMAC-SHA256 签名的请求头：Authorization / X-Date / X-Content-Sha256 等，签名范围 content-type;host;x-content-sha256;x-date。"""
```

## `L91` _signing_signature

```python
def _signing_signature(
    secret_key: str,
    short_date: str,
    region: str,
    service: str,
    string_to_sign: str,
) -> str:
    """按 SigV4 方式四层 HMAC 派生签名密钥，产出请求签名。"""
```

## `L107` _hmac

```python
def _hmac(key: bytes, message: str) -> bytes:
    """一次 HMAC-SHA256。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.services.image_generation` | `VolcengineCredentialsError`, `parse_access_key_pair`, `signed_json_headers` |
| `app.services.video_generation` | `VolcengineCredentialsError`, `parse_access_key_pair`, `signed_json_headers` |
