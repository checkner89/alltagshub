"""Development-only domain loader; do not import the Home Assistant entry point.

The repository layout is intentionally shared with HACS. Packaging an independent
application will require a proper distribution boundary; this loader is for the
local feasibility kernel and its contract tests.
"""
from pathlib import Path
__path__.append(str(Path(__file__).resolve().parents[1] / "custom_components" / "haushalt_planer"))
