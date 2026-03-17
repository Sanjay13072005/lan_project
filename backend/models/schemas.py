# models/schemas.py
from pydantic import BaseModel, Field
from typing import Literal, Optional, Any
from enum import Enum


class AttentionState(str, Enum):
    FOCUSED    = "FOCUSED"
    INTERESTED = "INTERESTED"
    CONFUSED   = "CONFUSED"
    DISTRACTED = "DISTRACTED"


class GazeMetrics(BaseModel):
    dwell_ms:     float = 0.0
    velocity:     float = 0.0
    saccade_rate: float = 0.0
    blink_rate:   float = 0.0


class GazeEvent(BaseModel):
    """Incoming gaze event from frontend WebSocket"""
    type:            Literal["gaze_event"]
    x:               float = Field(..., ge=0, le=1)
    y:               float = Field(..., ge=0, le=1)
    attention_state: AttentionState
    active_zone:     Optional[str] = None
    metrics:         GazeMetrics = Field(default_factory=GazeMetrics)


# ── Tool argument schemas ──────────────────────────────────────────────────────

class ExpandProductArgs(BaseModel):
    product_id:  str
    dim_others:  list[str] = []
    zoom:        float = 1.0


class ShowOfferArgs(BaseModel):
    product_id:   str
    discount:     int = Field(..., ge=1, le=80)
    duration_sec: int = 300


class SimplifyLayoutArgs(BaseModel):
    density: Literal["minimal", "normal"] = "minimal"


class TriggerChatbotArgs(BaseModel):
    message: str


class ResetUIArgs(BaseModel):
    pass


# ── Agent output schemas ───────────────────────────────────────────────────────

class UIAction(BaseModel):
    tool: str
    args: dict[str, Any] = {}


class AgentDecision(BaseModel):
    state:       AttentionState
    reasoning:   str
    action:      UIAction
    confidence:  float = Field(..., ge=0, le=1)


# ── WebSocket message schemas ──────────────────────────────────────────────────

class WSMessage(BaseModel):
    type: str
    payload: dict[str, Any] = {}
