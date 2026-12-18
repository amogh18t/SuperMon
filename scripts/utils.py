#!/usr/bin/env python3
"""
Utility functions for SuperMon scripts.
"""

import os
import sys
import subprocess
import time
import signal
from typing import List, Dict, Optional, Union, Any
import logging

# Try to import psutil, but provide fallback if not available
try:
    import psutil
    HAS_PSUTIL = True
except ImportError:
    HAS_PSUTIL = False

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)
logger = logging.getLogger("supermon")

# ANSI Colors
COLORS = {
    "RED": "\033[0;31m",
    "GREEN": "\033[0;32m",
    "YELLOW": "\033[1;33m",
    "BLUE": "\033[0;34m",
    "MAGENTA": "\033[0;35m",
    "CYAN": "\033[0;36m",
    "NC": "\033[0m"  # No Color
}


def print_status(message: str) -> None:
    """Print status message."""
    logger.info(f"{COLORS['BLUE']}[INFO]{COLORS['NC']} {message}")


def print_success(message: str) -> None:
    """Print success message."""
    logger.info(f"{COLORS['GREEN']}[SUCCESS]{COLORS['NC']} {message}")


def print_warning(message: str) -> None:
    """Print warning message."""
    logger.warning(f"{COLORS['YELLOW']}[WARNING]{COLORS['NC']} {message}")


def print_error(message: str) -> None:
    """Print error message."""
    logger.error(f"{COLORS['RED']}[ERROR]{COLORS['NC']} {message}")


def run_command(cmd: List[str], cwd: Optional[str] = None, use_conda: bool = False) -> subprocess.CompletedProcess:
    """Run a command and return the result."""
    if use_conda:
        cmd = resolve_python_command(cmd)
    try:
        result = subprocess.run(
            cmd,
            cwd=cwd,
            check=True,
            text=True,
            capture_output=True
        )
        return result
    except subprocess.CalledProcessError as e:
        print_error(f"Command failed: {' '.join(cmd)}")
        print_error(f"Error: {e.stderr}")
        raise


def find_conda_env_python(env_name: str = "supermon") -> Optional[str]:
    """Find the Python executable for a conda environment without wrapping via `conda run`."""
    # Check active conda prefix
    conda_prefix = os.environ.get("CONDA_PREFIX")
    if conda_prefix and os.path.basename(conda_prefix) == env_name:
        candidate = os.path.join(conda_prefix, "bin", "python")
        if os.path.isfile(candidate):
            return candidate

    # Check common conda base locations and `conda info --base`
    candidates = []
    try:
        res = subprocess.run(
            ["conda", "info", "--base"],
            check=True,
            text=True,
            capture_output=True,
            timeout=5,
        )
        base_dir = res.stdout.strip()
        if base_dir:
            candidates.append(os.path.join(base_dir, "envs", env_name, "bin", "python"))
    except Exception:
        pass

    for home_rel in [
        "miniconda3",
        "anaconda3",
        "miniforge3",
        "mambaforge",
    ]:
        candidates.append(
            os.path.expanduser(f"~/{home_rel}/envs/{env_name}/bin/python")
        )
    candidates.extend([
        f"/opt/homebrew/Caskroom/miniconda/base/envs/{env_name}/bin/python",
        f"/opt/homebrew/anaconda3/envs/{env_name}/bin/python",
        f"/usr/local/miniconda3/envs/{env_name}/bin/python",
    ])

    for path in candidates:
        if os.path.isfile(path) and os.access(path, os.X_OK):
            return path
    return None


def find_local_venv_python() -> Optional[str]:
    """Find a local virtualenv python if present in the project."""
    root = get_project_root()
    for rel in (".venv/bin/python", "venv/bin/python", "backend/.venv/bin/python"):
        candidate = os.path.join(root, rel)
        if os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate
    return None


