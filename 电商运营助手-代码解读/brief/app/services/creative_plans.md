# creative_plans.py

## import

```python
import json
from typing import Any

from pydantic import BaseModel, Field, ValidationError

from app.models import Product, ProductDiagnosis
from app.services.llm import (
    LLMNotConfiguredError,
    LLMResponseError,
    create_json_chat_completion,
)
```

---

## `L14` MainImagePlanOutput

```python
class MainImagePlanOutput(BaseModel):
    """主图方案单条的 LLM 校验壳。"""
    title: str = Field(min_length=1)
    angle: str = Field(min_length=1)
    layout: str = Field(min_length=1)
    headline: str = Field(min_length=1)
    sub_headline: str = Field(min_length=1)
    visual_focus: str = Field(min_length=1)
    proof_points: list[str] = Field(default_factory=list)
    suitable_audience: str = Field(min_length=1)
    image_prompt: str = Field(min_length=1)
```

## `L26` MainImagePlansOutput

```python
class MainImagePlansOutput(BaseModel):
    """主图方案列表壳（plans 字段）。"""
    plans: list[MainImagePlanOutput] = Field(min_length=3, max_length=6)
```

## `L30` VideoScriptSceneOutput

```python
class VideoScriptSceneOutput(BaseModel):
    """视频脚本单个分镜的校验壳。"""
    shot: str = Field(min_length=1)
    visual: str = Field(min_length=1)
    voiceover: str = Field(min_length=1)
```

## `L36` VideoScriptPlanOutput

```python
class VideoScriptPlanOutput(BaseModel):
    """视频脚本单条方案的校验壳。"""
    title: str = Field(min_length=1)
    angle: str = Field(min_length=1)
    hook: str = Field(min_length=1)
    duration_seconds: int = Field(ge=15, le=60)
    scenes: list[VideoScriptSceneOutput] = Field(min_length=4, max_length=8)
    selling_point_proof: list[str] = Field(default_factory=list)
    cta: str = Field(min_length=1)
    video_prompt: str = Field(min_length=1)
```

## `L47` VideoScriptPlansOutput

```python
class VideoScriptPlansOutput(BaseModel):
    """视频脚本列表壳。"""
    scripts: list[VideoScriptPlanOutput] = Field(min_length=3, max_length=5)
```

## `L51` generate_main_image_plans

```python
def generate_main_image_plans(product: Product, diagnosis: ProductDiagnosis | None) -> list[dict]:
    """主图方案对外入口：先 LLM 版，失败退规则版。"""
```

## `L65` generate_llm_main_image_plans

```python
def generate_llm_main_image_plans(
    product: Product,
    diagnosis: ProductDiagnosis | None,
) -> list[dict[str, Any]]:
    """调 LLM 并校验 MainImagePlansOutput，返回方案 dict 列表。"""
```

## `L91` _build_main_image_messages

```python
def _build_main_image_messages(
    product: Product,
    diagnosis: ProductDiagnosis | None,
) -> list[dict[str, str]]:
    """拼主图方案的 system + user 消息。"""
```

## `L138` generate_rule_based_main_image_plans

```python
def generate_rule_based_main_image_plans(
    product: Product,
    diagnosis: ProductDiagnosis | None,
) -> list[dict]:
    """规则版主图方案：按卖点/诊断生成若干可编辑方案。"""
```

## `L195` _creative_context_payload

```python
def _creative_context_payload(product: Product, diagnosis: ProductDiagnosis | None) -> str:
    """商品 + 竞品 + 诊断上下文 → JSON 字符串进 prompt，不注入授权信息。"""
```

## `L239` generate_video_script_plans

```python
def generate_video_script_plans(product: Product, diagnosis: ProductDiagnosis | None) -> list[dict]:
    """视频脚本对外入口：先 LLM 版，失败退规则版。"""
```

## `L253` generate_llm_video_script_plans

```python
def generate_llm_video_script_plans(
    product: Product,
    diagnosis: ProductDiagnosis | None,
) -> list[dict[str, Any]]:
    """调 LLM 并校验 VideoScriptPlansOutput。"""
```

## `L278` _build_video_script_messages

```python
def _build_video_script_messages(
    product: Product,
    diagnosis: ProductDiagnosis | None,
) -> list[dict[str, str]]:
    """拼视频脚本的 system + user 消息。"""
```

## `L327` generate_rule_based_video_script_plans

```python
def generate_rule_based_video_script_plans(
    product: Product,
    diagnosis: ProductDiagnosis | None,
) -> list[dict]:
    """规则版视频脚本：按分镜结构生成方案。"""
```

## `L435` _focus_points

```python
def _focus_points(product: Product, diagnosis: ProductDiagnosis | None) -> list[str]:
    """挑重点卖点：优先诊断差异化点，再补 product.selling_points；空则回退三个通用点。"""
```

## `L455` _proof_points

```python
def _proof_points(product: Product, focus_points: list[str]) -> list[str]:
    """从商品里挑证明点（卖点/诊断），最多 4 个。"""
```

## `L466` _diagnosis_pain_point

```python
def _diagnosis_pain_point(diagnosis: ProductDiagnosis | None) -> str:
    """取诊断里的第一个痛点；没有则给默认一句。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.tool_gateway` | `generate_main_image_plans`, `generate_video_script_plans` |
| `app.api.routes.products` | `generate_main_image_plans`, `generate_video_script_plans` |
