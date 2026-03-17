# api/websocket.py
# WebSocket endpoint: gaze stream in → agent decisions → UI actions out

import json
import asyncio
from fastapi import WebSocket, WebSocketDisconnect
from models.schemas import GazeEvent, AttentionState
from agent.graph import compiled_graph
from agent.state import AgentState

# ── Per-connection state tracker ─────────────────────────────────────────────
class ConnectionState:
    def __init__(self):
        self.previous_attention: AttentionState | None = None
        self.consecutive_frames: int = 0
        self.last_action_time:   float = 0.0
        self.frame_count:        int = 0

    def to_agent_state(self, event: GazeEvent) -> AgentState:
        return AgentState(
            gaze_x=event.x,
            gaze_y=event.y,
            attention_state=event.attention_state,
            active_zone=event.active_zone,
            metrics=event.metrics,
            state_changed=False,
            previous_state=self.previous_attention,
            consecutive_frames=self.consecutive_frames,
            reasoning="",
            confidence=0.0,
            selected_tool=None,
            tool_args={},
            ui_action=None,
            tool_result=None,
            should_act=False,
            error=None,
        )

    def update_from_result(self, result: AgentState):
        self.previous_attention = result["attention_state"]
        self.consecutive_frames = result["consecutive_frames"]


# ── WebSocket handler ─────────────────────────────────────────────────────────
async def gaze_websocket_handler(websocket: WebSocket):
    await websocket.accept()
    conn = ConnectionState()

    # Send ready signal
    await _send(websocket, {"type": "system", "text": "agent ready · langgraph initialized"})

    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)

            if data.get("type") != "gaze_event":
                continue

            conn.frame_count += 1

            # Parse event
            try:
                event = GazeEvent(**data)
            except Exception as e:
                await _send(websocket, {"type": "error", "text": str(e)})
                continue

            # Build agent input state
            agent_input = conn.to_agent_state(event)

            # Notify frontend: pipeline starting
            await _send(websocket, {
                "type": "pipeline_step",
                "step": "analyze_state",
                "status": "active",
            })

            # Run LangGraph pipeline in thread (it's sync)
            result = await asyncio.get_event_loop().run_in_executor(
                None, compiled_graph.invoke, agent_input
            )

            # Update connection state
            conn.update_from_result(result)

            # Send pipeline steps to frontend
            await _send(websocket, {
                "type": "pipeline_step",
                "step": "decide_action",
                "status": "done",
            })

            # Send agent thinking
            if result.get("reasoning"):
                await _send(websocket, {
                    "type": "agent_thinking",
                    "text": result["reasoning"],
                })

            # Send tool call info
            if result.get("selected_tool"):
                await _send(websocket, {
                    "type": "tool_call",
                    "tool": result["selected_tool"],
                    "args": result.get("tool_args", {}),
                    "active_tools": [result["selected_tool"]],
                    "result": result.get("tool_result", ""),
                })

            # Send UI action to frontend
            if result.get("ui_action"):
                await _send(websocket, {
                    "type": "agent_action",
                    "action": result["ui_action"].model_dump(),
                    "confidence": result.get("confidence", 0.0),
                    "state": result["attention_state"],
                })

                await _send(websocket, {
                    "type": "pipeline_step",
                    "step": "ui_action",
                    "status": "done",
                })

            # Send error if any
            if result.get("error"):
                await _send(websocket, {
                    "type": "error",
                    "text": result["error"],
                })

    except WebSocketDisconnect:
        print("Client disconnected")
    except Exception as e:
        print(f"WS error: {e}")
        try:
            await _send(websocket, {"type": "error", "text": str(e)})
        except:
            pass


async def _send(ws: WebSocket, payload: dict):
    try:
        await ws.send_text(json.dumps(payload))
    except:
        pass
