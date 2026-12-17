"""火山引擎即梦（Jimeng）文生视频最小跑通脚本。

在 api 目录下直接跑：
    .venv\\Scripts\\python test.py
    .venv\\Scripts\\python test.py --duration 5 --size 1280*720

签名与参数换算全部复用 app/services 里的项目代码（parse_access_key_pair、
signed_json_headers、_duration_to_frames、_aspect_ratio_from_size 等），这里只多包一层
HTTP 调用，目的是把状态码和原始响应体完整打出来，不吞错误。
"""

from __future__ import annotations

import argparse
import json
import time
from datetime import datetime
from typing import Any

import httpx

from app.core.config import API_DIR, Settings
from app.services.video_generation import (
    VideoGenerationError,
    _aspect_ratio_from_size,
    _download_generated_video,
    _duration_to_frames,
    _extract_jimeng_task_id,
    _extract_jimeng_video_url,
    _jimeng_status,
)
from app.services.volcengine import parse_access_key_pair, signed_json_headers

DEFAULT_PROMPT = "一只橘猫在午后窗台上伸懒腰，阳光斜照，镜头缓慢推近，写实质感"


class JimengHttpError(RuntimeError):
    """带上 HTTP 状态码与响应体原文的调用错误。"""


class JimengApiError(RuntimeError):
    """接口返回了业务错误码。"""


def ts() -> str:
    return datetime.now().strftime("%H:%M:%S")


def log(message: str) -> None:
    print(f"[{ts()}] {message}", flush=True)


def describe_key(value: str | None) -> str:
    if not value:
        return "未填"
    if ":" not in value:
        return f"已填但不含冒号（长度 {len(value)}）"
    access_key, secret_key = value.split(":", 1)
    return f"已填，格式 AK:SK（AK {len(access_key)} 字符，SK {len(secret_key)} 字符）"


