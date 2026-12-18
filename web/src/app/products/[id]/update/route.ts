import { redirect } from "next/navigation";
import { z } from "zod";

import { API_BASE_URL } from "@/lib/api";
import { authHeaders } from "@/lib/session";

// 只校验、不改写：金额必须是纯数字且最多两位小数，链接必须自带 http(s)://。
const amountPattern = /^\d+(\.\d{1,2})?$/;
const urlPrefixPattern = /^https?:\/\//i;

// 后端 422 的 loc 只有字段名，这里映射成界面上用户看得到的标签。
const fieldLabels: Record<string, string> = {
  name: "商品名称",
  platform: "平台",
  category: "类目",
  price: "售价",
  cost: "成本",
  target_audience: "目标人群",
  selling_points: "卖点",
  product_url: "商品链接",
};

const productUpdateSchema = z.object({
  name: z.string().min(1, "商品名称请填写"),
  platform: z.enum(["douyin", "taobao", "tmall", "pinduoduo", "jd", "tiktok_shop", "amazon", "other"]),
  category: z.string().optional(),
  price: z
    .string()
    .optional()
    .refine(isEmptyOrAmount, "售价只能填数字，最多两位小数，例如 199 或 199.00（不要带 ¥ 或逗号）"),
  cost: z
    .string()
    .optional()
    .refine(isEmptyOrAmount, "成本只能填数字，最多两位小数，例如 199 或 199.00（不要带 ¥ 或逗号）"),
  target_audience: z.string().optional(),
  selling_points: z.string().optional(),
  product_url: z
    .string()
    .optional()
    .refine(isEmptyOrHttpUrl, "商品链接需以 http:// 或 https:// 开头，例如 https://item.jd.com/1000.html"),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

/** 处理商品/更新请求：校验表单、抓出后端 422 的原因，再按结果重定向回详情页。 */
export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const formData = await request.formData();
  const parsed = productUpdateSchema.safeParse(Object.fromEntries(formData.entries()));

  // 表单没到后端就被拦下时，同样把中文原因带回页面，避免用户只看到页面刷新。
  if (!parsed.success) {
    return redirectToProduct(id, { status: "failed", reason: formatZodIssues(parsed.error) });
  }

  const values = parsed.data;
  const response = await fetch(`${API_BASE_URL}/api/v1/products/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...(await authHeaders()),
    },
    body: JSON.stringify({
      name: values.name,
      platform: values.platform,
      category: emptyToNull(values.category),
      price: emptyToNull(values.price),
      cost: emptyToNull(values.cost),
      target_audience: emptyToNull(values.target_audience),
      selling_points: formLines(values.selling_points),
      product_url: emptyToNull(values.product_url),
    }),
  });

  if (!response.ok) {
    // 先把 detail 读成一句中文，再 redirect；redirect 会抛 NEXT_REDIRECT，不能包进 try/catch。
    const reason = await readFailureReason(response);
    return redirectToProduct(id, { status: "failed", reason });
  }

  return redirectToProduct(id, { status: "saved" });
}

/** 带上表单状态与失败原因跳回详情页，保持原有 tab、product 参数不变。 */
function redirectToProduct(id: string, params: { status: "failed" | "saved"; reason?: string }): never {
  const search = new URLSearchParams({ tab: "overview", product: params.status });
  if (params.reason) {
    search.set("reason", params.reason);
  }
  redirect(`/products/${id}?${search.toString()}`);
}

/** 把 zod 的问题拼成「校验未通过：…」；自定义 message 已是中文，兜底按字段标签生成。 */
function formatZodIssues(error: z.ZodError): string {
  const messages = error.issues.map((issue) => {
    if (/[\u4e00-\u9fa5]/.test(issue.message)) {
      return issue.message;
    }
    return `${fieldLabel(issue.path[issue.path.length - 1])}填写不合法`;
  });
  const unique = Array.from(new Set(messages)).slice(0, 3);
  return `校验未通过：${unique.length > 0 ? unique.join("；") : "填写内容不合法，请检查后重试"}`;
}

/** 读取后端错误响应体，把 FastAPI 的 detail 转成「保存失败：…」这样的中文原因。 */
async function readFailureReason(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as { detail?: unknown };
    const detail = payload?.detail;
    if (typeof detail === "string" && detail.trim()) {
      return `保存失败：${detail.trim()}`;
    }
    if (Array.isArray(detail)) {
      const reasons = detail.map((issue) => describeBackendIssue(issue)).filter(Boolean);
      const unique = Array.from(new Set(reasons)).slice(0, 3);
      if (unique.length > 0) {
        return `保存失败：${unique.join("；")}`;
      }
    }
  } catch {
    // 响应体不是 JSON 时落到下面的通用文案。
  }
  return "保存失败，请检查填写内容后重试";
}

/** 把单条 FastAPI 校验错误翻译成「标签＋原因」。 */
function describeBackendIssue(issue: unknown): string {
  if (!issue || typeof issue !== "object") {
    return "";
  }
  const { loc, type } = issue as { loc?: (string | number)[]; type?: string };
  const field = Array.isArray(loc) ? loc[loc.length - 1] : undefined;
  const label = fieldLabel(field);
  const kind = typeof type === "string" ? type : "";

  if (kind.startsWith("url")) {
    return `${label}格式不正确，需带 http:// 或 https://`;
  }
  if (kind.includes("decimal") || kind.includes("float") || kind.includes("int") || kind === "greater_than_equal") {
    return `${label}请输入有效数字（不能为负）`;
  }
  if (kind.includes("too_short") || kind === "missing" || kind === "string_type") {
    return `${label}不能为空`;
  }
  return `${label}填写内容不合法`;
}

/** 字段名到界面标签；loc 里拿到空值时给一个不会读起来别扭的兜底。 */
function fieldLabel(field: unknown): string {
  if (field === undefined || field === null || field === "") {
    return "表单";
  }
  return fieldLabels[String(field)] ?? String(field);
}

/** 金额只校验不改值：留空放行，非空必须是纯数字且最多两位小数。 */
function isEmptyOrAmount(value?: string): boolean {
  return !value || amountPattern.test(value);
}

/** 链接只校验不改值：留空放行，非空必须自带 http(s):// 且能解析成绝对地址。 */
function isEmptyOrHttpUrl(value?: string): boolean {
  if (!value) {
    return true;
  }
  if (!urlPrefixPattern.test(value)) {
    return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** 空状态到null，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
function emptyToNull(value?: string): string | null {
  return value && value.trim() ? value.trim() : null;
}

/** 表单lines，把不可信表单或 JSON 值转换为页面逻辑可安全使用的类型。 */
function formLines(value?: string): string[] {
  return (value ?? "")
    .split(/[,，\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}
