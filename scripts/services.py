#!/usr/bin/env python3
"""
Service management for SuperMon (backend, frontend, and MCP servers).
"""

import os
import sys
import subprocess
import time
from typing import Dict, List, Optional, Tuple

from scripts.utils import (
    print_status, print_success, print_warning, print_error,
    run_command, run_background_process, check_process_running,
    stop_process, get_project_root, get_run_dir, get_data_dir,
    get_logs_dir, is_port_open, wait_for_port, read_log_tail,
    check_docker, COLORS
)


def start_backend(dev_mode: bool = False) -> bool:
    """Start the backend server."""
    print_status("Starting backend server...")

    project_root = get_project_root()
    backend_dir = os.path.join(project_root, "backend")
    pid_file = os.path.join(get_run_dir(), "backend.pid")
    log_path = os.path.join(get_logs_dir(), "backend.log")

    if not os.path.exists(backend_dir):
        print_error(f"Backend directory not found: {backend_dir}")
        return False

    # Check if backend is already running
    if check_process_running(pid_file) and is_port_open("127.0.0.1", 8000):
        print_status("Backend server is already running on http://localhost:8000")
        return True
    if is_port_open("127.0.0.1", 8000):
        print_warning("Port 8000 is already in use; assuming backend is running.")
        return True

    try:
        # Start FastAPI server (direct interpreter, avoiding conda-run PID wrapper issues)
        cmd = ["python", "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"]
        env = {"SUPERMON_DEV_MODE": "1"} if dev_mode else None
        run_background_process(cmd, cwd=backend_dir, pid_file=pid_file, use_conda=True, env=env)

        if wait_for_port("127.0.0.1", 8000, pid_file=pid_file, timeout=15.0):
            print_success("Backend server started on http://localhost:8000")
            return True

        tail = read_log_tail(log_path)
        print_error("Backend server failed to listen on port 8000.")
        if tail:
            print_error(f"Recent backend logs:\n{tail}")
        return False
    except Exception as e:
        print_error(f"Failed to start backend server: {e}")
        return False



def _get_service_pid_file(name: str) -> str:
    """Get the active PID file for a service, checking .run/ first then root for legacy PIDs."""
    run_pid = os.path.join(get_run_dir(), f"{name}.pid")
    root_pid = os.path.join(get_project_root(), f"{name}.pid")
    if os.path.exists(root_pid) and not os.path.exists(run_pid):
        return root_pid
    return run_pid


def start_frontend() -> bool:
    """Start the frontend server."""
    print_status("Starting frontend server...")

    project_root = get_project_root()
    frontend_dir = os.path.join(project_root, "frontend")
    pid_file = os.path.join(get_run_dir(), "frontend.pid")
    log_path = os.path.join(get_logs_dir(), "frontend.log")

    if not os.path.exists(frontend_dir):
        print_error(f"Frontend directory not found: {frontend_dir}")
        return False

    # Ensure frontend dependencies exist
    if not os.path.exists(os.path.join(frontend_dir, "node_modules")):
        from scripts.environment import setup_frontend_deps
        if not setup_frontend_deps():
            return False

    # Check if frontend is already running
    if check_process_running(pid_file) and is_port_open("127.0.0.1", 3000):
        print_status("Frontend server is already running on http://localhost:3000")
        return True
    if is_port_open("127.0.0.1", 3000):
        print_warning("Port 3000 is already in use; assuming frontend is running.")
        return True

    try:
        # Start Next.js development server bound to localhost
        cmd = ["npm", "run", "dev", "--", "-H", "127.0.0.1", "-p", "3000"]
        run_background_process(cmd, cwd=frontend_dir, pid_file=pid_file)

        if wait_for_port("127.0.0.1", 3000, pid_file=pid_file, timeout=20.0):
            print_success("Frontend server started on http://localhost:3000")
            return True

        tail = read_log_tail(log_path)
        print_error("Frontend server failed to listen on port 3000.")
        if tail:
            print_error(f"Recent frontend logs:\n{tail}")
        return False
    except Exception as e:
        print_error(f"Failed to start frontend server: {e}")
        return False


def start_mcp_servers() -> bool:
    """Start all MCP servers."""
    print_status("Starting MCP servers...")

    project_root = get_project_root()
    mcp_dir = os.path.join(project_root, "mcp_servers")

    if not os.path.exists(mcp_dir):
        print_error(f"MCP servers directory not found: {mcp_dir}")
        return False

    # List of MCP servers to start
    mcp_servers = [
        ("slack_mcp", "slack_mcp.py"),
        ("whatsapp_mcp", "whatsapp_mcp.py"),
        ("notion_mcp", "notion_mcp.py"),
        ("github_mcp", "github_mcp.py"),
        ("postgresql_mcp", "postgresql_mcp.py"),
        ("redis_mcp", "redis_mcp.py")
    ]

    success = True
    for mcp_name, mcp_script in mcp_servers:
        mcp_path = os.path.join(mcp_dir, mcp_name, mcp_script)
        pid_file = os.path.join(get_run_dir(), f"{mcp_name}.pid")

        # Check if MCP server exists
        if not os.path.exists(mcp_path):
            print_warning(f"{mcp_name} script not found, skipping")
            continue

        # Check if MCP server is already running
        if check_process_running(pid_file):
            print_status(f"{mcp_name} is already running")
            continue

        try:
            # Start MCP server
            mcp_server_dir = os.path.dirname(mcp_path)
            cmd = ["python", os.path.basename(mcp_path)]
            run_background_process(cmd, cwd=mcp_server_dir, pid_file=pid_file, use_conda=True)

            print_success(f"{mcp_name} started")
        except Exception as e:
            print_error(f"Failed to start {mcp_name}: {e}")
            success = False

    return success


