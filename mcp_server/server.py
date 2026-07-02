"""
ClashDetect MCP Server

Exposes BIM clash detection as MCP tools so Claude can:
  - Load and inspect IFC models directly from disk
  - Run clash detection between two models
  - Query, filter, and summarize clash results
  - Update clash statuses

Run via stdio (Claude Desktop):
  python mcp_server/server.py

Transport: stdio (local desktop app)
"""

import json
import math
from pathlib import Path
from typing import Literal

import ifcopenshell
import ifcopenshell.geom
import ifcopenshell.util.element
from fastmcp import FastMCP

mcp = FastMCP("ClashDetect")

# In-memory clash store for the session
_clash_store: dict[str, dict] = {}
_model_cache: dict[str, list[dict]] = {}


# ── helpers ────────────────────────────────────────────────────────────────────

def _get_bounding_box(shape) -> dict | None:
    """Extract axis-aligned bounding box from an ifcopenshell shape."""
    try:
        verts = shape.geometry.verts
        if not verts:
            return None
        xs = verts[0::3]
        ys = verts[1::3]
        zs = verts[2::3]
        return {
            "min": [min(xs), min(ys), min(zs)],
            "max": [max(xs), max(ys), max(zs)],
        }
    except Exception:
        return None


def _aabb_overlap(minA, maxA, minB, maxB) -> bool:
    return (
        minA[0] <= maxB[0] and maxA[0] >= minB[0] and
        minA[1] <= maxB[1] and maxA[1] >= minB[1] and
        minA[2] <= maxB[2] and maxA[2] >= minB[2]
    )


def _overlap_volume(minA, maxA, minB, maxB) -> float:
    dx = min(maxA[0], maxB[0]) - max(minA[0], minB[0])
    dy = min(maxA[1], maxB[1]) - max(minA[1], minB[1])
    dz = min(maxA[2], maxB[2]) - max(minA[2], minB[2])
    return max(0, dx) * max(0, dy) * max(0, dz)


def _midpoint(minA, maxA, minB, maxB) -> list[float]:
    ox_min = max(minA[0], minB[0]); ox_max = min(maxA[0], maxB[0])
    oy_min = max(minA[1], minB[1]); oy_max = min(maxA[1], maxB[1])
    oz_min = max(minA[2], minB[2]); oz_max = min(maxA[2], maxB[2])
    return [
        (ox_min + ox_max) / 2,
        (oy_min + oy_max) / 2,
        (oz_min + oz_max) / 2,
    ]


def _parse_ifc_elements(ifc_path: str) -> list[dict]:
    """Parse an IFC file and return elements with bounding boxes."""
    if ifc_path in _model_cache:
        return _model_cache[ifc_path]

    ifc = ifcopenshell.open(ifc_path)
    settings = ifcopenshell.geom.settings()
    settings.set(settings.USE_WORLD_COORDS, True)

    elements = []
    iterator = ifcopenshell.geom.iterator(settings, ifc, include=None)

    if iterator.initialize():
        while True:
            shape = iterator.get()
            element = ifc.by_id(shape.id)
            bbox = _get_bounding_box(shape)
            if bbox:
                psets = {}
                try:
                    psets = ifcopenshell.util.element.get_psets(element)
                except Exception:
                    pass
                elements.append({
                    "id": element.id(),
                    "global_id": getattr(element, "GlobalId", ""),
                    "type": element.is_a(),
                    "name": getattr(element, "Name", "") or "",
                    "bounding_box": bbox,
                    "psets": psets,
                })
            if not iterator.next():
                break

    _model_cache[ifc_path] = elements
    return elements


# ── MCP tools ──────────────────────────────────────────────────────────────────

