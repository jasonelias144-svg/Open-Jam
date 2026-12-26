"""Data structures for submerged memory engrams and surfaced conscious ideas."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Dict, Tuple


@dataclass(frozen=True)
class MemoryEngram:
    """A submerged memory fragment resting below the conscious surface."""

    engram_id: str
    label: str
    attributes: Tuple[str, ...]
    associations: Tuple[str, ...] = ()
    salience: float = 0.5
    focal_point: Tuple[float, float, float] = (0.5, 0.5, 0.7)


@dataclass(frozen=True)
class SurfacedIdea:
    """An idea or chimeric concept that breached the surface into conscious awareness."""

    idea_id: str
    label: str
    matched_cues: Tuple[str, ...]
    source_engrams: Tuple[str, ...]
    buoyancy: float
    incubation_ticks: int
    is_chimera: bool
    trigger_source: str  # "vague_query" | "external_stimulus"
    focal_points: Tuple[Tuple[float, float, float], ...] = ()
    metadata: Dict[str, object] = field(default_factory=dict)