class JimengClient:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.base_url = (settings.video_base_url or "https://visual.volcengineapi.com").rstrip("/")
        self.access_key, self.secret_key = parse_access_key_pair(settings.video_api_key or "")

    def post(self, action: str, payload: dict[str, Any], timeout: int) -> dict[str, Any]:
        query = {"Action": action, "Version": "2022-08-31"}
        body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        headers = signed_json_headers(
            access_key=self.access_key,
            secret_key=self.secret_key,
            method="POST",
            url=self.base_url,
            query=query,
            body=body,
        )
        with httpx.Client(timeout=timeout) as client:
            response = client.post(self.base_url, params=query, content=body, headers=headers)
        text = response.text
        if response.status_code >= 400:
            raise JimengHttpError(f"HTTP {response.status_code} {response.reason_phrase} | {text[:2000]}")
        try:
            data = response.json()
        except ValueError as exc:
            raise JimengHttpError(f"HTTP {response.status_code} 响应不是 JSON | {text[:2000]}") from exc
        code = data.get("code") if isinstance(data, dict) else None
        if code is None:
            code = data.get("Code") if isinstance(data, dict) else None
        if code not in {None, 0, 10000, "0", "10000"}:
            raise JimengApiError(f"HTTP {response.status_code} | {json.dumps(data, ensure_ascii=False)[:2000]}")
        log(f"{action} 响应：HTTP {response.status_code}")
        return data

    def build_payload(self, prompt: str) -> dict[str, Any]:
        return {
            "req_key": self.settings.video_model,
            "prompt": prompt,
            "seed": -1,
            "frames": _duration_to_frames(self.settings.video_duration),
            "aspect_ratio": _aspect_ratio_from_size(self.settings.video_size),
        }

    def submit(self, prompt: str) -> str:
        payload = self.build_payload(prompt)
        log(
            "提交任务：req_key=%s frames=%s aspect_ratio=%s"
            % (payload["req_key"], payload["frames"], payload["aspect_ratio"])
        )
        data = self.post("CVSync2AsyncSubmitTask", payload, timeout=120)
        task_id = _extract_jimeng_task_id(data)
        if not task_id:
            raise JimengApiError(f"响应里没有 task_id | {json.dumps(data, ensure_ascii=False)[:2000]}")
        log(f"提交成功，task_id={task_id}")
        return task_id

    def poll(self, task_id: str) -> dict[str, Any]:
        attempts = max(self.settings.video_poll_max_attempts, 1)
        interval = max(self.settings.video_poll_interval_seconds, 1)
        payload = {"req_key": self.settings.video_model, "task_id": task_id}
        data: dict[str, Any] = {}
        for attempt in range(1, attempts + 1):
            started = time.time()
            data = self.post("CVSync2AsyncGetResult", payload, timeout=30)
            status_value = _jimeng_status(data)
            video_url = _extract_jimeng_video_url(data)
            log(
                "第 %d/%d 轮：status=%s，单轮耗时 %.1fs，video_url=%s"
                % (attempt, attempts, status_value or "(空)", time.time() - started, "已就绪" if video_url else "未就绪")
            )
            if video_url:
                return data
            if status_value in {"failed", "expired", "not_found"}:
                raise JimengApiError(
                    f"任务状态 {status_value} | {json.dumps(data, ensure_ascii=False)[:2000]}"
                )
            if attempt < attempts:
                time.sleep(interval)
        raise JimengApiError(
            f"轮询 {attempts} 轮仍未出结果 | {json.dumps(data, ensure_ascii=False)[:2000]}"
        )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="跑通火山引擎即梦文生视频")
    parser.add_argument("--prompt", default=DEFAULT_PROMPT)
    parser.add_argument("--duration", type=int, default=None, help="覆盖 VIDEO_DURATION（秒）")
    parser.add_argument("--size", default=None, help="覆盖 VIDEO_SIZE，如 1280*720")
    args = parser.parse_args(argv)

    settings = Settings()
    overrides: dict[str, Any] = {}
    if args.duration is not None:
        overrides["video_duration"] = args.duration
    if args.size:
        overrides["video_size"] = args.size
    if overrides:
        settings = settings.model_copy(update=overrides)

    log("配置核对（密钥不外显）")
    print(f"  VIDEO_PROVIDER = {settings.video_provider}")
    print(f"  VIDEO_MODEL    = {settings.video_model}")
    print(f"  VIDEO_BASE_URL = {settings.video_base_url}")
    print(f"  VIDEO_SIZE     = {settings.video_size}")
    print(f"  VIDEO_DURATION = {settings.video_duration}")
    print(f"  VIDEO_API_KEY  = {describe_key(settings.video_api_key)}")
    print(f"  frames         = {_duration_to_frames(settings.video_duration)}")
    print(f"  aspect_ratio   = {_aspect_ratio_from_size(settings.video_size)}")
    print(f"  轮询           = 每 {settings.video_poll_interval_seconds}s，最多 {settings.video_poll_max_attempts} 轮")
    print(f"  prompt         = {args.prompt}", flush=True)
    if settings.video_provider != "jimeng":
        log(f"VIDEO_PROVIDER={settings.video_provider}，不是 jimeng，仍然按火山接口继续尝试")

    client = JimengClient(settings)
    task_id = client.submit(args.prompt)
    data = client.poll(task_id)
    video_url = _extract_jimeng_video_url(data)
    log(f"生成完成，视频 URL：{video_url}")

    log("开始下载视频到 api/uploads/generated-videos/")
    relative = _download_generated_video(video_url, 0)
    path = API_DIR / relative.lstrip("/")
    size = path.stat().st_size
    head = path.read_bytes()[:12]
    is_mp4 = b"ftyp" in head
    log(f"本地文件：{path}")
    log(f"文件大小：{size} 字节，MP4 头部校验：{'是 mp4' if is_mp4 else '不是标准 mp4 头'}")
    if size <= 0:
        raise JimengApiError("下载到的文件大小为 0")
    log("跑通：提交 → 轮询 → 拿到视频 → 本地落盘")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except SystemExit:
        raise
    except KeyboardInterrupt:
        log("已手动中断")
        raise SystemExit(130)
    except (JimengHttpError, JimengApiError, VideoGenerationError) as exc:
        log(f"失败：{type(exc).__name__}: {exc}")
        raise SystemExit(1)
    except Exception as exc:  # noqa: BLE001 - 脚本要把原始异常完整暴露出来
        log(f"失败：{type(exc).__name__}: {exc}")
        raise SystemExit(1)
