# __init__.py

空文件（1 行）。`app/` 是后端 Python 包根，`uvicorn app.main:app` 从它开始找 `main`；下面的 `api/`、`core/`、`db/`、`agents/`、`services/`、`worker/` 各自也有一个 `__init__.py` 声明包边界。
