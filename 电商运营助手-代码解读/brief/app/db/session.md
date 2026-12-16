# session.py

## import

```python
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
```

```python
settings = get_settings()
```

模块级就取一次配置，配置的解析走 `api/.env`。

## `L11` engine

```python
engine = create_engine(
    settings.database_url,
    pool_pre_ping=True,
    pool_recycle=3600,
)
```

`pool_pre_ping` 让每次取连接前先探一次，避免 MySQL 空闲断开后拿到死连接；`pool_recycle=3600` 强制连接最多活 1 小时。

## `L17` SessionLocal

```python
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
```

`autocommit=False`、`autoflush=False`：写操作要显式 `commit()`，查库不会顺手把未提交的改动刷进去。

## `L20` get_db

```python
def get_db() -> Generator[Session, None, None]:
```

FastAPI 的依赖项：每个请求开一个 Session，`yield` 给路由用，`finally` 里关掉——请求中途抛异常也会关。

## 谁在用它

| 模块 | 用法 |
|---|---|
| `app/api/routes/*.py`、`app/services/*.py` 等 17 个模块 | 通过 `Depends(get_db)` 或直接 import 拿 Session |
| `scripts/bootstrap_user.py` | 直接用 `SessionLocal()` 建首个账号 |