def resolve_python_executable() -> Optional[str]:
    """Resolve the best Python interpreter for backend execution."""
    conda_py = find_conda_env_python("supermon")
    if conda_py:
        return conda_py

    venv_py = find_local_venv_python()
    if venv_py:
        return venv_py

    # Check if current python3 already has fastapi/uvicorn installed
    try:
        res = subprocess.run(
            [sys.executable, "-c", "import fastapi, uvicorn"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=3,
        )
        if res.returncode == 0:
            return sys.executable
    except Exception:
        pass

    return None


def resolve_python_command(cmd: List[str]) -> List[str]:
    """Rewrite python/CLI commands to invoke the resolved environment binary directly."""
    py_exe = resolve_python_executable()
    if py_exe:
        env_bin_dir = os.path.dirname(py_exe)
        if cmd[0] in ("python", "python3"):
            return [py_exe] + cmd[1:]
        tool_bin = os.path.join(env_bin_dir, cmd[0])
        if os.path.isfile(tool_bin) and os.access(tool_bin, os.X_OK):
            return [tool_bin] + cmd[1:]
        if cmd[0] in ("uvicorn", "pytest", "black", "isort", "flake8", "mypy"):
            return [py_exe, "-m", cmd[0]] + cmd[1:]
    return ["conda", "run", "-n", "supermon"] + cmd


def get_logs_dir() -> str:
    """Get the directory where logs are kept, creating it if needed."""
    logs_dir = os.path.join(get_project_root(), "logs")
    os.makedirs(logs_dir, exist_ok=True)
    return logs_dir


def get_run_dir() -> str:
    """Get the directory where runtime files (.pid) are kept, creating it if needed."""
    run_dir = os.path.join(get_project_root(), ".run")
    os.makedirs(run_dir, exist_ok=True)
    return run_dir


def get_data_dir() -> str:
    """Get the directory where database and persistence files are kept, creating it if needed."""
    data_dir = os.path.join(get_project_root(), "data")
    os.makedirs(data_dir, exist_ok=True)
    return data_dir


def run_background_process(
    cmd: List[str],
    cwd: Optional[str] = None,
    pid_file: Optional[str] = None,
    log_file: Optional[str] = None,
    use_conda: bool = False,
    env: Optional[Dict[str, str]] = None,
) -> int:
    """Run a command in the background and save its PID to .run/ and logs to logs/."""
    if use_conda:
        cmd = resolve_python_command(cmd)

    # Resolve log destination
    stdout_dest = subprocess.DEVNULL
    stderr_dest = subprocess.DEVNULL
    log_handle = None

    if log_file:
        os.makedirs(os.path.dirname(os.path.abspath(log_file)), exist_ok=True)
        log_handle = open(log_file, 'a')
        stdout_dest = log_handle
        stderr_dest = subprocess.STDOUT
    elif pid_file:
        # Automatically route logs to logs/ directory based on service name
        service_name = os.path.basename(pid_file).replace('.pid', '')
        if "mcp" in service_name:
            mcp_logs_dir = os.path.join(get_logs_dir(), "mcp")
            os.makedirs(mcp_logs_dir, exist_ok=True)
            log_path = os.path.join(mcp_logs_dir, f"{service_name}.log")
        else:
            log_path = os.path.join(get_logs_dir(), f"{service_name}.log")
        log_handle = open(log_path, 'a')
        stdout_dest = log_handle
        stderr_dest = subprocess.STDOUT

    proc_env = os.environ.copy()
    if env:
        proc_env.update(env)

    try:
        process = subprocess.Popen(
            cmd,
            cwd=cwd,
            stdout=stdout_dest,
            stderr=stderr_dest,
            env=proc_env,
            preexec_fn=os.setsid,
        )
    finally:
        if log_handle is not None:
            log_handle.close()

    # Save PID to file if requested
    if pid_file:
        try:
            os.makedirs(os.path.dirname(os.path.abspath(pid_file)), exist_ok=True)
            with open(pid_file, 'w') as f:
                f.write(str(process.pid))
                f.flush()
                os.fsync(f.fileno())  # Ensure it's written to disk
        except Exception as e:
            print_error(f"Error writing PID file: {e}")

    return process.pid


def is_port_open(host: str, port: int, timeout: float = 0.5) -> bool:
    """Return True if a TCP port is accepting connections."""
    import socket

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(timeout)
        return sock.connect_ex((host, port)) == 0


def wait_for_port(
    host: str,
    port: int,
    pid_file: Optional[str] = None,
    timeout: float = 15.0,
) -> bool:
    """Wait until a TCP port is open or the tracked process dies."""
    deadline = time.time() + timeout
    while time.time() < deadline:
        if is_port_open(host, port):
            return True
        if pid_file and not check_process_running(pid_file):
            return False
        time.sleep(0.3)
    return is_port_open(host, port)


def read_log_tail(log_path: str, lines: int = 25) -> str:
    """Return the last N lines of a log file if it exists."""
    if not os.path.exists(log_path):
        return ""
    try:
        with open(log_path, "r", errors="replace") as f:
            content = f.readlines()
        return "".join(content[-lines:]).strip()
    except OSError:
        return ""



def check_process_running(pid_file: str) -> bool:
    """Check if a process is running based on its PID file."""
    if not os.path.exists(pid_file):
        return False

    try:
        with open(pid_file, 'r') as f:
            content = f.read().strip()
            if not content:
                print_warning(f"PID file exists but is empty: {pid_file}")
                return False
            pid = int(content)

        # Check if process is running (and not a zombie)
        is_running = False
        if HAS_PSUTIL:
            if psutil.pid_exists(pid):
                try:
                    proc = psutil.Process(pid)
                    is_running = proc.status() != psutil.STATUS_ZOMBIE
                except (psutil.NoSuchProcess, psutil.AccessDenied):
                    is_running = False
        else:
            try:
                os.kill(pid, 0)
                is_running = True
            except OSError:
                is_running = False

        if not is_running:
            try:
                os.remove(pid_file)
            except OSError:
                pass

        return is_running
    except (ValueError, IOError) as e:
        print_warning(f"Error checking PID file {pid_file}: {e}")
        return False


def stop_process(pid_file: str) -> bool:
    """Stop a process based on its PID file."""
    if not os.path.exists(pid_file):
        return True

    try:
        with open(pid_file, 'r') as f:
            pid = int(f.read().strip())

        # Try to terminate the process group
        try:
            os.killpg(os.getpgid(pid), signal.SIGTERM)
            # Give it a moment to terminate gracefully
            time.sleep(2)

            # If still running, force kill
            is_running = False
            if HAS_PSUTIL:
                is_running = psutil.pid_exists(pid)
            else:
                try:
                    os.kill(pid, 0)
                    is_running = True
                except OSError:
                    is_running = False

            if is_running:
                os.killpg(os.getpgid(pid), signal.SIGKILL)
        except ProcessLookupError:
            # Process already gone
            pass

        # Remove PID file
        os.remove(pid_file)
        return True
    except (ValueError, IOError) as e:
        print_error(f"Error stopping process: {e}")
        return False


def check_conda() -> bool:
    """Check if conda is available."""
    try:
        run_command(["conda", "--version"])
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


def check_docker() -> bool:
    """Check if docker CLI is available and docker daemon is running."""
    try:
        res = subprocess.run(
            ["docker", "info"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=2
        )
        return res.returncode == 0
    except (subprocess.CalledProcessError, FileNotFoundError, subprocess.TimeoutExpired):
        return False


def get_project_root() -> str:
    """Get the project root directory."""
    # Assuming this script is in the scripts directory
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load_env_file(env_file: str) -> Dict[str, str]:
    """Load environment variables from a .env file."""
    env_vars = {}

    if not os.path.exists(env_file):
        return env_vars

    with open(env_file, 'r') as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith('#'):
                continue

            key, value = line.split('=', 1)
            env_vars[key.strip()] = value.strip()

    return env_vars