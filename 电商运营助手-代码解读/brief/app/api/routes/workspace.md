# workspace.py

## import

```python
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.routes.auth import require_edit_permission
from app.db.session import get_db
from app.models import (
    AdExperiment,
    AdRecommendation,
    Competitor,
    CompetitorMonitor,
    CreativePlan,
    CreativePlanStatus,
    CreativePlanType,
    GeneratedAsset,
    GenerationJob,
    GenerationJobEvent,
    GenerationJobKind,
    GenerationJobStatus,
    PerformanceRecord,
    PlatformAccount,
    Platform,
    Product,
    ProductDiagnosis,
    ProductSku,
    PromotionLink,
    ReviewReport,
    Store,
    User,
)
from app.schemas import CompetitorMonitorSchedulerRunResult, DemoWorkspaceRead, GenerationJobTimeoutSweepResult
from app.schemas import ProductImportRequest, ProductImportResult
from app.schemas import PerformanceImportRequest, PerformanceImportResult
from app.schemas import SkuInventoryImportRequest, SkuInventoryImportResult
from app.services.inventory import create_inventory_item_for_sku
from app.services.competitor_monitor_scheduler import run_due_competitor_monitors
from app.services.generation_jobs import mark_stale_running_generation_jobs
from app.services.performance_import import import_performance_records, preview_performance_import
from app.services.product_import import import_products, preview_product_import
from app.services.review import enrich_performance_metrics
from app.services.sku_inventory_import import import_sku_inventory, preview_sku_inventory_import
```

## 模块级定义

```python
router = APIRouter(prefix="/workspace", tags=["workspace"])
SessionDep = Annotated[Session, Depends(get_db)]


PERFORMANCE_TEMPLATE = """product_name,external_product_id,period_start,period_end,impressions,clicks,conversions,spend,revenue,notes
低糖燕麦饼干,demo-oat-cookie,2026-05-01,2026-05-07,12000,420,38,860.00,3420.00,首周冷启动
"""

PRODUCT_TEMPLATE = """store_name,platform,name,category,price,cost,target_audience,selling_points,external_product_id,platform_status
抖音演示店,douyin,低糖燕麦饼干,食品,29.90,12.50,关注控糖和代餐的上班族,"低糖;饱腹;独立包装",demo-oat-cookie,online
"""

SKU_INVENTORY_TEMPLATE = """product_name,sku_code,sku_name,price,cost,initial_quantity,warning_threshold,location,external_sku_id
低糖燕麦饼干,OAT-12,12 包装,29.90,12.50,100,20,A-01,demo-oat-12
"""

FIELD_MAPPING_TEMPLATE = """source_field,target_field,required,description
商品名称,name,yes,商品档案名称
平台,platform,yes,"douyin/taobao/tmall/pinduoduo/jd 等"
售价,price,no,商品或 SKU 售价
曝光,impressions,no,经营数据曝光量
点击,clicks,no,经营数据点击量
成交,conversions,no,经营数据成交数
"""
```

---

## `L75` download_performance_template

```python
@router.get("/templates/performance-records.csv")
def download_performance_template() -> Response:
    """GET /templates/performance-records.csv：经营数据 CSV 模板。"""
```

## `L85` download_product_template

```python
@router.get("/templates/products.csv")
def download_product_template() -> Response:
    """GET /templates/products.csv：商品 CSV 模板。"""
```

## `L91` download_sku_inventory_template

```python
@router.get("/templates/sku-inventory.csv")
def download_sku_inventory_template() -> Response:
    """GET /templates/sku-inventory.csv：SKU 库存 CSV 模板。"""
```

## `L97` download_field_mapping_template

```python
@router.get("/templates/field-mapping.csv")
def download_field_mapping_template() -> Response:
    """GET /templates/field-mapping.csv：字段映射模板。"""
```

## `L102` _csv_response

```python
def _csv_response(content: str, filename: str) -> Response:
    """把 CSV 文本包成带 BOM 的文本响应。"""
```

## `L112` import_product_csv

```python
@router.post("/imports/products", response_model=ProductImportResult)
def import_product_csv(
    payload: ProductImportRequest,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> ProductImportResult:
    """POST /imports/products：商品导入；commit=false 只预览，true 才写库。"""
```

## `L136` import_sku_inventory_csv

```python
@router.post("/imports/sku-inventory", response_model=SkuInventoryImportResult)
def import_sku_inventory_csv(
    payload: SkuInventoryImportRequest,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> SkuInventoryImportResult:
    """POST /imports/sku-inventory：SKU 库存导入（同样两段式）。"""
```

## `L160` import_performance_csv

```python
@router.post("/imports/performance-records", response_model=PerformanceImportResult)
def import_performance_csv(
    payload: PerformanceImportRequest,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> PerformanceImportResult:
    """POST /imports/performance-records：经营数据导入。"""
```

## `L188` create_demo_workspace

```python
@router.post(
    "/demo-data",
    response_model=DemoWorkspaceRead,
    status_code=status.HTTP_201_CREATED,
)
def create_demo_workspace(
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> DemoWorkspaceRead:
    """POST 演示数据：往当前 workspace 生成一套演示店铺 / 商品。"""
```

## `L477` run_due_competitor_monitor_tasks

```python
@router.post("/competitor-monitors/run-due", response_model=CompetitorMonitorSchedulerRunResult)
def run_due_competitor_monitor_tasks(
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
    limit: int = Query(default=20, ge=1, le=100),
) -> CompetitorMonitorSchedulerRunResult:
    """POST /competitor-monitors/run-due：跑到期竞品监控。"""
```

## `L488` sweep_generation_job_timeouts

```python
@router.post("/generation-jobs/sweep-timeouts", response_model=GenerationJobTimeoutSweepResult)
def sweep_generation_job_timeouts(
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
    timeout_minutes: int = Query(default=30, ge=1, le=1440),
) -> GenerationJobTimeoutSweepResult:
    """POST /generation-jobs/sweep-timeouts：回收超时的生成任务。"""
```

## `L499` create_inventory_item_lock

```python
def create_inventory_item_lock(db: Session, item, locked_quantity: int) -> None:
    """给库存项加锁定的辅助函数。"""
```