@mcp.tool()
def load_model(file_path: str) -> str:
    """
    Load an IFC file from disk and extract all elements with bounding boxes.
    Returns a summary of element types and counts found in the model.

    Args:
        file_path: Absolute path to the .ifc file
    """
    path = Path(file_path)
    if not path.exists():
        return f"Error: file not found at {file_path}"
    if path.suffix.lower() != ".ifc":
        return f"Error: expected a .ifc file, got {path.suffix}"

    try:
        elements = _parse_ifc_elements(file_path)
    except Exception as e:
        return f"Error parsing IFC: {e}"

    type_counts: dict[str, int] = {}
    for el in elements:
        t = el["type"]
        type_counts[t] = type_counts.get(t, 0) + 1

    lines = [
        f"Loaded: {path.name}",
        f"Total elements with geometry: {len(elements)}",
        "",
        "Element types:",
    ]
    for ifc_type, count in sorted(type_counts.items(), key=lambda x: -x[1]):
        lines.append(f"  {ifc_type}: {count}")

    return "\n".join(lines)


@mcp.tool()
def summarize_model(file_path: str) -> str:
    """
    Return a detailed summary of an IFC model including element counts,
    model extents, and property set overview.

    Args:
        file_path: Absolute path to the .ifc file
    """
    path = Path(file_path)
    if not path.exists():
        return f"Error: file not found at {file_path}"

    try:
        elements = _parse_ifc_elements(file_path)
    except Exception as e:
        return f"Error: {e}"

    if not elements:
        return "Model loaded but no elements with geometry found."

    all_min_x = [e["bounding_box"]["min"][0] for e in elements]
    all_min_y = [e["bounding_box"]["min"][1] for e in elements]
    all_min_z = [e["bounding_box"]["min"][2] for e in elements]
    all_max_x = [e["bounding_box"]["max"][0] for e in elements]
    all_max_y = [e["bounding_box"]["max"][1] for e in elements]
    all_max_z = [e["bounding_box"]["max"][2] for e in elements]

    ext_x = max(all_max_x) - min(all_min_x)
    ext_y = max(all_max_y) - min(all_min_y)
    ext_z = max(all_max_z) - min(all_min_z)

    type_counts: dict[str, int] = {}
    for el in elements:
        t = el["type"]
        type_counts[t] = type_counts.get(t, 0) + 1

    lines = [
        f"Model: {path.name}",
        f"Elements: {len(elements)}",
        f"Extents: {ext_x:.2f}m x {ext_y:.2f}m x {ext_z:.2f}m (W x D x H)",
        "",
        "Element breakdown:",
    ]
    for ifc_type, count in sorted(type_counts.items(), key=lambda x: -x[1]):
        lines.append(f"  {ifc_type}: {count}")

    return "\n".join(lines)


@mcp.tool()
def get_element_info(file_path: str, element_id: int) -> str:
    """
    Get detailed information about a specific element in an IFC model,
    including its properties, bounding box, and type.

    Args:
        file_path: Absolute path to the .ifc file
        element_id: The IFC element ID (integer)
    """
    if not Path(file_path).exists():
        return f"Error: file not found at {file_path}"

    try:
        elements = _parse_ifc_elements(file_path)
    except Exception as e:
        return f"Error: {e}"

    el = next((e for e in elements if e["id"] == element_id), None)
    if not el:
        return f"Element {element_id} not found or has no geometry."

    bb = el["bounding_box"]
    size = [
        bb["max"][0] - bb["min"][0],
        bb["max"][1] - bb["min"][1],
        bb["max"][2] - bb["min"][2],
    ]

    lines = [
        f"Element ID: {el['id']}",
        f"GlobalId:   {el['global_id']}",
        f"Type:       {el['type']}",
        f"Name:       {el['name'] or '(unnamed)'}",
        f"Size:       {size[0]:.3f}m x {size[1]:.3f}m x {size[2]:.3f}m",
        f"BBox min:   {[round(v,3) for v in bb['min']]}",
        f"BBox max:   {[round(v,3) for v in bb['max']]}",
    ]

    if el["psets"]:
        lines.append("\nProperty Sets:")
        for pset_name, props in el["psets"].items():
            lines.append(f"  {pset_name}:")
            for k, v in props.items():
                lines.append(f"    {k}: {v}")

    return "\n".join(lines)


