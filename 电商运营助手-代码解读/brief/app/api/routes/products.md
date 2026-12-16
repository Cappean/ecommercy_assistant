# products.py

## import

```python
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.api.routes.auth import require_ad_confirmation_permission, require_edit_permission, require_view_permission
from app.db.session import get_db
from app.models import (
    AdExperiment,
    AdRecommendation,
    Competitor,
    CompetitorMonitor,
    CompetitorMonitorSnapshot,
    CreativePlan,
    CreativePlanType,
    GenerationJob,
    GenerationJobKind,
    GenerationJobStatus,
    GeneratedAsset,
    InventoryMovement,
    PerformanceRecord,
    PlatformProductMapping,
    Product,
    ProductDiagnosis,
    ProductSku,
    PublicLinkParseTask,
    PromotionLink,
    ReviewReport,
    Store,
    User,
)
from app.schemas import (
    AdExperimentCreate,
    AdExperimentDashboardRead,
    AdExperimentRead,
    AdExperimentUpdate,
    AdRecommendationConfirmationUpdate,
    AdRecommendationRead,
    CompetitorCreate,
    CompetitorMonitorCreate,
    CompetitorMonitorRead,
    CompetitorMonitorSnapshotRead,
    CompetitorRead,
    CompetitorUrlImport,
    CreativePlanCreate,
    CreativePlanRead,
    CreativePlanUpdate,
    GeneratedAssetUpdate,
    GenerationJobRead,
    InventoryMovementCreate,
    InventoryMovementRead,
    PerformanceRecordBulkCreate,
    PerformanceRecordCreate,
    PerformanceRecordRead,
    PlatformProductMappingCreate,
    PlatformProductMappingRead,
    PromotionLinkCreate,
    PromotionLinkRead,
    ProductCreate,
    ProductDiagnosisRead,
    ProductDiagnosisUpdate,
    ProductDetail,
    ProductRead,
    ProductSkuCreate,
    ProductSkuDetail,
    ProductSkuUpdate,
    ProductUpdate,
    PublicLinkParseTaskRead,
    ReviewReportCreate,
    ReviewReportRead,
    ReviewReportUpdate,
)
from app.services.ad_experiments import build_ad_experiment_payload
from app.services.ad_experiment_stats import build_ad_experiment_dashboard
from app.services.ad_recommendations import generate_ad_recommendation as build_ad_recommendation
from app.services.competitor_monitoring import next_check_time, run_competitor_monitor
from app.services.creative_plans import generate_main_image_plans, generate_video_script_plans
from app.services.diagnosis import generate_product_diagnosis as build_product_diagnosis
from app.services.generation_jobs import (
    cancel_generation_job_record,
    dispatch_generation_job,
    enqueue_generation_job,
    retry_generation_job_record,
)
from app.services.generated_assets import sync_generated_assets_from_creative_plans
from app.services.inventory import InventoryAdjustmentError, adjust_inventory, create_inventory_item_for_sku
from app.services.link_extraction import LinkExtractionError, fetch_competitor_profile
from app.services.promotion_links import (
    build_promotion_link_payloads,
    enrich_tracking_fields,
    make_short_code,
)
from app.services.public_link_parse_tasks import enqueue_competitor_import_task, run_public_link_parse_task
from app.services.review import enrich_performance_metrics, generate_review as build_review_report
```

## 模块级定义

```python
router = APIRouter(prefix="/products", tags=["products"])

SessionDep = Annotated[Session, Depends(get_db)]
```

---

## `L103` get_product_or_404

```python
def get_product_or_404(db: Session, product_id: int) -> Product:
    """按 id 取商品（workspace 过滤），404。"""
```

## `L112` ensure_creative_plan_belongs_to_product

```python
def ensure_creative_plan_belongs_to_product(
    db: Session,
    product_id: int,
    creative_plan_id: int | None,
) -> None:
    """校验创意方案属于该商品。"""
```

## `L131` ensure_promotion_link_belongs_to_product

