# stores.py

## import

```python
from datetime import datetime, timezone
from secrets import token_urlsafe
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.routes.auth import require_edit_permission, require_view_permission
from app.db.session import get_db
from app.models import InventoryItem, InventoryMovement, PlatformAccount, PlatformAccountStatus, Product, ProductSku, Store, User
from app.schemas import (
    PlatformAccountCreate,
    PlatformAccountRead,
    PlatformAuthorizationCallbackRequest,
    PlatformAuthorizationRead,
    PlatformAuthorizationStartRequest,
    StoreCreate,
    StoreInventoryAdviceRead,
    StoreInventoryRow,
    StoreInventoryMovementRow,
    StoreInventorySummary,
    StoreRead,
    StoreUpdate,
)
from app.services.inventory_advice import generate_inventory_advice
```

## 模块级定义

```python
router = APIRouter(prefix="/stores", tags=["stores"])
SessionDep = Annotated[Session, Depends(get_db)]
```

---

## `L33` get_store_or_404

```python
def get_store_or_404(db: Session, store_id: int) -> Store:
    """取店铺（带 workspace 过滤），找不到 404。"""
```

## `L42` get_platform_account_or_404

```python
def get_platform_account_or_404(db: Session, store_id: int, account_id: int) -> PlatformAccount:
    """取平台账号（限该店铺），找不到 404。"""
```

## `L51` list_stores

```python
@router.get("", response_model=list[StoreRead])
def list_stores(
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_view_permission)],
    offset: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> list[Store]:
    """GET /stores：列店铺。"""
```

## `L68` create_store

```python
@router.post("", response_model=StoreRead, status_code=status.HTTP_201_CREATED)
def create_store(
    payload: StoreCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> Store:
    """POST /stores：建店铺。"""
```

## `L82` get_store

```python
@router.get("/{store_id}", response_model=StoreRead)
def get_store(
    store_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_view_permission)],
) -> Store:
    """GET /stores/{id}：店铺详情。"""
```

## `L104` get_store_inventory_summary

```python
@router.get("/{store_id}/inventory-summary", response_model=StoreInventorySummary)
def get_store_inventory_summary(
    store_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_view_permission)],
) -> StoreInventorySummary:
    """GET /stores/{id}/inventory-summary：库存汇总（总计 + rows）。"""
```

## `L126` generate_store_inventory_advice

```python
@router.post("/{store_id}/inventory-advice", response_model=StoreInventoryAdviceRead)
def generate_store_inventory_advice(
    store_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> StoreInventoryAdviceRead:
    """POST /stores/{id}/inventory-advice：生成库存建议（LLM 或规则）。"""
```

## `L138` list_store_inventory_movements

```python
@router.get("/{store_id}/inventory-movements", response_model=list[StoreInventoryMovementRow])
def list_store_inventory_movements(
    store_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_view_permission)],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[StoreInventoryMovementRow]:
    """GET /stores/{id}/inventory-movements：库存流水。"""
```

## `L179` build_store_inventory_rows

```python
def build_store_inventory_rows(db: Session, store_id: int) -> list[StoreInventoryRow]:
    """组装该店铺的 StoreInventoryRow 列表（汇总用）。"""
```

## `L217` update_store

```python
@router.patch("/{store_id}", response_model=StoreRead)
def update_store(
    store_id: int,
    payload: StoreUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> Store:
    """PATCH /stores/{id}：改店铺。"""
```

## `L238` create_platform_account

```python
@router.post(
    "/{store_id}/platform-accounts",
    response_model=PlatformAccountRead,
    status_code=status.HTTP_201_CREATED,
)
def create_platform_account(
    store_id: int,
    payload: PlatformAccountCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> PlatformAccount:
    """POST /stores/{id}/platform-accounts：建平台账号。"""
```

## `L258` start_platform_authorization

```python
@router.post(
    "/{store_id}/platform-accounts/{account_id}/authorization/start",
    response_model=PlatformAuthorizationRead,
)
def start_platform_authorization(
    store_id: int,
    account_id: int,
    payload: PlatformAuthorizationStartRequest,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> PlatformAuthorizationRead:
    """POST：开始平台授权（占位流程，只记录状态）。"""
```

## `L293` record_platform_authorization_callback

```python
@router.post(
    "/{store_id}/platform-accounts/{account_id}/authorization/callback-placeholder",
    response_model=PlatformAuthorizationRead,
)
def record_platform_authorization_callback(
    store_id: int,
    account_id: int,
    payload: PlatformAuthorizationCallbackRequest,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> PlatformAuthorizationRead:
    """POST：授权回调占位，记录授权结果并流转账号状态。"""
```

## `L329` _account_status_from_authorization

```python
def _account_status_from_authorization(auth_status: str) -> PlatformAccountStatus:
    """授权状态 → 账号状态的映射。"""
```

## `L339` _authorization_read

```python
def _authorization_read(account: PlatformAccount) -> PlatformAuthorizationRead:
    """把账号的授权信息读成 PlatformAuthorizationRead。"""
```

## `L359` _authorization_url

```python
def _authorization_url(account: PlatformAccount, authorization: dict) -> str | None:
    """按账号拼授权跳转 URL（有 redirect_uri 才拼）。"""
```

## `L368` _authorization_next_action

```python
def _authorization_next_action(auth_status: str) -> str:
    """根据授权状态给下一步操作提示文案。"""
```
