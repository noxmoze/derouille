#!/usr/bin/env python3
"""Historical entry point. All build options are forwarded to build.cjs."""
import subprocess
import sys
from pathlib import Path

raise SystemExit(subprocess.call(['node', 'build.cjs', *sys.argv[1:]], cwd=Path(__file__).resolve().parent))
