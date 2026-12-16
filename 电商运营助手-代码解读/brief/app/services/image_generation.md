# image_generation.py

## import

```python
import time
import uuid
import json
from typing import Any

import httpx

from app.core.config import API_DIR, Settings
from app.models import CreativePlan, CreativePlanType
from app.services.model_settings import get_runtime_settings
from app.services.volcengine import VolcengineCredentialsError, parse_access_key_pair, signed_json_headers
```

---

## `L14` ImageGenerationNotConfiguredError

```python
class ImageGenerationNotConfiguredError(RuntimeError):
    """图片生成未配置时抛。"""
    pass
```

## `L18` ImageGenerationError

```python
class ImageGenerationError(RuntimeError):
    """图片生成过程出错时抛。"""
    pass


UPLOADS_DIR = API_DIR / "uploads"
GENERATED_IMAGES_DIR = UPLOADS_DIR / "generated"
```

## `L26` is_image_generation_configured

```python
def is_image_generation_configured(settings: Settings | None = None) -> bool:
    """图片相关配置是否齐全。"""
```

## `L37` generate_main_image_asset

```python
def generate_main_image_asset(
    creative_plan: CreativePlan,
    *,
    settings: Settings | None = None,
) -> dict[str, Any]:
    """对外生成入口：按 provider 走即梦或 dashscope（通义），建任务 → 轮询 → 下载。"""
```

## `L86` _create_jimeng_image_task

```python
def _create_jimeng_image_task(prompt: str, settings: Settings) -> str:
    """即梦：创建文生图任务。"""
```

## `L111` _poll_jimeng_image_task

```python
def _poll_jimeng_image_task(task_id: str, settings: Settings) -> dict[str, Any]:
    """即梦：轮询图片任务。"""
```

## `L139` _post_jimeng_json

```python
def _post_jimeng_json(
    *,
    settings: Settings,
    action: str,
    payload: dict[str, Any],
    timeout: int,
) -> dict[str, Any]:
    """即梦签名 POST 封装。"""
```

## `L180` _extract_jimeng_task_id

```python
def _extract_jimeng_task_id(data: dict[str, Any]) -> str:
    """从即梦响应里抠 task_id。"""
```

## `L189` _jimeng_status

```python
def _jimeng_status(data: dict[str, Any]) -> str:
    """从即梦响应里抠状态。"""
```

## `L200` _extract_jimeng_image_url

```python
def _extract_jimeng_image_url(data: dict[str, Any]) -> str:
    """从即梦响应里抠图片 URL。"""
```

## `L221` _parse_image_size

```python
def _parse_image_size(size: str) -> tuple[int, int]:
    """解析 size 字符串（如 1280*1280）成 (w, h)。"""
```

## `L236` _main_image_prompt

```python
def _main_image_prompt(creative_plan: CreativePlan) -> str:
    """从创意方案 content 拼主图 prompt。"""
```

## `L255` _sanitize_image_prompt

```python
def _sanitize_image_prompt(prompt: str) -> str:
    """清洗 prompt。"""
```

## `L276` _create_dashscope_text_to_image_task

```python
def _create_dashscope_text_to_image_task(prompt: str, settings: Settings) -> str:
    """dashscope：创建文生图任务（旧接口）。"""
```

## `L311` _create_dashscope_wan26_image

```python
def _create_dashscope_wan26_image(prompt: str, settings: Settings) -> dict[str, Any]:
    """dashscope wan2.6：同步文生图。"""
```

## `L354` _create_dashscope_wan26_text_to_image_task

```python
def _create_dashscope_wan26_text_to_image_task(prompt: str, settings: Settings) -> str:
    """dashscope wan2.6：创建文生图任务（异步）。"""
```

## `L404` _poll_dashscope_task

```python
def _poll_dashscope_task(task_id: str, settings: Settings) -> dict[str, Any]:
    """dashscope：轮询任务。"""
```

## `L432` _get_dashscope_json

```python
def _get_dashscope_json(
    url: str,
    *,
    headers: dict[str, str],
    timeout: int,
) -> dict[str, Any]:
    """dashscope GET 封装。"""
```

## `L458` _extract_dashscope_image_url

```python
def _extract_dashscope_image_url(result: dict[str, Any]) -> str:
    """旧接口取图片 URL。"""
```

## `L472` _extract_dashscope_wan26_image_url

```python
def _extract_dashscope_wan26_image_url(result: dict[str, Any]) -> str:
    """wan2.6 取图片 URL。"""
```

## `L490` _extract_dashscope_wan26_task_image_url

```python
def _extract_dashscope_wan26_task_image_url(result: dict[str, Any]) -> str:
    """wan2.6 任务结果取图片 URL。"""
```

## `L515` _download_generated_image

```python
def _download_generated_image(image_url: str, creative_plan_id: int) -> str:
    """下载图片到 uploads/generated，返回站内路径。"""
```

## `L534` _join_base_url

```python
def _join_base_url(base_url: str, path: str) -> str:
    """拼 base_url 与 path。"""
```

## `L539` _dashscope_headers

```python
def _dashscope_headers(
    settings: Settings,
    *,
    async_request: bool = False,
    include_content_type: bool = True,
) -> dict[str, str]:
    """dashscope 请求头构造。"""
```

## `L559` _post_dashscope_json

```python
def _post_dashscope_json(
    url: str,
    *,
    headers: dict[str, str],
    payload: dict[str, Any],
    timeout: int,
) -> httpx.Response:
    """dashscope POST JSON 封装。"""
```

## `L586` _dashscope_error_detail

```python
def _dashscope_error_detail(response: httpx.Response) -> str:
    """提取错误响应摘要。"""
```

## `L595` _http_error_detail

```python
def _http_error_detail(message: str, exc: httpx.HTTPError) -> str:
    """httpx 异常转可读文案。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.model_settings` | `ImageGenerationError`, `ImageGenerationNotConfiguredError`, `_create_dashscope_text_to_image_task`, `_create_dashscope_wan26_image`, `_create_dashscope_wan26_text_to_image_task`, `_create_jimeng_image_task`, `is_image_generation_configured` |
| `app.services.generation_jobs` | `generate_main_image_asset` |
