# promotion_links.py

## import

```python
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import RedirectResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import PromotionLink, PromotionLinkClick
```

## 模块级定义

```python
router = APIRouter(prefix="/links", tags=["promotion-links"])

SessionDep = Annotated[Session, Depends(get_db)]
```

短链跳转：不挂 /api/v1 前缀，路径是 `/api/v1/links/r/{short_code}`。

---

## `L17` redirect_short_link

```python
@router.get("/r/{short_code}", status_code=status.HTTP_307_TEMPORARY_REDIRECT)
def redirect_short_link(short_code: str, request: Request, db: SessionDep) -> RedirectResponse:
    """GET /r/{short_code}：查短链 → 记一条 PromotionLinkClick（只存 referer / UA 摘要）→ 307 跳转到目标 URL。"""
```