```python
def ensure_promotion_link_belongs_to_product(
    db: Session,
    product_id: int,
    promotion_link_id: int | None,
) -> None:
    """校验推广链接属于该商品。"""
```

## `L149` ensure_competitor_belongs_to_product

```python
def ensure_competitor_belongs_to_product(
    db: Session,
    product_id: int,
    competitor_id: int,
) -> Competitor:
    """校验竞品属于该商品。"""
```

## `L165` ensure_ad_experiment_belongs_to_product

```python
def ensure_ad_experiment_belongs_to_product(
    db: Session,
    product_id: int,
    ad_experiment_id: int | None,
) -> None:
    """校验投放实验属于该商品。"""
```

## `L183` ensure_generated_asset_belongs_to_product

```python
def ensure_generated_asset_belongs_to_product(
    db: Session,
    product_id: int,
    generated_asset_id: int | None,
) -> None:
    """校验素材属于该商品。"""
```

## `L201` ensure_store_exists

```python
def ensure_store_exists(db: Session, store_id: int | None) -> None:
    """传了 store_id 就校验店铺存在。"""
```

## `L212` get_sku_or_404

```python
def get_sku_or_404(db: Session, product_id: int, sku_id: int) -> ProductSku:
    """按 (product_id, sku_id) 取 SKU，404。"""
```

## `L220` resolve_promotion_tracking_code

```python
def resolve_promotion_tracking_code(
    db: Session,
    product_id: int,
    promotion_tracking_code: str | None,
) -> int | None:
    """解析请求里的推广追踪码（归因用）。"""
```

## `L245` list_products

```python
@router.get("", response_model=list[ProductRead])
def list_products(
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_view_permission)],
    offset: Annotated[int, Query(ge=0)] = 0,
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
) -> list[Product]:
    """GET /products：列商品。"""
```

## `L262` create_product

```python
@router.post("", response_model=ProductRead, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> Product:
    """POST /products：建商品。"""
```

## `L281` get_product

```python
@router.get("/{product_id}", response_model=ProductDetail)
def get_product(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_view_permission)],
) -> Product:
    """GET /products/{id}：商品详情（ProductDetail 聚合全部子表）。"""
```

## `L332` update_product

```python
@router.patch("/{product_id}", response_model=ProductRead)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> Product:
    """PATCH /products/{id}：改商品。"""
```

## `L354` create_product_sku

```python
@router.post(
    "/{product_id}/skus",
    response_model=ProductSkuDetail,
    status_code=status.HTTP_201_CREATED,
)
def create_product_sku(
    product_id: int,
    payload: ProductSkuCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> ProductSku:
    """POST /products/{id}/skus：建 SKU 并初始化库存档案。"""
```

## `L387` update_product_sku

```python
@router.patch(
    "/{product_id}/skus/{sku_id}",
    response_model=ProductSkuDetail,
)
def update_product_sku(
    product_id: int,
    sku_id: int,
    payload: ProductSkuUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> ProductSku:
    """PATCH .../skus/{sku_id}：改 SKU。"""
```

## `L421` create_inventory_movement

```python
@router.post(
    "/{product_id}/skus/{sku_id}/inventory-movements",
    response_model=InventoryMovementRead,
    status_code=status.HTTP_201_CREATED,
)
def create_inventory_movement(
    product_id: int,
    sku_id: int,
    payload: InventoryMovementCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> InventoryMovement:
    """POST .../skus/{sku_id}/inventory-movements：写库存流水（出入库 / 盘点 / 锁定 / 释放）。"""
```

## `L459` create_platform_product_mapping

```python
@router.post(
    "/{product_id}/platform-mappings",
    response_model=PlatformProductMappingRead,
    status_code=status.HTTP_201_CREATED,
)
def create_platform_product_mapping(
    product_id: int,
    payload: PlatformProductMappingCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> PlatformProductMapping:
    """POST .../platform-mappings：建平台商品映射。"""
```

## `L489` create_competitor

```python
@router.post(
    "/{product_id}/competitors",
    response_model=CompetitorRead,
    status_code=status.HTTP_201_CREATED,
)
def create_competitor(
    product_id: int,
    payload: CompetitorCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> Competitor:
    """POST .../competitors：手工建竞品。"""
```

