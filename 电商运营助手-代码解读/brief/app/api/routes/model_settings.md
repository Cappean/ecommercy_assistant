# model_settings.py

## import

```python
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.routes.auth import require_edit_permission
from app.db.session import get_db
from app.models import User
from app.schemas import ModelSettingsRead, ModelSettingsTestRequest, ModelSettingsTestResult
from app.schemas import ModelSettingsUpdate
from app.services.image_generation import (
    ImageGenerationError,
    ImageGenerationNotConfiguredError,
    _create_dashscope_text_to_image_task,
    _create_dashscope_wan26_image,
    _create_dashscope_wan26_text_to_image_task,
    _create_jimeng_image_task,
    is_image_generation_configured,
)
from app.services.llm import LLMNotConfiguredError, LLMResponseError, create_json_chat_completion
from app.services.model_settings import get_runtime_settings, read_model_settings, update_model_settings
from app.services.video_generation import (
    VideoGenerationError,
    VideoGenerationNotConfiguredError,
    create_dashscope_video_task,
    create_jimeng_video_task,
    is_video_generation_configured,
)
```

## 模块级定义

```python
router = APIRouter(prefix="/model-settings", tags=["model-settings"])
SessionDep = Annotated[Session, Depends(get_db)]
```

---

## `L36` get_model_settings

```python
@router.get("", response_model=ModelSettingsRead)
def get_model_settings(
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> dict:
    """GET /model-settings：读三组配置（key 脱敏）。"""
```

## `L45` patch_model_settings

```python
@router.patch("", response_model=ModelSettingsRead)
def patch_model_settings(
    payload: ModelSettingsUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> dict:
    """PATCH /model-settings：改配置并回读。"""
```

## `L55` test_model_settings

```python
@router.post("/test", response_model=ModelSettingsTestResult)
def test_model_settings(
    payload: ModelSettingsTestRequest,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> dict:
    """POST /model-settings/test：按 target 调对应测试。"""
```

## `L69` _test_text_model

```python
def _test_text_model() -> dict:
    """文本模型连通性测试。"""
```

## `L102` _test_image_model

```python
def _test_image_model() -> dict:
    """图片模型测试：只建任务不下素材（不污染资产库）。"""
```

## `L136` _test_video_model

```python
def _test_video_model() -> dict:
    """视频模型测试：同上。"""
```
