#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
===================================
项目启动器
===================================

启动 FastAPI 后端服务，服务就绪后自动用默认浏览器打开 Web 页面。

属于一键启动入口，对应仓库根目录的 `启动.bat`：
  1. 以后台子进程方式运行 `python main.py --serve-only`
  2. 轮询 `/api/health` 确认服务就绪
  3. 用默认浏览器打开页面
  4. 子进程与启动器绑定，Ctrl+C 退出时一并停止服务

用法:
  python scripts/launch.py

可通过环境变量自定义主机和端口（优先级从高到低）:
  LAUNCH_HOST / LAUNCH_PORT
  WEBUI_HOST / WEBUI_PORT
  API_HOST  / API_PORT
默认 host=127.0.0.1 port=8000
"""

from __future__ import annotations

import os
import socket
import subprocess
import sys
import time
import webbrowser
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

PROJECT_ROOT = Path(__file__).resolve().parent.parent
MAIN_ENTRY = PROJECT_ROOT / "main.py"

DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8000
HEALTH_PATH = "/api/health"
STARTUP_TIMEOUT = 90  # 首次 import litellm + app 较慢，留足余量
PROBE_INTERVAL = 0.5


def resolve_host_port() -> tuple[str, int]:
    """按优先级解析 host/port，兼容项目既有环境变量约定。"""
    host = (
        os.getenv("LAUNCH_HOST")
        or os.getenv("WEBUI_HOST")
        or os.getenv("API_HOST")
        or DEFAULT_HOST
    )
    port_raw = (
        os.getenv("LAUNCH_PORT")
        or os.getenv("WEBUI_PORT")
        or os.getenv("API_PORT")
        or str(DEFAULT_PORT)
    )
    try:
        port = int(port_raw)
    except ValueError:
        print(f"  端口配置非法({port_raw!r})，回退到默认 {DEFAULT_PORT}", file=sys.stderr)
        port = DEFAULT_PORT
    return host, port


def is_port_open(host: str, port: int) -> bool:
    try:
        with socket.create_connection((host, port), timeout=0.5):
            return True
    except OSError:
        return False


def wait_for_health(
    proc: subprocess.Popen, host: str, port: int, timeout: float
) -> bool:
    """轮询健康检查端点，期间监测子进程是否提前退出。"""
    url = f"http://{host}:{port}{HEALTH_PATH}"
    deadline = time.time() + timeout
    last_err: Exception | None = None
    while time.time() < deadline:
        if proc.poll() is not None:
            print(
                f"  服务进程已退出（退出码 {proc.returncode}），请查看上方日志。",
                file=sys.stderr,
            )
            return False
        try:
            with urlopen(url, timeout=1.5) as resp:
                if resp.status < 500:
                    return True
        except (URLError, ConnectionError, OSError) as exc:
            last_err = exc
        time.sleep(PROBE_INTERVAL)
    if last_err:
        print(f"  健康检查未通过: {last_err}", file=sys.stderr)
    return False


def start_server(host: str, port: int) -> subprocess.Popen:
    cmd = [
        sys.executable,
        str(MAIN_ENTRY),
        "--serve-only",
        "--host",
        host,
        "--port",
        str(port),
    ]
    env = os.environ.copy()
    env.setdefault("PYTHONIOENCODING", "utf-8")
    # 子进程继承当前控制台，uvicorn 日志实时输出
    return subprocess.Popen(cmd, cwd=str(PROJECT_ROOT), env=env)


def stop_server(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    try:
        proc.terminate()
        proc.wait(timeout=5)
    except Exception:  # noqa: BLE001
        try:
            proc.kill()
        except Exception:  # noqa: BLE001
            pass


def open_browser(host: str, port: int) -> None:
    url = f"http://{host}:{port}/"
    try:
        webbrowser.open(url)
        print(f"  已在浏览器打开: {url}")
    except Exception as exc:  # noqa: BLE001
        print(f"  无法自动打开浏览器，请手动访问: {url} ({exc})", file=sys.stderr)


def main() -> int:
    host, port = resolve_host_port()
    url = f"http://{host}:{port}/"

    print("=" * 56)
    print("  Daily Stock Analysis 启动器")
    print("=" * 56)
    print(f"  访问地址: {url}")
    print(f"  API 文档: {url}docs")
    print(f"  按 Ctrl+C 退出并停止服务")
    print("-" * 56)

    if is_port_open(host, port):
        print(f"  端口 {port} 已被占用，请先停止占用进程或更换端口。")
        print(f"  若服务已在运行，可直接访问: {url}")
        return 1

    print("  正在启动后端服务，首次启动可能需要数十秒 ...")
    proc = start_server(host, port)

    try:
        if not wait_for_health(proc, host, port, STARTUP_TIMEOUT):
            print("  服务在限定时间内未就绪，请查看上方日志排查原因。", file=sys.stderr)
            return 1

        print("-" * 56)
        print("  服务已就绪，正在打开浏览器 ...")
        open_browser(host, port)
        print("-" * 56)
        print("  服务正在前台运行，按 Ctrl+C 退出。")
        print("=" * 56)

        proc.wait()
    except KeyboardInterrupt:
        print("\n  收到退出信号，正在停止服务 ...")
    finally:
        stop_server(proc)

    return proc.returncode or 0


if __name__ == "__main__":
    raise SystemExit(main())