## `L510` import_competitor_from_url

```python
@router.post(
    "/{product_id}/competitors/import-url",
    response_model=CompetitorRead,
    status_code=status.HTTP_201_CREATED,
)
def import_competitor_from_url(
    product_id: int,
    payload: CompetitorUrlImport,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> Competitor:
    """POST .../competitors/import-url：同步抓公开链接并建竞品。"""
```

## `L543` create_competitor_url_import_task

```python
@router.post(
    "/{product_id}/competitors/import-url-tasks",
    response_model=PublicLinkParseTaskRead,
    status_code=status.HTTP_201_CREATED,
)
def create_competitor_url_import_task(
    product_id: int,
    payload: CompetitorUrlImport,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> PublicLinkParseTask:
    """POST .../competitors/import-url-task：只建解析任务（异步）。"""
```

## `L558` run_link_parse_task_now

```python
@router.post(
    "/{product_id}/link-parse-tasks/{task_id}/run",
    response_model=PublicLinkParseTaskRead,
)
def run_link_parse_task_now(
    product_id: int,
    task_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> PublicLinkParseTask:
    """POST .../link-parse-tasks/{task_id}/run：立刻跑一条解析任务。"""
```

## `L578` create_competitor_monitor

```python
@router.post(
    "/{product_id}/competitors/{competitor_id}/monitor",
    response_model=CompetitorMonitorRead,
    status_code=status.HTTP_201_CREATED,
)
def create_competitor_monitor(
    product_id: int,
    competitor_id: int,
    payload: CompetitorMonitorCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> CompetitorMonitor:
    """POST .../competitors/{competitor_id}/monitor：建竞品监控。"""
```

## `L623` run_competitor_monitor_now

```python
@router.post(
    "/{product_id}/competitor-monitors/{monitor_id}/run",
    response_model=CompetitorMonitorSnapshotRead,
    status_code=status.HTTP_201_CREATED,
)
def run_competitor_monitor_now(
    product_id: int,
    monitor_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> CompetitorMonitorSnapshot:
    """POST .../competitor-monitors/{monitor_id}/run：立刻跑一次监控。"""
```

## `L649` create_creative_plan

```python
@router.post(
    "/{product_id}/creative-plans",
    response_model=CreativePlanRead,
    status_code=status.HTTP_201_CREATED,
)
def create_creative_plan(
    product_id: int,
    payload: CreativePlanCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> CreativePlan:
    """POST .../creative-plans：建创意方案。"""
```

## `L669` update_creative_plan

```python
@router.patch(
    "/{product_id}/creative-plans/{creative_plan_id}",
    response_model=CreativePlanRead,
)
def update_creative_plan(
    product_id: int,
    creative_plan_id: int,
    payload: CreativePlanUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> CreativePlan:
    """PATCH .../creative-plans/{plan_id}：改创意方案。"""
```

## `L695` update_generated_asset

```python
@router.patch(
    "/{product_id}/creative-plans/{creative_plan_id}/assets",
    response_model=CreativePlanRead,
)
def update_generated_asset(
    product_id: int,
    creative_plan_id: int,
    payload: GeneratedAssetUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> CreativePlan:
    """PATCH .../generated-assets/{asset_id}：改素材（评分 / 标签 / 状态）。"""
```

## `L759` sync_generated_assets

```python
@router.post(
    "/{product_id}/assets/sync",
    status_code=status.HTTP_200_OK,
)
def sync_generated_assets(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> dict[str, int]:
    """POST .../assets/sync：把内容里的素材同步进素材库。"""
```

## `L776` generate_creative_plan_image

```python
@router.post(
    "/{product_id}/creative-plans/{creative_plan_id}/images/generate",
    response_model=GenerationJobRead,
    status_code=status.HTTP_202_ACCEPTED,
)
def generate_creative_plan_image(
    product_id: int,
    creative_plan_id: int,
    background_tasks: BackgroundTasks,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> GenerationJob:
    """POST .../creative-plans/{plan_id}/images/generate：为方案生成图片。"""
```

