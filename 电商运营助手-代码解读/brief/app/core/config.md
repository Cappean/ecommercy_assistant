# config.py

## import

```python
from functools import lru_cache
from pathlib import Path
from urllib.parse import quote

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url
```

```python
API_DIR = Path(__file__).resolve().parents[2]
```

`config.py` 在 `api/app/core/`，往上两级就是 `api/`；`API_DIR` 专门用来定位 `api/.env`。

## `L13` Settings

```python
class Settings(BaseSettings):
    app_name: str = "Ecommerce Operation Assistant API"
    app_env: str = Field(default="development", alias="APP_ENV")
    database_url: str = Field(..., alias="DATABASE_URL")
    api_cors_origins: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000",
        alias="API_CORS_ORIGINS",
    )
    redis_url: str = Field(default="redis://127.0.0.1:6379/0", alias="REDIS_URL")
    task_queue_backend: str = Field(default="inline", alias="TASK_QUEUE_BACKEND")
    celery_task_default_queue: str = Field(default="generation", alias="CELERY_TASK_DEFAULT_QUEUE")
    celery_agent_queue: str = Field(default="agent", alias="CELERY_AGENT_QUEUE")
    celery_agent_workflow_queue: str = Field(
        default="agent.workflow",
        alias="CELERY_AGENT_WORKFLOW_QUEUE",
    )
    celery_maintenance_queue: str = Field(
        default="maintenance",
        alias="CELERY_MAINTENANCE_QUEUE",
    )
    agent_checkpoint_database_url: str | None = Field(
        default=None,
        alias="AGENT_CHECKPOINT_DATABASE_URL",
    )
    agent_checkpoint_host: str = Field(default="127.0.0.1", alias="AGENT_CHECKPOINT_HOST")
    agent_checkpoint_port: int = Field(default=5433, alias="AGENT_CHECKPOINT_PORT")
    agent_checkpoint_user: str = Field(default="agent", alias="AGENT_CHECKPOINT_USER")
    agent_checkpoint_password: str = Field(default="agent", alias="AGENT_CHECKPOINT_PASSWORD")
    agent_checkpoint_database: str = Field(
        default="agent_checkpoints",
        alias="AGENT_CHECKPOINT_DATABASE",
    )
    agent_max_total_tokens: int = Field(default=12000, alias="AGENT_MAX_TOTAL_TOKENS")
    agent_max_revisions: int = Field(default=1, alias="AGENT_MAX_REVISIONS")
    otel_service_name: str = Field(
        default="ecommerce-operation-agent",
        alias="OTEL_SERVICE_NAME",
    )
    otel_exporter_otlp_endpoint: str | None = Field(
        default=None,
        alias="OTEL_EXPORTER_OTLP_ENDPOINT",
    )
    auth_secret_key: str = Field(default="dev-auth-secret-change-me", alias="AUTH_SECRET_KEY")
    auth_token_expire_minutes: int = Field(default=60 * 24 * 7, alias="AUTH_TOKEN_EXPIRE_MINUTES")

    llm_base_url: str | None = Field(default=None, alias="LLM_BASE_URL")
    llm_api_key: str | None = Field(default=None, alias="LLM_API_KEY")
    llm_model: str | None = Field(default=None, alias="LLM_MODEL")

    image_provider: str | None = Field(default=None, alias="IMAGE_PROVIDER")
    image_base_url: str | None = Field(default=None, alias="IMAGE_BASE_URL")
    image_api_key: str | None = Field(default=None, alias="IMAGE_API_KEY")
    image_model: str | None = Field(default=None, alias="IMAGE_MODEL")
    image_size: str = Field(default="1024*1024", alias="IMAGE_SIZE")
    image_workspace_id: str | None = Field(default=None, alias="IMAGE_WORKSPACE_ID")
    image_poll_interval_seconds: int = Field(default=5, alias="IMAGE_POLL_INTERVAL_SECONDS")
    image_poll_max_attempts: int = Field(default=24, alias="IMAGE_POLL_MAX_ATTEMPTS")

    video_provider: str | None = Field(default=None, alias="VIDEO_PROVIDER")
    video_base_url: str | None = Field(default=None, alias="VIDEO_BASE_URL")
    video_api_key: str | None = Field(default=None, alias="VIDEO_API_KEY")
    video_model: str | None = Field(default=None, alias="VIDEO_MODEL")
    video_size: str = Field(default="1280*720", alias="VIDEO_SIZE")
    video_duration: int = Field(default=2, alias="VIDEO_DURATION")
    video_workspace_id: str | None = Field(default=None, alias="VIDEO_WORKSPACE_ID")
    video_poll_interval_seconds: int = Field(default=10, alias="VIDEO_POLL_INTERVAL_SECONDS")
    video_poll_max_attempts: int = Field(default=36, alias="VIDEO_POLL_MAX_ATTEMPTS")

    model_config = SettingsConfigDict(
        env_file=API_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )
```

左边是 Python 属性名，`alias` 是 `.env` 里要写的变量名；`database_url` 的 `...` 表示必填，缺了 `DATABASE_URL` 一启动就炸。`extra="ignore"` 允许 `.env` 里有不认识的键。

### `cors_origins`

```python
    @property
    def cors_origins(self) -> list[str]:
```

把逗号串切成列表，并去掉每项末尾的 `/`——CORS 匹配对尾部斜杠敏感，`http://a:3000/` 和 `http://a:3000` 不算同源。

### `agent_checkpoint_connection_url`

```python
    @property
    def agent_checkpoint_connection_url(self) -> str:
```

优先直接用 `agent_checkpoint_database_url` 整串；为空才用 host/port/user/password/database 拼，三段字符串都先 `quote()` 防特殊字符。

### `validate_production_secrets`

```python
    @model_validator(mode="after")
    def validate_production_secrets(self) -> "Settings":
```

- `agent_max_revisions` 只许 0–3，`agent_max_total_tokens` 至少 1000，越界抛 `ValueError`
- 只有 `APP_ENV` 是 `prod` / `production` 时才查密钥：`AUTH_SECRET_KEY` 至少 32 位且非占位值，checkpoint 密码至少 16 位且非占位值
- 填了 `AGENT_CHECKPOINT_DATABASE_URL` 时密码从 URL 里解析出来查，解析失败也抛

---

## `L129` get_settings

```python
@lru_cache
def get_settings() -> Settings:
```

全项目唯一取配置的入口；`lru_cache` 保证 `.env` 只解析一次。

## `L135` _is_placeholder_or_weak

```python
def _is_placeholder_or_weak(value: str, *, min_length: int) -> bool:
```

判密钥是否还是示例：长度不足、以 `replace_with_` 开头、或值就是 `agent` / `password`。

## 谁在用它

| 模块 | 用法 |
|---|---|
| `app/db/session.py` | `get_settings().database_url` 建 engine |
| `app/observability.py` | 取 `otel_*` 和 `app_env` |
| `app/worker/celery_app.py` | 取 `redis_url` 与各队列名 |
