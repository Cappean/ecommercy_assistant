# agent_runs.py

## import

```python
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.agents.contracts import ReviewResumePayload
from app.api.routes.auth import require_edit_permission, require_view_permission
from app.db.session import get_db
from app.models import AgentRun, Product, User
from app.schemas import AgentRunRead, AgentRunReviewCreate
from app.services.agent_runs import (
    AgentRunConflictError,
    AgentRunStateError,
    create_agent_run_record,
    dispatch_agent_run,
    mark_agent_run_dispatch_failed,
    submit_agent_review,
)
```

## 模块级定义

```python
router = APIRouter(tags=["agent-runs"])
SessionDep = Annotated[Session, Depends(get_db)]
```

---

## `L31` create_agent_run

```python
@router.post(
    "/products/{product_id}/agent-runs",
    response_model=AgentRunRead,
    status_code=status.HTTP_202_ACCEPTED,
)
def create_agent_run(
    product_id: int,
    db: SessionDep,
    current_user: Annotated[User, Depends(require_edit_permission)],
) -> AgentRun:
    """POST：新建 Agent Run（走 create_agent_run_record）。"""
```

## `L63` list_product_agent_runs

```python
@router.get("/products/{product_id}/agent-runs", response_model=list[AgentRunRead])
def list_product_agent_runs(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_view_permission)],
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
) -> list[AgentRun]:
    """GET /products/{product_id}/agent-runs：列某商品的运行。"""
```

## `L86` get_agent_run

```python
@router.get("/agent-runs/{run_id}", response_model=AgentRunRead)
def get_agent_run(
    run_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_view_permission)],
) -> AgentRun:
    """GET /agent-runs/{run_id}：运行详情。"""
```

## `L100` review_agent_run

```python
@router.post(
    "/agent-runs/{run_id}/review",
    response_model=AgentRunRead,
    status_code=status.HTTP_202_ACCEPTED,
)
def review_agent_run(
    run_id: int,
    payload: AgentRunReviewCreate,
    db: SessionDep,
    current_user: Annotated[User, Depends(require_edit_permission)],
) -> AgentRun:
    """POST .../review：提交人工审核（approve / edit_and_approve / reject）。"""
```

## `L127` _get_run_or_404

```python
def _get_run_or_404(db: Session, run_id: int) -> AgentRun:
    """按 id 取 run（带 workspace 过滤），404。"""
```
