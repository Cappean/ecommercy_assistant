# video_generation.py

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

## `L14` VideoGenerationNotConfiguredError

```python
class VideoGenerationNotConfiguredError(RuntimeError):
    """视频生成未配置时抛。"""
    pass
```

## `L18` VideoGenerationError

```python
class VideoGenerationError(RuntimeError):
    """视频生成过程出错时抛。"""
    pass


GENERATED_VIDEOS_DIR = API_DIR / "uploads" / "generated-videos"
```

## `L25` is_video_generation_configured

```python
def is_video_generation_configured(settings: Settings | None = None) -> bool:
    """视频相关配置是否齐全。"""
```

## `L36` generate_video_asset

```python
def generate_video_asset(
    creative_plan: CreativePlan,
    *,
    settings: Settings | None = None,
) -> dict[str, Any]:
    """对外生成入口：按 provider 选即梦（火山）或 dashscope 通义，走「建任务 → 轮询 → 下载 → 落本地」。"""
```

## `L81` create_jimeng_video_task

```python
def create_jimeng_video_task(
    prompt: str,
    settings: Settings,
    workflow: dict[str, Any] | None = None,
) -> str:
    """即梦：创建视频任务，返回 task_id。"""
```

## `L110` poll_jimeng_video_task

```python
def poll_jimeng_video_task(task_id: str, settings: Settings) -> dict[str, Any]:
    """即梦：查任务状态 / 取结果。"""
```

## `L134` _post_jimeng_video_json

```python
def _post_jimeng_video_json(
    *,
    settings: Settings,
    action: str,
    payload: dict[str, Any],
    timeout: int,
) -> dict[str, Any]:
    """即梦接口签名 POST（复用 volcengine 的签名头）。"""
```

## `L175` _extract_jimeng_task_id

```python
def _extract_jimeng_task_id(data: dict[str, Any]) -> str:
    """从即梦响应里抠 task_id。"""
```

## `L184` _jimeng_status

```python
def _jimeng_status(data: dict[str, Any]) -> str:
    """从即梦响应里抠状态。"""
```

## `L195` _extract_jimeng_video_url

```python
def _extract_jimeng_video_url(data: dict[str, Any]) -> str:
    """从即梦响应里抠视频 URL。"""
```

## `L213` _duration_to_frames

```python
def _duration_to_frames(duration: int) -> int:
    """时长秒 → 帧数（下限 121）。"""
```

## `L220` _aspect_ratio_from_size

```python
def _aspect_ratio_from_size(size: str) -> str:
    """size 字符串（如 1280*720）→ 最接近的宽高比档位（如 16:9）。"""
```

## `L246` create_dashscope_video_task

```python
def create_dashscope_video_task(
    prompt: str,
    settings: Settings,
    workflow: dict[str, Any] | None = None,
) -> str:
    """dashscope：创建视频任务。"""
```

## `L295` poll_dashscope_video_task

```python
def poll_dashscope_video_task(task_id: str, settings: Settings) -> dict[str, Any]:
    """dashscope：轮询任务结果。"""
```

## `L324` poll_dashscope_video_task_by_id

```python
def poll_dashscope_video_task_by_id(task_id: str, settings: Settings | None = None) -> dict[str, Any]:
    """dashscope：按 id 查任务状态。"""
```

## `L330` _get_dashscope_json

```python
def _get_dashscope_json(
    url: str,
    *,
    headers: dict[str, str],
    timeout: int,
) -> dict[str, Any]:
    """dashscope GET 封装。"""
```

## `L359` _video_prompt

```python
def _video_prompt(creative_plan: CreativePlan) -> str:
    """从创意方案 content 里拼视频 prompt。"""
```

## `L391` _video_workflow

```python
def _video_workflow(creative_plan: CreativePlan) -> dict[str, Any]:
    """从 content 里取 workflow 结构。"""
```

## `L404` _workflow_prompt_lines

```python
def _workflow_prompt_lines(content: dict) -> str:
    """把 workflow 的 prompt 行拼成文本。"""
```

## `L422` _string_list

```python
def _string_list(value: object) -> list[str]:
    """把值规整成字符串列表（list 或按行切）。"""
```

## `L432` _string_value

```python
def _string_value(value: object) -> str:
    """非空字符串才取，否则空串。"""
```

## `L437` _sanitize_video_prompt

```python
def _sanitize_video_prompt(prompt: str) -> str:
    """清洗 prompt（去控制字符 / 截断）。"""
```

## `L458` _extract_dashscope_video_url

```python
def _extract_dashscope_video_url(result: dict[str, Any]) -> str:
    """从 dashscope 结果里取视频 URL。"""
```

## `L478` _download_generated_video

```python
def _download_generated_video(video_url: str, creative_plan_id: int) -> str:
    """下载供应商视频到本地 uploads/generated-videos，返回站内路径。"""
```

## `L497` _join_base_url

```python
def _join_base_url(base_url: str, path: str) -> str:
    """拼 base_url 和 path。"""
```

## `L502` _dashscope_video_headers

```python
def _dashscope_video_headers(
    settings: Settings,
    *,
    async_request: bool = False,
    include_content_type: bool = True,
) -> dict[str, str]:
    """dashscope 视频接口请求头。"""
```

## `L522` _post_dashscope_json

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

## `L549` _dashscope_error_detail

```python
def _dashscope_error_detail(response: httpx.Response) -> str:
    """提取 dashscope 错误响应摘要（最多 500 字符）。"""
```

## `L558` _http_error_detail

```python
def _http_error_detail(message: str, exc: httpx.HTTPError) -> str:
    """httpx 异常转可读文案。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.model_settings` | `VideoGenerationError`, `VideoGenerationNotConfiguredError`, `create_dashscope_video_task`, `create_jimeng_video_task`, `is_video_generation_configured` |
| `app.services.generation_jobs` | `generate_video_asset` |