def stop_backend() -> bool:
    """Stop the backend server."""
    print_status("Stopping backend server...")
    pid_file = _get_service_pid_file("backend")

    if stop_process(pid_file):
        print_success("Backend server stopped")
        return True
    else:
        print_error("Failed to stop backend server")
        return False


def stop_frontend() -> bool:
    """Stop the frontend server."""
    print_status("Stopping frontend server...")
    pid_file = _get_service_pid_file("frontend")

    if stop_process(pid_file):
        print_success("Frontend server stopped")
        return True
    else:
        print_error("Failed to stop frontend server")
        return False


def stop_mcp_servers() -> bool:
    """Stop all MCP servers."""
    print_status("Stopping MCP servers...")
    mcp_servers = ["slack_mcp", "whatsapp_mcp", "notion_mcp", "github_mcp", "postgresql_mcp", "redis_mcp"]

    success = True
    for mcp_name in mcp_servers:
        pid_file = _get_service_pid_file(mcp_name)
        if stop_process(pid_file):
            print_success(f"{mcp_name} stopped")
        else:
            success = False

    return success


def stop_all_services() -> bool:
    """Stop all services (backend, frontend, and MCP servers)."""
    print_status("Stopping all services...")

    backend_stopped = stop_backend()
    frontend_stopped = stop_frontend()
    mcp_stopped = stop_mcp_servers()

    return backend_stopped and frontend_stopped and mcp_stopped


def show_status(dev_mode: bool = False) -> None:
    """Show the status of all services."""
    print_status("Checking service status...")

    print("")
    print("📊 Service Status:")
    print("==================")

    G = COLORS["GREEN"]
    R = COLORS["RED"]
    Y = COLORS["YELLOW"]
    NC = COLORS["NC"]

    # Backend
    backend_pid = _get_service_pid_file("backend")
    backend_up = check_process_running(backend_pid) or is_port_open("127.0.0.1", 8000)
    if backend_up:
        print(f"{G}✓{NC} Backend (http://localhost:8000)")
    else:
        print(f"{R}✗{NC} Backend")

    # Frontend
    frontend_pid = _get_service_pid_file("frontend")
    frontend_up = check_process_running(frontend_pid) or is_port_open("127.0.0.1", 3000)
    if frontend_up:
        print(f"{G}✓{NC} Frontend (http://localhost:3000)")
    else:
        print(f"{R}✗{NC} Frontend")

    # MCP Servers (only show individual servers if not in local-only dev mode or if any are running)
    mcp_servers = [
        ("slack_mcp", "Slack MCP"),
        ("whatsapp_mcp", "WhatsApp MCP"),
        ("notion_mcp", "Notion MCP"),
        ("github_mcp", "GitHub MCP"),
        ("postgresql_mcp", "PostgreSQL MCP"),
        ("redis_mcp", "Redis MCP")
    ]

    any_mcp_running = any(
        check_process_running(_get_service_pid_file(mcp_file))
        for mcp_file, _ in mcp_servers
    )
    if dev_mode and not any_mcp_running:
        print(f"{Y}○{NC} External MCP Servers (disabled in local dev mode — built-in simulation active)")
    elif any_mcp_running:
        for mcp_file, mcp_display in mcp_servers:
            pid_file = _get_service_pid_file(mcp_file)
            if check_process_running(pid_file):
                print(f"{G}✓{NC} {mcp_display}")
            else:
                print(f"{R}✗{NC} {mcp_display}")
    else:
        print(f"{Y}○{NC} External MCP Servers (not running; optional)")

    # Database: check in data/ first, then fallbacks
    data_db = os.path.join(get_data_dir(), "supermon.db")
    app_db = os.path.join(get_project_root(), "backend", "app", "supermon.db")
    root_db = os.path.join(get_project_root(), "supermon.db")

    if os.path.exists(data_db) or os.path.exists(app_db) or os.path.exists(root_db):
        print(f"{G}✓{NC} SQLite Database (active)")
    else:
        print(f"{Y}○{NC} SQLite Database (ready)")

    print("")
    print("🌐 Access Points:")
    print("==================")
    print("Frontend Dashboard: http://localhost:3000")
    print("API Documentation:  http://localhost:8000/docs")
    print("Health Check:       http://localhost:8000/health")
    print("")