# promotion_links.py

## import

```python
from secrets import token_urlsafe
from urllib.parse import parse_qsl, quote, urlencode, urlparse, urlunparse

from app.models import Product
```

纯标准库：secrets.token_urlsafe 生成短码，urllib.parse 拼 UTM 参数。

---

## `L7` build_promotion_link_payloads

```python
def build_promotion_link_payloads(product: Product) -> list[dict[str, str | None]]:
    """默认产出 3 条承接入口（商品承接页 / 短视频投放链接 / 主图测试链接）；product_url 为空时退到平台搜索页并改写首条 note。"""
```

## `L45` enrich_tracking_fields

```python
def enrich_tracking_fields(
    payload: dict[str, str | None],
    *,
    product_id: int,
    short_code: str | None = None,
    tracking_code: str | None = None,
) -> dict[str, str | None]:
    """给 payload 补 tracking_code / short_code / tracking_url 三个字段；tracking_code 没传就按 product_id + campaign 生成。"""
```

## `L72` make_short_code

```python
def make_short_code() -> str:
    """token_urlsafe(6) 去掉 -_ 后取前 8 位。"""
```

## `L77` make_tracking_code

```python
def make_tracking_code(product_id: int, campaign: str) -> str:
    """格式 p{product_id}-{campaign}-{随机 8 位}。"""
```

## `L82` _platform_search_url

```python
def _platform_search_url(product: Product) -> str:
    """没有 product_url 时的兜底：按 platform 拼各平台搜索页（淘宝/天猫/亚马逊/TikTok/拼多多），其余按抖音。"""
```

## `L100` _campaign_from_payload

```python
def _campaign_from_payload(payload: dict[str, str | None]) -> str:
    """campaign 优先取 URL 里已有的 utm_campaign，其次 scenario / label，最后回退 general；统一 slug 化。"""
```

## `L110` _slug

```python
def _slug(value: str) -> str:
    """只保留 ASCII 字母数字，其它字符折成单下划线、去掉首尾 _；空串回退 general。"""
```

## `L125` _with_tracking

```python
def _with_tracking(
    url: str,
    campaign: str,
    *,
    tracking_code: str | None = None,
    content: str | None = None,
    medium: str = "ai_ops",
) -> str:
    """在 URL 原有 query 上叠加 utm_source / medium / campaign（可选 utm_content 与 eo_tracking_code），不覆盖商家已有参数。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.agents.tool_gateway` | `build_promotion_link_payloads` |
| `app.api.routes.products` | `build_promotion_link_payloads`, `enrich_tracking_fields`, `make_short_code` |
