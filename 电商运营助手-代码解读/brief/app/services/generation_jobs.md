# generation_jobs.py

## import

```python
from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import SessionLocal
from app.models import CreativePlan, GenerationJob, GenerationJobEvent, GenerationJobKind, GenerationJobStatus
from app.services.generated_assets import create_generated_asset
from app.services.image_generation import generate_main_image_asset
from app.services.video_generation import generate_video_asset
```

## 模块级定义

```python
DEFAULT_MAX_ATTEMPTS = 3
DEFAULT_RUNNING_TIMEOUT_MINUTES = 30
```

---

## `L18` enqueue_generation_job

```python
def enqueue_generation_job(
    db: Session,
    product_id: int,
    creative_plan_id: int,
    kind: GenerationJobKind,
    max_attempts: int = DEFAULT_MAX_ATTEMPTS,
) -> GenerationJob:
    """建一条 pending 的 GenerationJob。"""
```

## `L48` retry_generation_job_record

```python
def retry_generation_job_record(job: GenerationJob) -> None:
    """重试：同一条 job 清回待执行（清锁、清错误），保留 ID 串起生命周期。"""
```

## `L68` cancel_generation_job_record

```python
def cancel_generation_job_record(job: GenerationJob, *, reason: str | None = None) -> bool:
    """仅未结束（pending/running）可取消；置 cancelled + finished_at，已终止返回 False。"""
```

## `L89` mark_stale_running_generation_jobs

```python
def mark_stale_running_generation_jobs(
    db: Session,
    *,
    timeout_minutes: int = DEFAULT_RUNNING_TIMEOUT_MINUTES,
    now: datetime | None = None,
) -> int:
    """回收 RUNNING 且锁过期（locked_at 超时）的僵尸任务。"""
```

## `L122` dispatch_generation_job

```python
def dispatch_generation_job(job_id: int, background_tasks: object | None = None) -> None:
    """投递任务：按配置走 Celery 或 FastAPI background task。"""
```

## `L141` process_next_generation_job

```python
def process_next_generation_job(worker_id: str = "fastapi-background") -> int | None:
    """取最早一条可运行任务执行，返回 job_id；没有则 None。"""
```

## `L165` run_generation_job

```python
def run_generation_job(job_id: int, worker_id: str = "fastapi-background") -> None:
    """执行单条：非 pending 直接退（防重复生成）；成功写 GeneratedAsset，失败走重试逻辑。"""
```

## `L205` _mark_running

```python
def _mark_running(job: GenerationJob, worker_id: str) -> None:
    """置 RUNNING，写 locked_at / locked_by。"""
```

## `L223` _generate_asset

```python
def _generate_asset(db: Session, job: GenerationJob, creative_plan: CreativePlan) -> dict:
    """按 kind 调图片或视频生成，返回 asset dict。"""
```

## `L239` _mark_failed_or_retry

```python
def _mark_failed_or_retry(job: GenerationJob, exc: Exception) -> None:
    """失败：attempts+1，没到 max_attempts 回 pending 并退避，否则 failed。"""
```

## `L264` _append_generated_asset

```python
def _append_generated_asset(creative_plan: CreativePlan, key: str, asset: dict) -> None:
    """新素材插到 creative_plan.content[key] 列表最前面。"""
```

## `L275` record_generation_job_event

```python
def record_generation_job_event(
    job: GenerationJob,
    event_type: str,
    *,
    message: str | None = None,
    payload: dict | None = None,
    worker_id: str | None = None,
) -> GenerationJobEvent:
    """写一条 GenerationJobEvent。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.products` | `cancel_generation_job_record`, `dispatch_generation_job`, `enqueue_generation_job`, `retry_generation_job_record` |
| `app.api.routes.workspace` | `mark_stale_running_generation_jobs` |
| `app.worker.tasks` | `run_generation_job` |
