"""Subconscious associative memory lake with hidden spreading activation and chimeric surfacing."""

from __future__ import annotations

import re
from typing import Dict, List, Optional, Set, Tuple

from inner_theater.memory_engram import MemoryEngram, SurfacedIdea


def _tokenize(text: str) -> Set[str]:
    """Normalize vague text cues into lowercase semantic tokens."""
    stop = {"a", "an", "the", "with", "and", "of", "or", "in", "on", "to", "for", "some", "kind"}
    tokens = re.findall(r"[a-z0-9_]+", text.lower())
    return {t for t in tokens if len(t) > 1 and t not in stop}


class SubconsciousMemoryLake:
    """Hidden associative memory store operating below the conscious water surface.

    Supports:
    1. Vague conscious queries (cast a ripple with partial/fuzzy criteria).
    2. Unprompted external stimuli (ambient cues that silently activate submerged engrams).
    3. Hidden spreading activation + buoyancy accumulation across associative links.
    4. Subconscious chimeric recombination when requested cues span multiple engrams
       (e.g., 'blue fish' + 'red wings' + 'cat tail' -> novel composite jumping to surface).

    Conscious layers never see the hidden spreading steps—only `SurfacedIdea` objects
    that exceed the surface tension threshold `surface_threshold`.
    """

    def __init__(
        self,
        surface_threshold: float = 0.72,
        buoyancy_decay: float = 0.85,
        resonance_gain: float = 0.55,
        spread_gain: float = 0.28,
        refractory_factor: float = 0.15,
    ) -> None:
        self.surface_threshold = surface_threshold
        self.buoyancy_decay = buoyancy_decay
        self.resonance_gain = resonance_gain
        self.spread_gain = spread_gain
        self.refractory_factor = refractory_factor

        self._engrams: Dict[str, MemoryEngram] = {}
        self._links: Dict[str, Dict[str, float]] = {}
        self._buoyancy: Dict[str, float] = {}
        self._active_cues: Set[str] = set()
        self._active_trigger: str = "vague_query"
        self._incubation_ticks: int = 0
        self._hidden_search_ops: int = 0  # Internal telemetry only; never sent to monologue
        self._surfaced_ids: Set[str] = set()

    @property
    def engram_count(self) -> int:
        return len(self._engrams)

    @property
    def hidden_search_ops(self) -> int:
        return self._hidden_search_ops

    def store_engram(self, engram: MemoryEngram) -> None:
        """Submerge a memory fragment into the lake."""
        self._engrams[engram.engram_id] = engram
        self._links.setdefault(engram.engram_id, {})
        self._buoyancy.setdefault(engram.engram_id, 0.0)

    def link_engrams(self, src_id: str, dst_id: str, weight: float = 0.6) -> None:
        """Create a bidirectional associative link below the surface."""
        if src_id not in self._engrams or dst_id not in self._engrams:
            raise KeyError(f"Both engrams must exist in the lake: {src_id}, {dst_id}")
        w = max(0.0, min(1.0, weight))
        self._links[src_id][dst_id] = w
        self._links[dst_id][src_id] = w

    def cast_query(self, vague_query: str) -> None:
        """Cast vague search criteria into the lake without inspecting internals."""
        self._active_cues = _tokenize(vague_query)
        self._active_trigger = "vague_query"
        self._incubation_ticks = 0
        self._surfaced_ids.clear()
        for eid in self._buoyancy:
            self._buoyancy[eid] *= 0.20

    def receive_stimulus(self, stimulus_text: str) -> None:
        """Trigger subconscious activation from an external environmental stimulus."""
        self._active_cues = _tokenize(stimulus_text)
        self._active_trigger = "external_stimulus"
        self._incubation_ticks = 0
        self._surfaced_ids.clear()
        for eid in self._buoyancy:
            self._buoyancy[eid] *= 0.25

    def _resonance(self, cues: Set[str], engram: MemoryEngram) -> Tuple[float, Tuple[str, ...]]:
        """Compute cue-driven resonance without penalizing rich multi-attribute memories."""
        if not cues:
            return 0.0, ()
        engram_tokens = (
            _tokenize(engram.label)
            | {t.lower() for a in engram.attributes for t in _tokenize(a)}
            | {t.lower() for a in engram.associations for t in _tokenize(a)}
        )
        matched = sorted(cues & engram_tokens)
        if not matched:
            return 0.0, ()
        cue_cov = len(matched) / max(1, len(cues))
        hit_density = min(1.0, len(matched) / 2.0)
        score = (0.65 * cue_cov + 0.35 * hit_density) * (0.7 + 0.3 * engram.salience)
        return min(1.0, score), tuple(matched)

    def incubate(self, ticks: int = 3, max_surface: int = 3) -> List[SurfacedIdea]:
        """Run hidden subconscious ticks and return only ideas that breach the surface."""
        surfaced: List[SurfacedIdea] = []

        for _ in range(max(1, ticks)):
            self._incubation_ticks += 1
            next_buoyancy: Dict[str, float] = {}
            matched_map: Dict[str, Tuple[str, ...]] = {}

            # 1. Hidden resonance + spreading activation across associative links
            for eid, engram in self._engrams.items():
                self._hidden_search_ops += 1
                res, matched = self._resonance(self._active_cues, engram)
                matched_map[eid] = matched

                spread = 0.0
                for neighbor_id, w in self._links.get(eid, {}).items():
                    spread += w * self._buoyancy.get(neighbor_id, 0.0)

                b = (
                    self.buoyancy_decay * self._buoyancy.get(eid, 0.0)
                    + self.resonance_gain * res
                    + self.spread_gain * spread
                )
                next_buoyancy[eid] = min(1.5, b)

            self._buoyancy = next_buoyancy

            # 2. Check for chimeric recombination when cues span multiple complementary engrams
            chimera = self._try_chimeric_synthesis(matched_map)
            if chimera is not None and chimera.idea_id not in self._surfaced_ids:
                self._surfaced_ids.add(chimera.idea_id)
                for src_id in chimera.source_engrams:
                    self._buoyancy[src_id] *= self.refractory_factor
                surfaced.append(chimera)

            # 3. Check individual engrams breaching the surface threshold
            ranked = sorted(self._buoyancy.items(), key=lambda kv: kv[1], reverse=True)
            for eid, b_val in ranked:
                if b_val >= self.surface_threshold and eid not in self._surfaced_ids:
                    engram = self._engrams[eid]
                    self._surfaced_ids.add(eid)
                    self._buoyancy[eid] *= self.refractory_factor
                    surfaced.append(
                        SurfacedIdea(
                            idea_id=f"idea:{eid}",
                            label=engram.label,
                            matched_cues=matched_map.get(eid, ()),
                            source_engrams=(eid,),
                            buoyancy=round(b_val, 4),
                            incubation_ticks=self._incubation_ticks,
                            is_chimera=False,
                            trigger_source=self._active_trigger,
                            focal_points=(engram.focal_point,),
                        )
                    )
                if len(surfaced) >= max_surface:
                    return surfaced

        return surfaced[:max_surface]

    def _try_chimeric_synthesis(
        self, matched_map: Dict[str, Tuple[str, ...]]
    ) -> Optional[SurfacedIdea]:
        """Bind complementary submerged engrams into a single chimeric idea if no single engram covers all cues."""
        if len(self._active_cues) < 3:
            return None

        best_single_cov = max(
            (len(m) / len(self._active_cues) for m in matched_map.values()),
            default=0.0,
        )
        if best_single_cov >= 0.85:
            return None

        candidates = [
            (eid, set(m), self._buoyancy.get(eid, 0.0))
            for eid, m in matched_map.items()
            if m and self._buoyancy.get(eid, 0.0) >= 0.22
        ]
        if len(candidates) < 2:
            return None

        selected_ids: List[str] = []
        covered: Set[str] = set()
        combined_buoyancy = 0.0

        while len(selected_ids) < 3:
            best_choice = None
            best_gain = 0.0
            for eid, mset, bval in candidates:
                if eid in selected_ids:
                    continue
                new_cues = mset - covered
                if not new_cues:
                    continue
                gain = len(new_cues) + 0.5 * bval
                if gain > best_gain:
                    best_gain = gain
                    best_choice = (eid, new_cues, bval)
            if best_choice is None:
                break
            eid, new_cues, bval = best_choice
            selected_ids.append(eid)
            covered |= new_cues
            combined_buoyancy += bval

        coverage_ratio = len(covered) / max(1, len(self._active_cues))
        if len(selected_ids) >= 2 and coverage_ratio >= 0.70 and combined_buoyancy >= self.surface_threshold:
            selected_ids_sorted = tuple(sorted(selected_ids))
            labels = [self._engrams[eid].label for eid in selected_ids]
            focals = tuple(self._engrams[eid].focal_point for eid in selected_ids)
            return SurfacedIdea(
                idea_id="chimera:" + "+".join(selected_ids_sorted),
                label=" + ".join(labels),
                matched_cues=tuple(sorted(covered)),
                source_engrams=selected_ids_sorted,
                buoyancy=round(min(1.5, combined_buoyancy), 4),
                incubation_ticks=self._incubation_ticks,
                is_chimera=True,
                trigger_source=self._active_trigger,
                focal_points=focals,
                metadata={"coverage_ratio": round(coverage_ratio, 3)},
            )
        return None
