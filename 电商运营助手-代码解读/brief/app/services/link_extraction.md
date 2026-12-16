# link_extraction.py

## import

```python
import ipaddress
import re
import socket
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from html import unescape
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse

import httpx
```

---

## `L13` LinkExtractionError

```python
class LinkExtractionError(RuntimeError):
    """抓取 / 解析公开链接失败时抛。"""
    pass
```

## `L18` LinkProfile

```python
@dataclass
class LinkProfile:
    """解析出来的竞品资料，统一结构往外传。"""
    name: str
    title: str | None
    price: Decimal | None
    sales_hint: str | None
    main_image: str | None
    selling_points: list[str]

    def model_payload(self) -> dict:
        """转成 dict（name/title/price/sales_hint/main_image/selling_points 等键）。"""
```

## `L39` PlatformExtractionAdapter

```python
@dataclass(frozen=True)
class PlatformExtractionAdapter:
    """平台适配器：按域名关键词判断是否适用，并清洗标题、提取主图。"""
    name: str
    host_keywords: tuple[str, ...]
    title_separators: tuple[str, ...]
    image_meta_keys: tuple[str, ...] = ("og:image", "twitter:image")

    def matches(self, page_url: str) -> bool:
        """域名里包含本人 host_keywords 就匹配。"""
    def clean_title(self, raw_title: str | None) -> str | None:
        """清洗 raw title（去后缀/空白）。"""
    def main_image(self, parser: "ProductPageParser", page_url: str) -> str | None:
        """从页面解析器取首图或 og:image。"""
PLATFORM_ADAPTERS = (
    PlatformExtractionAdapter(
        name="douyin",
        host_keywords=("douyin.com", "jinritemai.com"),
        title_separators=(" - 抖音", "_抖音", "| 抖音"),
    ),
    PlatformExtractionAdapter(
        name="taobao",
        host_keywords=("taobao.com", "tmall.com"),
        title_separators=("-淘宝网", "-天猫", "_淘宝", "_天猫"),
    ),
    PlatformExtractionAdapter(
        name="pinduoduo",
        host_keywords=("yangkeduo.com", "pinduoduo.com"),
        title_separators=("-拼多多", "_拼多多"),
    ),
    PlatformExtractionAdapter(
        name="amazon",
        host_keywords=("amazon.",),
        title_separators=(": Amazon", " | Amazon"),
    ),
)

DEFAULT_ADAPTER = PlatformExtractionAdapter(
    name="generic",
    host_keywords=(),
    title_separators=("-", "_", "|", "—"),
)
```

## `L102` ProductPageParser

```python
class ProductPageParser(HTMLParser):
    """HTMLParser 子类：从页面里抠 title / meta / 价格 / 卖点等字段。"""
    def __init__(self) -> None:
        """初始化解析器状态。"""
    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        """开始标签：收集 meta（og:title / og:image）、title 等。"""
    def handle_endtag(self, tag: str) -> None:
        """结束标签处理。"""
    def handle_data(self, data: str) -> None:
        """文本节点处理。"""
SELLING_POINT_KEYWORDS = [
    "便携",
    "控油",
    "不粘",
    "不掉色",
    "不脱妆",
    "不拔干",
    "不闷痘",
    "不假白",
    "不结块",
    "不卡粉",
    "买一送一",
    "低脂",
    "低糖",
    "保湿",
    "修护",
    "免洗",
    "冰感",
    "净肤",
    "加量",
    "包邮",
    "去屑",
    "大容量",
    "大规格",
    "天然",
    "官方",
    "小巧",
    "平价",
    "强韧",
    "快干",
    "抗皱",
    "持久",
    "持妆",
    "控温",
    "敏感肌",
    "无糖",
    "正品",
    "温和",
    "清爽",
    "滋润",
    "爆款",
    "轻薄",
    "速干",
    "防晒",
    "高颜值",
]

PRICE_PATTERNS = [
    re.compile(r"[¥￥]\s*([0-9]+(?:\.[0-9]{1,2})?)"),
    re.compile(r'"(?:salePrice|price|currentPrice)"\s*:\s*"?([0-9]+(?:\.[0-9]{1,2})?)"?'),
    re.compile(r"(?:到手价|券后价|秒杀价|活动价|售价|价格)\s*[:：]?\s*([0-9]+(?:\.[0-9]{1,2})?)"),
]

SALES_HINT_PATTERN = re.compile(
    r"((?:月销|已售|销量|售出|累计评价|评价)\s*[:：]?\s*[0-9,.万wW+＋]+)",
)
```

## `L195` fetch_competitor_profile

```python
def fetch_competitor_profile(url: str) -> LinkProfile:
    """完整抓取流程：校验 URL（SSRF 拦截）→ httpx GET 公开页面 → 解析。只带普通 UA，不带 Cookie。"""
```

## `L225` extract_competitor_profile

```python
def extract_competitor_profile(html: str, page_url: str) -> LinkProfile:
    """从 HTML 文本解析出 LinkProfile（限制只看头部和首屏文本）。"""
```

## `L259` _validate_public_url

```python
def _validate_public_url(url: str) -> None:
    """URL 白名单校验：仅 http/https，解析主机名并拒绝内网 / 保留段。"""
```

## `L282` _is_blocked_address

```python
def _is_blocked_address(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    """IP 是否在 blocked_networks 或组播/保留地址。"""
```

## `L299` _adapter_for_url

```python
def _adapter_for_url(page_url: str) -> PlatformExtractionAdapter:
    """按域名挑对应平台 adapter；无匹配用 DEFAULT_ADAPTER。"""
```

## `L308` _product_name

```python
def _product_name(title: str | None, page_url: str) -> str:
```

## `L320` _extract_price

```python
def _extract_price(text: str) -> Decimal | None:
    """取产品名：首页 title 清洗后截 80 字，否则用域名拼「竞品」。"""
```

## `L334` _extract_sales_hint

```python
def _extract_sales_hint(text: str) -> str | None:
    """从文本和 meta 里正则抽价格，Decimal 两位。"""
```

## `L342` _extract_selling_points

```python
def _extract_selling_points(text: str) -> list[str]:
    """从文本抽销量提示字样。"""
```

## `L354` _absolute_url

```python
def _absolute_url(value: str | None, page_url: str) -> str | None:
    """把相对 URL 用 urljoin 补成绝对地址。"""
```

## `L361` _strip_html

```python
def _strip_html(html: str) -> str:
    """去 HTML 标签只留文本。"""
```

## `L368` _clean_text

```python
def _clean_text(value: str | None) -> str | None:
    """合并空白并返回，空则 None。"""
```

---

## 谁在用它

| 模块 | 导入的符号 |
|---|---|
| `app.api.routes.products` | `LinkExtractionError`, `fetch_competitor_profile` |
| `app.services.competitor_monitoring` | `LinkExtractionError`, `fetch_competitor_profile` |
| `app.services.public_link_parse_tasks` | `LinkExtractionError`, `fetch_competitor_profile` |
