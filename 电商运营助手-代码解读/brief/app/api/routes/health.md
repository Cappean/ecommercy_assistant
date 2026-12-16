# health.py

## import

```python
from fastapi import APIRouter
```

## 模块级定义

```python
router = APIRouter(tags=["health"])
```

---

## `L7` health_check

```python
@router.get("/health")
def health_check() -> dict[str, str]:
    """健康检查，固定返回 {"status": "ok"}；不带 /api/v1 前缀。"""
```
