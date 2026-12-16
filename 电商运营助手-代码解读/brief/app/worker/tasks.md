# tasks.py

## import

```python
from app.services.generation_jobs import run_generation_job
from app.services.agent_runs import mark_agent_run_task_error, run_agent_workflow
from app.services.agent_workflows import mark_registered_workflow_error, run_registered_agent_workflow
from app.services.agent_maintenance import maintain_agent_runtime
from app.services.outbox import dispatch_pending_outbox_events
from app.worker.celery_app import celery_app
```

---

## `L10` run_generation_job_task

```python
@celery_app.task(name="generation.run_generation_job")
def run_generation_job_task(job_id: int) -> None:
    """Celery 任务：跑生成任务（worker_id=celery）。"""
```

## `L17` run_agent_workflow_task

```python
@celery_app.task(bind=True, name="agent.run_product_operation", max_retries=2)
def run_agent_workflow_task(
    self,
    run_id: int,
    resume_payload: dict | None = None,
) -> None:
    """Celery 任务：跑商品运营 Agent 工作流（bind，max_retries=2）。"""
```

## `L42` run_registered_agent_workflow_task

```python
@celery_app.task(bind=True, name="agent.run_registered_workflow", max_retries=2)
def run_registered_agent_workflow_task(
    self,
    run_id: int,
    resume_payload: dict | None = None,
) -> None:
    """Celery 任务：跑注册版工作流（bind，max_retries=2）。"""
```

## `L66` dispatch_outbox_events_task

```python
@celery_app.task(name="maintenance.dispatch_outbox")
def dispatch_outbox_events_task() -> int:
    """Celery 任务：派发 outbox 事件，返回发布条数。"""
```

## `L72` maintain_agent_runtime_task

```python
@celery_app.task(name="maintenance.agent_runtime")
def maintain_agent_runtime_task() -> dict[str, int]:
    """Celery 任务：运行时维护，返回各计数。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.services.agent_runs` | `run_agent_workflow_task` |
| `app.services.generation_jobs` | `run_generation_job_task` |
| `app.services.outbox` | `dispatch_outbox_events_task`, `run_registered_agent_workflow_task` |
