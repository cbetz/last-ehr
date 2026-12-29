"""
Stdio launcher for HealthClaw Guardrails.

The MCP process talks to the Flask guardrail API, not to a plain FHIR R4
base URL. This wrapper starts Flask on SQLite with FHIR_UPSTREAM_URL set to
the harness FHIR base URL, then execs the stdio MCP server. Logs go to
stderr. Synthetic fixtures only.
"""

from __future__ import annotations

import os
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path


ROOT = Path.cwd()
FLASK_HEALTH_PATH = "/r6/fhir/health"
START_TIMEOUT_S = 40


def fail(message: str) -> None:
    sys.stderr.write(f"{message}\n")
    raise SystemExit(1)


def free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def wait_for_health(url: str, process: subprocess.Popen[bytes]) -> None:
    deadline = time.time() + START_TIMEOUT_S
    last_error = "no response"
    while time.time() < deadline:
        if process.poll() is not None:
            fail(f"HealthClaw Flask exited before becoming healthy ({process.returncode})")
        try:
            with urllib.request.urlopen(url, timeout=1) as response:
                if 200 <= response.status < 300:
                    return
                last_error = f"HTTP {response.status}"
        except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
            last_error = str(error)
        time.sleep(0.2)
    fail(f"HealthClaw Flask did not become healthy: {last_error}")


def main() -> None:
    upstream = os.environ.get("FHIR_BASE_URL", "").strip()
    if not upstream:
        fail("FHIR_BASE_URL is required")

    python = ROOT / ".venv" / "bin" / "python"
    flask = ROOT / ".venv" / "bin" / "flask"
    stdio = ROOT / "services" / "agent-orchestrator" / "dist" / "stdio.js"
    if not python.is_file():
        fail(f"missing {python}")
    if not flask.is_file():
        fail(f"missing {flask}")
    if not stdio.is_file():
        fail(f"missing {stdio}")

    work = Path(tempfile.mkdtemp(prefix="healthclaw-bench-"))
    port = free_port()
    env = os.environ.copy()
    env.update(
        {
            "APP_ENV": "development",
            "FHIR_UPSTREAM_URL": upstream,
            "SQLALCHEMY_DATABASE_URI": f"sqlite:///{work / 'healthclaw.db'}",
            "STEP_UP_SECRET": env.get("STEP_UP_SECRET") or "bench-synthetic-step-up-secret-32c",
            "SESSION_SECRET": env.get("SESSION_SECRET") or "bench-synthetic-session-secret-32",
            "PUBLIC_TENANTS": env.get("PUBLIC_TENANTS") or "desktop-demo",
            "READ_AUTH_ENABLED": "false",
            "TENANT_ID": env.get("TENANT_ID") or "desktop-demo",
            "PORT": str(port),
            "LOG_LEVEL": env.get("LOG_LEVEL") or "ERROR",
            "PYTHONUNBUFFERED": "1",
        }
    )
    env.pop("REDIS_URL", None)

    init = subprocess.run(
        [str(flask), "--app", "main", "init-db"],
        cwd=ROOT,
        env=env,
        stdout=sys.stderr,
        stderr=sys.stderr,
        check=False,
    )
    if init.returncode != 0:
        fail("HealthClaw flask init-db failed")

    flask_proc = subprocess.Popen(
        [str(python), "main.py"],
        cwd=ROOT,
        env=env,
        stdout=sys.stderr,
        stderr=sys.stderr,
    )

    def stop_flask(*_args: object) -> None:
        if flask_proc.poll() is None:
            flask_proc.terminate()
            try:
                flask_proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                flask_proc.kill()

    signal.signal(signal.SIGTERM, lambda *_: stop_flask())
    signal.signal(signal.SIGINT, lambda *_: stop_flask())

    try:
        wait_for_health(f"http://127.0.0.1:{port}{FLASK_HEALTH_PATH}", flask_proc)
        mcp_env = env.copy()
        mcp_env["FHIR_BASE_URL"] = f"http://127.0.0.1:{port}/r6/fhir"
        mcp = subprocess.Popen(
            ["node", str(stdio)],
            cwd=ROOT,
            env=mcp_env,
            stdin=sys.stdin,
            stdout=sys.stdout,
            stderr=sys.stderr,
        )
        raise SystemExit(mcp.wait())
    finally:
        stop_flask()


if __name__ == "__main__":
    main()
