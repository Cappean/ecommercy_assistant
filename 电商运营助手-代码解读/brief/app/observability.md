# observability.py

## import

```python
from threading import Lock

from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor

from app.core.config import get_settings
```

## 模块级状态

```python
_configure_lock = Lock()
_configured = False
```

`_configured` 是进程级的一次性开关：`main.py` 和 `worker/celery_app.py` 都会调 `configure_observability()`，靠它保证只注册一次；`Lock` 防两条路径同时第一次进来。

## `L16` configure_observability

```python
def configure_observability() -> None:
```

`OTEL_EXPORTER_OTLP_ENDPOINT` 没配（默认 `.env` 里就是空）直接返回；配了才创建 `TracerProvider` + `OTLPSpanExporter` 并挂到全局 `trace`。

## 谁在用它

| 模块 | 调用点 |
|---|---|
| `app/main.py` | 模块导入时调一次 |
| `app/worker/celery_app.py` | 模块导入时调一次 |
