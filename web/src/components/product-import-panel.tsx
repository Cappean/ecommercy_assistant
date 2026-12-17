"use client";

import { Loader2, Upload, X } from "lucide-react";
import { useState } from "react";

type ImportRow = {
  row_number: number;
  status: "valid" | "created" | "error" | string;
  errors: string[];
  product_id: number | null;
  product_name: string | null;
  store_name: string | null;
  sku_code?: string | null;
  sku_name?: string | null;
  period_start?: string | null;
  period_end?: string | null;
  record_id?: number | null;
  platform: string | null;
};

type ImportResult = {
  commit: boolean;
  total_rows: number;
  valid_rows: number;
  created_count: number;
  error_count: number;
  rows: ImportRow[];
};

type CsvImportPanelProps = {
  title: string;
  description: string;
  endpoint: string;
  fileLabel: string;
  itemLabel: string;
};

/** 渲染 CsvImportPanel 组件，集中展示CSV导入面板所需的数据、状态和操作入口。 */
export function CsvImportPanel({
  title,
  description,
  endpoint,
  fileLabel,
  itemLabel,
}: CsvImportPanelProps) {
  const [csvText, setCsvText] = useState("");
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 成功/预览结果单独给一条提示，避免提交后界面没变化、用户以为失败而重复点击。
  const [notice, setNotice] = useState<string | null>(null);

  /** 处理处理文件change交互，维护必要状态并把副作用交给受控路由或后端 API。 */
  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // 复位 input.value，让同一文件再次选择时也能触发 onChange。
    event.target.value = "";
    setResult(null);
    setError(null);
    setNotice(null);
    if (!file) {
      setCsvText("");
      return;
    }
    const text = await file.text();
    setCsvText(text);
    // commit=false 只预览不写库，选完文件直接出结果，省掉手动点“预览”。
    await submitImport(false, text);
  }

  /** 处理提交导入交互，维护必要状态并把副作用交给受控路由或后端 API。 */
  async function submitImport(commit: boolean, text = csvText) {
    // 导入中心采用“预览 -> 确认导入”两段式，commit=false 不写库，避免表格错误直接污染数据。
    if (!text.trim()) {
      setError("请先选择商品 CSV 文件。");
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv_text: text, commit }),
      });
      if (!response.ok) {
        throw new Error("导入请求失败");
      }
      // 后端返回逐行结果，前端只展示可导入/错误/已创建状态，不在浏览器端自行修正数据。
      const data = (await response.json()) as ImportResult;
      setResult(data);
      // 提交成功要有明确反馈：写库了说导入条数，没写库就说预览结论。
      setNotice(
        data.commit
          ? `已成功导入 ${data.created_count} 条${itemLabel}，${data.error_count} 行失败。`
          : `预览完成：${data.valid_rows} 行可导入，${data.error_count} 行有错误。`,
      );
    } catch {
      setError(`${itemLabel}导入失败，请确认已登录且账号有编辑权限。`);
    } finally {
      setLoading(false);
    }
  }

  // 导入成功后不再重复铺一遍全量预览：全部成功只留统计数字，有失败时只留失败行。
  let visibleRows: ImportRow[] = result?.rows ?? [];
  if (result?.commit === true) {
    visibleRows = result.error_count > 0 ? result.rows.filter((row) => row.status !== "created") : [];
  }

  return (
    <section className="rounded-md border border-slate-200 bg-white p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => submitImport(false)}
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            重新预览
          </button>
          <button
            type="button"
            onClick={() => submitImport(true)}
            disabled={
              loading || !result || result.valid_rows === 0 || (result.commit === true && result.created_count > 0)
            }
            className="inline-flex h-9 items-center gap-2 rounded-md bg-slate-950 px-3 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            确认导入
          </button>
        </div>
      </div>

      <label className="mt-5 block rounded-md border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center">
        <Upload className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
        <span className="mt-2 block text-sm font-medium text-slate-700">{fileLabel}</span>
        <input type="file" accept=".csv,text/csv" onChange={handleFileChange} className="sr-only" />
      </label>

      {error ? <p className="mt-4 text-sm font-medium text-rose-700">{error}</p> : null}

      {notice ? (
        <div
          role="status"
          className="relative mt-4 rounded-md border border-emerald-200 bg-emerald-50 py-2 pl-3 pr-10 text-sm font-medium text-emerald-700"
        >
          {notice}
          <button
            type="button"
            aria-label="关闭提示"
            // 只收起这条提示，统计数字和失败行保持不动。
            onClick={() => setNotice(null)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-emerald-600 hover:bg-emerald-100 hover:text-emerald-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* 提交成功后只留提示条和失败行，统计数字连外层容器一起不渲染，避免空留白。 */}
      {result && (result.commit !== true || visibleRows.length > 0) ? (
        <div className={result.commit === true ? "mt-4" : "mt-5"}>
          {result.commit === true ? null : (
            <div className="grid gap-3 md:grid-cols-4">
              <ImportMetric label="总行数" value={result.total_rows} />
              <ImportMetric label="有效行" value={result.valid_rows} />
              <ImportMetric label="已创建" value={result.created_count} />
              <ImportMetric label="错误行" value={result.error_count} />
            </div>
          )}
          {visibleRows.length > 0 ? (
            <div className="mt-4 overflow-hidden rounded-md border border-slate-200">
              <div className="hidden grid-cols-[80px_90px_1fr_1fr_1.5fr] bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-500 lg:grid">
                <span>行号</span>
                <span>状态</span>
                <span>{itemLabel}</span>
                <span>关联</span>
                <span>错误</span>
              </div>
              <div className="divide-y divide-slate-200">
                {visibleRows.map((row) => (
                  <div
                    key={row.row_number}
                    className="grid gap-2 px-4 py-3 text-sm lg:grid-cols-[80px_90px_1fr_1fr_1.5fr] lg:items-center"
                  >
                    <span className="text-slate-600">{row.row_number}</span>
                    <span
                      className={
                        row.status === "error" ? "font-medium text-rose-700" : "font-medium text-emerald-700"
                      }
                    >
                      {statusLabel(row.status)}
                    </span>
                    <span className="text-slate-900">{row.product_name ?? row.sku_name ?? "-"}</span>
                    <span className="text-slate-600">{relatedText(row)}</span>
                    <span className="text-slate-600">{row.errors.length > 0 ? row.errors.join("；") : "-"}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/** 渲染 ProductImportPanel 组件，集中展示商品导入面板所需的数据、状态和操作入口。 */
export function ProductImportPanel() {
  return (
    <CsvImportPanel
      title="商品 CSV 导入"
      description="先预览字段和错误行，确认后只导入有效商品行。"
      endpoint="/imports/products"
      fileLabel="选择商品 CSV 文件"
      itemLabel="商品"
    />
  );
}

/** 渲染 SkuInventoryImportPanel 组件，集中展示SKU库存导入面板所需的数据、状态和操作入口。 */
export function SkuInventoryImportPanel() {
  return (
    <CsvImportPanel
      title="SKU 库存 CSV 导入"
      description="按商品名称匹配已有商品，导入 SKU、初始库存、预警线和仓位。"
      endpoint="/imports/sku-inventory"
      fileLabel="选择 SKU 库存 CSV 文件"
      itemLabel="SKU"
    />
  );
}

/** 渲染 PerformanceImportCenterPanel 组件，集中展示经营数据导入中心面板所需的数据、状态和操作入口。 */
export function PerformanceImportCenterPanel() {
  return (
    <CsvImportPanel
      title="经营数据 CSV 导入"
      description="按商品名称或平台商品 ID 匹配商品，预览后导入曝光、点击、成交、花费和成交额。"
      endpoint="/imports/performance-records"
      fileLabel="选择经营数据 CSV 文件"
      itemLabel="经营数据"
    />
  );
}

/** 渲染 ImportMetric 组件，集中展示导入指标所需的数据、状态和操作入口。 */
function ImportMetric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-slate-950">{value}</p>
    </div>
  );
}

/** 把状态状态映射为中文显示文本，保持页面口径一致。 */
function statusLabel(status: string): string {
  if (status === "valid") {
    return "可导入";
  }
  if (status === "created") {
    return "已创建";
  }
  if (status === "error") {
    return "错误";
  }
  return status;
}

/** 关联文本，封装当前页面重复使用的转换或展示规则，并统一处理空值边界。 */
function relatedText(row: ImportRow): string {
  if (row.store_name) {
    return row.store_name;
  }
  if (row.sku_code) {
    return row.sku_code;
  }
  if (row.period_start) {
    return `${row.period_start} 至 ${row.period_end ?? row.period_start}`;
  }
  if (row.record_id) {
    return `记录 #${row.record_id}`;
  }
  return "-";
}
