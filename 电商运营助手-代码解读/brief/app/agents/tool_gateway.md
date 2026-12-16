# tool_gateway.py

## import

```python
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any, Callable

from sqlalchemy import select

from app.agents.harness import redact_snapshot
from app.agents.policy import AgentPolicyError, authorize_tool
from app.db.session import SessionLocal
from app.models import (
    AgentRunOperation,
    CompetitorMonitor,
    InventoryItem,
    MembershipStatus,
    Product,
    ProductDiagnosis,
    ProductSku,
    Store,
    User,
    UserRole,
    UserStatus,
    Workspace,
    WorkspaceMembership,
    WorkspaceStatus,
)
from app.schemas import StoreInventoryRow
from app.services.ad_recommendations import generate_ad_recommendation
from app.services.creative_plans import generate_main_image_plans, generate_video_script_plans
from app.services.competitor_monitoring import run_competitor_monitor
from app.services.diagnosis import generate_product_diagnosis
from app.services.inventory_advice import generate_inventory_advice
from app.services.promotion_links import build_promotion_link_payloads
from app.services.review import generate_review
from app.services.agent_leases import require_active_lease
```

---

## `L37` ToolApprovalRequired

```python
class ToolApprovalRequired(RuntimeError):
    """工具需要人工审批时抛（带审批信息）。"""
    pass
```

## `L42` ToolExecutionContext

```python
@dataclass(frozen=True)
class ToolExecutionContext:
    """工具执行上下文：run / workspace / 请求人。"""
    workspace_id: int
    user_id: int
    workspace_role: UserRole
    run_id: int
    lease_owner: str | None = None
```

## `L50` ToolGateway

```python
class ToolGateway:
    """工具网关：策略校验 + 幂等操作记录 + 执行受控工具。"""
    def __init__(self, context: ToolExecutionContext) -> None:
        """保存执行上下文。"""
    def execute(
        self,
        *,
        agent_key: str,
        tool_key: str,
        input_payload: dict[str, Any],
    ) -> dict[str, Any] | list[dict[str, Any]]:
        """execute：授权 → 幂等占用 → 调 handler → 落结果；需审批抛 ToolApprovalRequired。"""
    def _record_operation_failure(self, operation_key: str, error: Exception) -> None:
        """记录一次工具调用失败。"""
    def _current_workspace_role(self, db) -> UserRole:
        """查请求人当前 workspace 角色；失去访问抛 AgentPolicyError。"""
    def _execute_tool(self, db, *, tool_key: str, input_payload: dict[str, Any]):
        """按 tool_key 找执行器并运行，结果脱敏。"""
    def _product(self, db, product_id: int) -> Product:
        """按 workspace 范围取 product，越权抛。"""
    def _store(self, db, store_id: int) -> Store:
        """按 workspace 范围取 store，越权抛。"""
    def _creative_plans(self, db, *, product_id: int) -> dict[str, Any]:
        """读商品的创意方案。"""
    def _run_competitor_monitors(
        self,
        db,
        *,
        product_id: int | None,
        store_id: int | None,
    ) -> list[dict[str, Any]]:
        """跑竞品监控（工具）。"""
    def _inventory_advice(self, db, *, store_id: int) -> dict[str, Any]:
        """生成店铺库存建议。"""
    def _inventory_rows(self, db, *, store_id: int) -> list[StoreInventoryRow]:
        """读店铺库存行。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.services.agent_workflows` | `ToolExecutionContext`, `ToolGateway` |
