# llm.py

## import

```python
import json
from typing import Any

import httpx

from app.core.config import Settings
from app.services.model_settings import get_runtime_settings
```

`model_settings.get_runtime_settings()` 会优先用库里保存的模型配置，否则回落 `.env` 的 Settings。

---

## `L10` LLMNotConfiguredError

```python
class LLMNotConfiguredError(RuntimeError):
    """没配 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL 时抛——调用方据此降级到规则版。"""
    pass
```

## `L14` LLMResponseError

```python
class LLMResponseError(RuntimeError):
    """供应商报错、返回非 JSON、缺 choices 都抛。"""
    pass
```

## `L18` is_llm_configured

```python
def is_llm_configured(settings: Settings | None = None) -> bool:
    """三个字段都非空才算配置好。"""
```

## `L24` create_json_chat_completion

```python
def create_json_chat_completion(
    messages: list[dict[str, str]],
    *,
    max_tokens: int = 1800,
    temperature: float = 0.3,
    settings: Settings | None = None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    """发 `response_format=json_object` 的对话请求并 json.loads 内容，返回 (解析后的 dict, 原始响应)。"""
```

## `L53` _post_chat_completion

```python
def _post_chat_completion(
    *,
    settings: Settings,
    messages: list[dict[str, str]],
    max_tokens: int,
    temperature: float,
) -> dict[str, Any]:
    """真正发 HTTP 的地方：POST `{base_url}/chat/completions`，Bearer key；模型名以 deepseek-v4 开头时额外带 `thinking: disabled`。"""
```

## `L96` _chat_completion_url

```python
def _chat_completion_url(base_url: str) -> str:
    """base_url 若已以 /chat/completions 结尾则不重复拼。"""
```

## `L104` _extract_message_content

```python
def _extract_message_content(response_json: dict[str, Any]) -> str:
    """取 choices[0].message.content；结构缺失或空串抛 LLMResponseError。"""
```

## `L117` _safe_error_detail

```python
def _safe_error_detail(response: httpx.Response) -> str:
    """错误响应只截前 500 字符，避免把超长响应或敏感内容塞进异常链。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.specialists` | `LLMNotConfiguredError`, `LLMResponseError`, `create_json_chat_completion` |
| `app.api.routes.model_settings` | `LLMNotConfiguredError`, `LLMResponseError`, `create_json_chat_completion` |
| `app.services.ad_recommendations` | `LLMNotConfiguredError`, `LLMResponseError`, `create_json_chat_completion` |
| `app.services.creative_plans` | `LLMNotConfiguredError`, `LLMResponseError`, `create_json_chat_completion` |
| `app.services.diagnosis` | `LLMNotConfiguredError`, `LLMResponseError`, `create_json_chat_completion` |
| `app.services.inventory_advice` | `LLMNotConfiguredError`, `LLMResponseError`, `create_json_chat_completion` |
| `app.services.review` | `LLMNotConfiguredError`, `LLMResponseError`, `create_json_chat_completion` |
