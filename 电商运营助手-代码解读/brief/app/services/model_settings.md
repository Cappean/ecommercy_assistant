# model_settings.py

## import

```python
from types import SimpleNamespace
from typing import Any

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.db.session import SessionLocal
from app.models import ModelProviderSetting, ModelTarget
```

> [!note] 
>
> Simplenamespace 的意思是什么？
>
> 你可以理解为方便的面向对象的字典。
>
> 你可以随时往里面传值来创建一个对象，然后用 .  来访问你传进来的属性。用法在下面。
>
> 用处有：你想用. 来访问你的配置对象。或者一个函数的返回值有多个，你可以使用这个那么namespace 来进行包装。往往比字典要优雅一点。
>
> 



## 模块级定义

```python
TARGETS = {
    "text": ModelTarget.TEXT,
    "image": ModelTarget.IMAGE,
    "video": ModelTarget.VIDEO,
}
```

> [!tip]
>
> 这个target 就是一个字符串枚举，然后字符串对应的也是字符串，只不过是字符串枚举里面的字符串。。。而且内容要还一模一样。
>
> 那为什么要封装这一层呢？ 暂时的理解是： 你定义成枚举可以实现literary["text","image","video"]这样的效果，而直接写字符串就没有那么易读同时也不会有静态检查了。



模型配置的读写层：数据库 `model_provider_settings` 覆盖 `.env`，调用方统一通过 `get_runtime_settings()` 取。

---

## `L20` read_model_settings

```python
def read_model_settings(db: Session | None = None, settings: Settings | None = None) -> dict:
    """读出三组配置的展示版：key 只给脱敏串，附带「是否已配置」；全局唯一读模板。"""
```

> [!important] 
>
> 通过数据库或者全局配置对象来得到文本，图片，视频，模型的配置。
>
> 调用了内部方法，调用了内部方法_read_rows来读取数据库里面的模型的配置信息，_effective_xxx 来根据全局配置以及数据库读出来的配置信息来共同决定实际的模型有效配置。

## `L63` update_model_settings

```python
def update_model_settings(payload: dict, db: Session) -> dict:
    """按 text / image / video 三个 target 分别落库；空字符串密钥表示「不改」。改完复用 read_model_settings 返回新状态。"""
```

## `L84` get_runtime_settings

```python
def get_runtime_settings(settings: Settings | None = None) -> Any:
    """运行时取生效配置：库里某字段有值就用它，否则回落 Settings（.env）；返回 SimpleNamespace 供 llm / 图片 / 视频服务直接取属性。"""
```

## `L121` _read_rows

```python
def _read_rows(db: Session | None = None) -> dict[ModelTarget, ModelProviderSetting]:
    """容错封装：配置表还没建（初始化/迁移前）时返回 {}。"""
```

> [!important] 
>
> 读取数据库，如果 传进来了db的客户端连接，那么就调用_rows_from_session直接读， 如果没传db，那么用全局db客户端得到数据库连接再调用那个方法。
>
> 返回值就是_rows_from_session的返回值。

## `L135` _rows_from_session

```python
def _rows_from_session(db: Session) -> dict[ModelTarget, ModelProviderSetting]:
    """一次查 model_provider_settings 全表，按 target 建索引。"""
```

> [!important] 
>
> 直接使用数据库对象查，然后把结果封装成：modeltarget：modelProvidersetting 的字典的形式。
>
> 其中前者就是一开始说过的字符串枚举 ，然后后者是数据库表映射出来的对象。

## `L141` _effective_text

```python
def _effective_text(settings: Settings, row: ModelProviderSetting | None) -> SimpleNamespace:
    """拼文本模型的生效字段。"""
```

## `L150` _effective_image

```python
def _effective_image(settings: Settings, row: ModelProviderSetting | None) -> SimpleNamespace:
    """拼图片模型的生效字段（provider / size / workspace_id / poll）。"""
```

## `L175` _effective_video

```python
def _effective_video(settings: Settings, row: ModelProviderSetting | None) -> SimpleNamespace:
    """拼视频模型的生效字段（含 duration / size）。"""
```

> [!important] 
>
> 上面三个方法都是同一个做法。传入了全局配置的模型配置，以及数据库查出来的模型配置。然后取两者中有效的，然后数据库优先级更高。调用了内部方法_row_value来得到有效的是那个。
>
>
> 然后 返回值是simplenamespace ，就是所有的有效的配置字段。



## `L201` _row_value

```python
def _row_value(row: ModelProviderSetting | None, field: str, fallback: Any) -> Any:
    """行上字段为空就用 fallback。"""
```

> [!important] 
>
> 表里面查到的row ，要查哪个配置项field，fallback一看代码就知道了，本质就是全局配置的值





> [!caution] 
>
> 为什么要这么复杂的，又是读数据库，又是有效信息，又是选有效值的，这样的跳来跳去大函数包小函数？？答案是：1，有部分功能有复用，这个很明显是一开始写着写着发现能复用，然后就抽象出来一个方法。2. 异常可以单独在函数内部集中处理。
>
> 

## `L212` _apply_payload

```python
def _apply_payload(row: ModelProviderSetting, target_name: str, payload: dict) -> None:
    """把 payload 字段写进 ModelProviderSetting 行。"""
```

## `L233` _set_if_present

```python
def _set_if_present(row: ModelProviderSetting, field: str, payload: dict, payload_field: str) -> None:
    """payload 里出现该 key 才写（避免 None 覆盖）。"""
```

## `L244` _set_secret_if_present

```python
def _set_secret_if_present(row: ModelProviderSetting, payload: dict) -> None:
    """密钥特殊：空值不写，防保存表单时把已有 key 清空。"""
```

## `L257` _mask_secret

```python
def _mask_secret(value: str | None) -> str:
    """密钥脱敏成「前3...后3」/「前7...后6」形式。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.model_settings` | `get_runtime_settings`, `read_model_settings`, `update_model_settings` |
| `app.services.image_generation` | `get_runtime_settings` |
| `app.services.llm` | `get_runtime_settings` |
| `app.services.video_generation` | `get_runtime_settings` |
