# agent/state.py
# LangGraph state schema — passed between every node in the graph

from typing import TypedDict, Optional, Any
from models.schemas import AttentionState, GazeMetrics, UIAction


class AgentState(TypedDict):
    # ── Input from gaze stream ─────────────────────────────────────────────────
    gaze_x:          float
    gaze_y:          float
    attention_state: AttentionState
    active_zone:     Optional[str]
    metrics:         GazeMetrics

    # ── Analysis results ───────────────────────────────────────────────────────
    state_changed:      bool        # True if state changed since last event
    previous_state:     Optional[AttentionState]
    consecutive_frames: int         # how many frames in current state

    # ── Agent reasoning ────────────────────────────────────────────────────────
    reasoning:    str
    confidence:   float

    # ── Decision ───────────────────────────────────────────────────────────────
    selected_tool:  Optional[str]
    tool_args:      dict[str, Any]
    ui_action:      Optional[UIAction]

    # ── Tool execution result ──────────────────────────────────────────────────
    tool_result:  Optional[str]

    # ── Pipeline control ───────────────────────────────────────────────────────
    should_act:   bool   # False = skip tool call (debounce)
    error:        Optional[str]