## `L810` generate_creative_plan_video

```python
@router.post(
    "/{product_id}/creative-plans/{creative_plan_id}/videos/generate",
    response_model=GenerationJobRead,
    status_code=status.HTTP_202_ACCEPTED,
)
def generate_creative_plan_video(
    product_id: int,
    creative_plan_id: int,
    background_tasks: BackgroundTasks,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> GenerationJob:
    """POST .../creative-plans/{plan_id}/videos/generate：为方案生成视频。"""
```

## `L843` retry_generation_job

```python
@router.post(
    "/{product_id}/generation-jobs/{job_id}/retry",
    response_model=GenerationJobRead,
    status_code=status.HTTP_202_ACCEPTED,
)
def retry_generation_job(
    product_id: int,
    job_id: int,
    background_tasks: BackgroundTasks,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> GenerationJob:
    """POST .../generation-jobs/{job_id}/retry：重试生成任务。"""
```

## `L873` cancel_generation_job

```python
@router.post(
    "/{product_id}/generation-jobs/{job_id}/cancel",
    response_model=GenerationJobRead,
)
def cancel_generation_job(
    product_id: int,
    job_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> GenerationJob:
    """POST .../generation-jobs/{job_id}/cancel：取消生成任务。"""
```

## `L897` generate_main_image_creative_plans

```python
@router.post(
    "/{product_id}/creative-plans/main-images/generate",
    response_model=list[CreativePlanRead],
    status_code=status.HTTP_201_CREATED,
)
def generate_main_image_creative_plans(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> list[CreativePlan]:
    """POST .../creative-plans/main-images/generate：批量生成主图方案。"""
```

## `L942` generate_video_script_creative_plans

```python
@router.post(
    "/{product_id}/creative-plans/video-scripts/generate",
    response_model=list[CreativePlanRead],
    status_code=status.HTTP_201_CREATED,
)
def generate_video_script_creative_plans(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> list[CreativePlan]:
    """POST .../creative-plans/video-scripts/generate：批量生成视频脚本方案。"""
```

## `L987` create_performance_record

```python
@router.post(
    "/{product_id}/performance-records",
    response_model=PerformanceRecordRead,
    status_code=status.HTTP_201_CREATED,
)
def create_performance_record(
    product_id: int,
    payload: PerformanceRecordCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> PerformanceRecord:
    """POST .../performance-records：录一条经营数据。"""
```

## `L1020` create_performance_records_bulk

```python
@router.post(
    "/{product_id}/performance-records/bulk",
    response_model=list[PerformanceRecordRead],
    status_code=status.HTTP_201_CREATED,
)
def create_performance_records_bulk(
    product_id: int,
    payload: PerformanceRecordBulkCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> list[PerformanceRecord]:
    """POST .../performance-records/bulk：批量录经营数据。"""
```

## `L1057` create_promotion_link

```python
@router.post(
    "/{product_id}/promotion-links",
    response_model=PromotionLinkRead,
    status_code=status.HTTP_201_CREATED,
)
def create_promotion_link(
    product_id: int,
    payload: PromotionLinkCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> PromotionLink:
    """POST .../promotion-links：建推广链接。"""
```

## `L1086` generate_promotion_links

```python
@router.post(
    "/{product_id}/promotion-links/generate",
    response_model=list[PromotionLinkRead],
    status_code=status.HTTP_201_CREATED,
)
def generate_promotion_links(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> list[PromotionLink]:
    """POST .../promotion-links/generate：按商品生成一组默认推广链接。"""
```

## `L1112` make_unique_short_code

```python
def make_unique_short_code(db: Session) -> str:
    """生成库内唯一的短码（碰撞就重试）。"""
```

## `L1133` generate_ad_recommendation

```python
@router.post(
    "/{product_id}/ad-recommendations/generate",
    response_model=AdRecommendationRead,
    status_code=status.HTTP_201_CREATED,
)
def generate_ad_recommendation(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> AdRecommendation:
    """POST .../ad-recommendations/generate：生成投放建议（LLM / 规则）。"""
```