@mcp.tool()
def run_clash_detection(
    model_a_path: str,
    model_b_path: str,
    tolerance: float = 0.01,
    severity_threshold: float = 0.001,
) -> str:
    """
    Run AABB clash detection between two IFC models.
    Detects all element pairs whose bounding boxes overlap.

    Args:
        model_a_path: Absolute path to the first .ifc file
        model_b_path: Absolute path to the second .ifc file (can be same as model_a for self-clash)
        tolerance: Extra clearance in meters to expand bounding boxes (default 0.01m)
        severity_threshold: Overlap volume in m³ above which a clash is 'hard' (default 0.001)
    """
    for p in [model_a_path, model_b_path]:
        if not Path(p).exists():
            return f"Error: file not found: {p}"

    try:
        model_a = _parse_ifc_elements(model_a_path)
        model_b = _parse_ifc_elements(model_b_path)
    except Exception as e:
        return f"Error parsing models: {e}"

    self_clash = model_a_path == model_b_path

    clashes = []
    seen = set()
    clash_id = 0

    for i, elA in enumerate(model_a):
        minA = [v - tolerance for v in elA["bounding_box"]["min"]]
        maxA = [v + tolerance for v in elA["bounding_box"]["max"]]

        start_j = i + 1 if self_clash else 0
        pool = model_a if self_clash else model_b

        for j, elB in enumerate(pool):
            if self_clash and j <= i:
                continue
            pair_key = (elA["id"], elB["id"])
            if pair_key in seen:
                continue
            seen.add(pair_key)

            minB = [v - tolerance for v in elB["bounding_box"]["min"]]
            maxB = [v + tolerance for v in elB["bounding_box"]["max"]]

            if _aabb_overlap(minA, maxA, minB, maxB):
                vol = _overlap_volume(minA, maxA, minB, maxB)
                severity = "hard" if vol >= severity_threshold else "soft"
                clash_id += 1
                cid = f"clash-{clash_id:04d}"
                clash = {
                    "id": cid,
                    "elementA": {
                        "id": elA["id"],
                        "name": elA["name"],
                        "type": elA["type"],
                        "model": Path(model_a_path).name,
                    },
                    "elementB": {
                        "id": elB["id"],
                        "name": elB["name"],
                        "type": elB["type"],
                        "model": Path(model_b_path).name,
                    },
                    "point": _midpoint(minA, maxA, minB, maxB),
                    "overlap_volume_m3": round(vol, 6),
                    "severity": severity,
                    "status": "new",
                }
                clashes.append(clash)
                _clash_store[cid] = clash

    if not clashes:
        return "No clashes detected between the two models."

    hard = sum(1 for c in clashes if c["severity"] == "hard")
    soft = len(clashes) - hard

    lines = [
        f"Clash detection complete.",
        f"Total clashes: {len(clashes)} ({hard} hard, {soft} soft)",
        "",
        "Top clashes (first 10):",
    ]
    for clash in clashes[:10]:
        lines.append(
            f"  [{clash['id']}] {clash['severity'].upper()} — "
            f"{clash['elementA']['type']} #{clash['elementA']['id']} ({clash['elementA']['name']}) "
            f"vs {clash['elementB']['type']} #{clash['elementB']['id']} ({clash['elementB']['name']}) "
            f"| overlap {clash['overlap_volume_m3']} m³"
        )
    if len(clashes) > 10:
        lines.append(f"  ... and {len(clashes) - 10} more")

    lines.append(f"\nAll clash IDs stored for this session. Use get_clashes() to filter and review.")
    return "\n".join(lines)


