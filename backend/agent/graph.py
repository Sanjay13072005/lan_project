# agent/graph.py
# Builds and compiles the LangGraph StateGraph

from langgraph.graph import StateGraph, END
from agent.state import AgentState
from agent.nodes import (
    analyze_state,
    decide_action,
    call_tool,
    format_response,
    route_after_decide,
)


def build_graph() -> StateGraph:
    """
    Pipeline:
      analyze_state → decide_action → [call_tool | skip] → format_response → END

    Each node receives the full AgentState and returns updated fields.
    """
    graph = StateGraph(AgentState)

    # ── Add nodes ────────────────────────────────────────────────────────────
    graph.add_node("analyze_state",  analyze_state)
    graph.add_node("decide_action",  decide_action)
    graph.add_node("call_tool",      call_tool)
    graph.add_node("format_response", format_response)

    # ── Entry point ───────────────────────────────────────────────────────────
    graph.set_entry_point("analyze_state")

    # ── Edges ─────────────────────────────────────────────────────────────────
    graph.add_edge("analyze_state", "decide_action")

    # Conditional: only call tool if agent decided to act
    graph.add_conditional_edges(
        "decide_action",
        route_after_decide,
        {
            "call_tool": "call_tool",
            "skip":      "format_response",
        }
    )

    graph.add_edge("call_tool",      "format_response")
    graph.add_edge("format_response", END)

    return graph.compile()


# Compiled graph — import this in the WS handler
compiled_graph = build_graph()