## `L1166` update_ad_recommendation_confirmation

```python
@router.patch(
    "/{product_id}/ad-recommendations/{recommendation_id}/confirmation",
    response_model=AdRecommendationRead,
)
def update_ad_recommendation_confirmation(
    product_id: int,
    recommendation_id: int,
    payload: AdRecommendationConfirmationUpdate,
    db: SessionDep,
    current_user: Annotated[User, Depends(require_ad_confirmation_permission)],
) -> AdRecommendation:
    """PATCH .../ad-recommendations/{id}/confirmation：人工确认投放建议。"""
```

## `L1195` create_ad_experiment

```python
@router.post(
    "/{product_id}/ad-experiments",
    response_model=AdExperimentRead,
    status_code=status.HTTP_201_CREATED,
)
def create_ad_experiment(
    product_id: int,
    payload: AdExperimentCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> AdExperiment:
    """POST .../ad-experiments：建投放实验。"""
```

## `L1219` generate_ad_experiment

```python
@router.post(
    "/{product_id}/ad-experiments/generate",
    response_model=AdExperimentRead,
    status_code=status.HTTP_201_CREATED,
)
def generate_ad_experiment(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> AdExperiment:
    """POST .../ad-experiments/generate：按商品生成实验计划草案。"""
```

## `L1252` update_ad_experiment

```python
@router.patch(
    "/{product_id}/ad-experiments/{experiment_id}",
    response_model=AdExperimentRead,
)
def update_ad_experiment(
    product_id: int,
    experiment_id: int,
    payload: AdExperimentUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_ad_confirmation_permission)],
) -> AdExperiment:
    """PATCH .../ad-experiments/{id}：改实验状态 / 字段。"""
```

## `L1279` get_ad_experiment_dashboard

```python
@router.get(
    "/{product_id}/ad-experiments/dashboard",
    response_model=AdExperimentDashboardRead,
)
def get_ad_experiment_dashboard(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_view_permission)],
) -> dict:
    """GET .../ad-experiments/dashboard：投放实验看板。"""
```

## `L1307` create_review_report

```python
@router.post(
    "/{product_id}/review-reports",
    response_model=ReviewReportRead,
    status_code=status.HTTP_201_CREATED,
)
def create_review_report(
    product_id: int,
    payload: ReviewReportCreate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> ReviewReport:
    """POST .../review-reports：手工建复盘报告。"""
```

## `L1327` update_review_report

```python
@router.patch(
    "/{product_id}/review-reports/{review_report_id}",
    response_model=ReviewReportRead,
)
def update_review_report(
    product_id: int,
    review_report_id: int,
    payload: ReviewReportUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> ReviewReport:
    """PATCH .../review-reports/{id}：改复盘报告。"""
```

## `L1354` generate_review_report

```python
@router.post(
    "/{product_id}/review-reports/generate",
    response_model=ReviewReportRead,
    status_code=status.HTTP_201_CREATED,
)
def generate_review_report(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> ReviewReport:
    """POST .../review-reports/generate：生成复盘报告（LLM / 规则）。"""
```

## `L1399` generate_product_diagnosis

```python
@router.post(
    "/{product_id}/diagnoses/generate",
    response_model=ProductDiagnosisRead,
    status_code=status.HTTP_201_CREATED,
)
def generate_product_diagnosis(
    product_id: int,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> ProductDiagnosis:
    """POST .../diagnoses/generate：生成商品诊断。"""
```

## `L1428` update_product_diagnosis

```python
@router.patch(
    "/{product_id}/diagnoses/{diagnosis_id}",
    response_model=ProductDiagnosisRead,
)
def update_product_diagnosis(
    product_id: int,
    diagnosis_id: int,
    payload: ProductDiagnosisUpdate,
    db: SessionDep,
    _current_user: Annotated[User, Depends(require_edit_permission)],
) -> ProductDiagnosis:
    """PATCH .../diagnoses/{id}：改诊断结论。"""
```