@mcp.tool()
def get_clashes(
    severity: Literal["hard", "soft", "all"] = "all",
    status: Literal["new", "active", "reviewed", "approved", "all"] = "all",
    limit: int = 50,
) -> str:
    """
    Query and filter the clash results from the current session.

    Args:
        severity: Filter by severity — 'hard', 'soft', or 'all'
        status: Filter by review status — 'new', 'active', 'reviewed', 'approved', or 'all'
        limit: Maximum number of results to return (default 50)
    """
    if not _clash_store:
        return "No clashes in session. Run run_clash_detection() first."

    results = list(_clash_store.values())

    if severity != "all":
        results = [c for c in results if c["severity"] == severity]
    if status != "all":
        results = [c for c in results if c["status"] == status]

    results.sort(key=lambda c: -c["overlap_volume_m3"])
    total = len(results)
    results = results[:limit]

    lines = [f"Showing {len(results)} of {total} matching clashes:"]
    for c in results:
        lines.append(
            f"  [{c['id']}] {c['severity'].upper()} | {c['status']} | "
            f"{c['elementA']['type']} #{c['elementA']['id']} vs "
            f"{c['elementB']['type']} #{c['elementB']['id']} | "
            f"overlap {c['overlap_volume_m3']} m³"
        )
    return "\n".join(lines)


@mcp.tool()
def update_clash_status(
    clash_id: str,
    status: Literal["new", "active", "reviewed", "approved"],
) -> str:
    """
    Update the review status of a clash result.

    Args:
        clash_id: The clash ID (e.g. 'clash-0001')
        status: New status — 'new', 'active', 'reviewed', or 'approved'
    """
    if clash_id not in _clash_store:
        return f"Error: clash '{clash_id}' not found in session."

    old = _clash_store[clash_id]["status"]
    _clash_store[clash_id]["status"] = status
    return f"Updated {clash_id}: {old} -> {status}"


@mcp.tool()
def summarize_clashes() -> str:
    """
    Generate a human-readable summary of all clashes in the current session,
    broken down by severity, status, and most affected element types.
    Useful for understanding the overall clash landscape before reviewing.
    """
    if not _clash_store:
        return "No clashes in session. Run run_clash_detection() first."

    clashes = list(_clash_store.values())
    total = len(clashes)
    hard = [c for c in clashes if c["severity"] == "hard"]
    soft = [c for c in clashes if c["severity"] == "soft"]

    status_counts: dict[str, int] = {}
    for c in clashes:
        s = c["status"]
        status_counts[s] = status_counts.get(s, 0) + 1

    # Count which element types clash most
    type_pair_counts: dict[str, int] = {}
    for c in clashes:
        pair = tuple(sorted([c["elementA"]["type"], c["elementB"]["type"]]))
        key = f"{pair[0]} vs {pair[1]}"
        type_pair_counts[key] = type_pair_counts.get(key, 0) + 1

    top_pairs = sorted(type_pair_counts.items(), key=lambda x: -x[1])[:5]

    worst = sorted(clashes, key=lambda c: -c["overlap_volume_m3"])[:3]

    lines = [
        f"=== Clash Summary ===",
        f"Total clashes: {total}",
        f"  Hard (major): {len(hard)}",
        f"  Soft (minor): {len(soft)}",
        "",
        "By review status:",
    ]
    for s, count in status_counts.items():
        lines.append(f"  {s}: {count}")

    lines += ["", "Most common clash pairs:"]
    for pair, count in top_pairs:
        lines.append(f"  {pair}: {count} clashes")

    lines += ["", "Worst clashes by overlap volume:"]
    for c in worst:
        lines.append(
            f"  [{c['id']}] {c['elementA']['type']} #{c['elementA']['id']} "
            f"vs {c['elementB']['type']} #{c['elementB']['id']} "
            f"— {c['overlap_volume_m3']} m³ overlap ({c['severity']})"
        )

    return "\n".join(lines)


@mcp.tool()
def export_clash_report(output_path: str) -> str:
    """
    Export all clash results from the current session to a JSON file.

    Args:
        output_path: Absolute path where the JSON report should be saved
    """
    if not _clash_store:
        return "No clashes to export. Run run_clash_detection() first."

    report = {
        "total": len(_clash_store),
        "clashes": list(_clash_store.values()),
    }

    try:
        Path(output_path).write_text(json.dumps(report, indent=2))
        return f"Exported {len(_clash_store)} clashes to {output_path}"
    except Exception as e:
        return f"Error writing report: {e}"


if __name__ == "__main__":
    mcp.run(transport="stdio")
