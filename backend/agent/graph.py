# agent/graph.py
# Builds and compiles the LangGraph StateGraph with multi-agent engagement system

from langgraph.graph import StateGraph, END
from agent.state import AgentState
from agent.engagement_state import ExtendedAgentState
from agent.nodes import (
    analyze_state,
    decide_action,
    call_tool,
    format_response,
    route_after_decide,
)
from agent.engagement_nodes import (
    track_engagement_metrics,
    analyze_gaze_patterns,
    predict_user_intent,
    generate_recommendations,
    evaluate_gamification,
    update_coult_profile,
)


def build_graph() -> StateGraph:
    """
    Enhanced pipeline with engagement and recommendations:
      analyze_state → decide_action → [call_tool | skip] → track_engagement 
      → analyze_patterns → predict_intent → generate_recommendations 
      → evaluate_gamification → update_coult → format_response → END

    Each node receives the full AgentState and returns updated fields.
    """
    graph = StateGraph(AgentState)

    # ── Add nodes ────────────────────────────────────────────────────────────
    # Core decision-making pipeline
    graph.add_node("analyze_state",  analyze_state)
    graph.add_node("decide_action",  decide_action)
    graph.add_node("call_tool",      call_tool)
    
    # Engagement & AI intelligence pipeline
    graph.add_node("track_engagement",    track_engagement_metrics)
    graph.add_node("analyze_patterns",    analyze_gaze_patterns)
    graph.add_node("predict_intent",      predict_user_intent)
    graph.add_node("generate_recs",       generate_recommendations)
    graph.add_node("evaluate_gamification", evaluate_gamification)
    graph.add_node("update_coult",        update_coult_profile)
    
    graph.add_node("format_response", format_response)

    # ── Entry point ───────────────────────────────────────────────────────────
    graph.set_entry_point("analyze_state")

    # ── Edges: Core decision pipeline ──────────────────────────────────────────
    graph.add_edge("analyze_state", "decide_action")

    # Conditional: only call tool if agent decided to act
    graph.add_conditional_edges(
        "decide_action",
        route_after_decide,
        {
            "call_tool": "call_tool",
            "format_response": "track_engagement",
        }
    )

    graph.add_edge("call_tool", "track_engagement")

    # ── Edges: Engagement intelligence pipeline ────────────────────────────────
    graph.add_edge("track_engagement",     "analyze_patterns")
    graph.add_edge("analyze_patterns",     "predict_intent")
    graph.add_edge("predict_intent",       "generate_recs")
    graph.add_edge("generate_recs",        "evaluate_gamification")
    graph.add_edge("evaluate_gamification", "update_coult")
    graph.add_edge("update_coult",         "format_response")
    
    graph.add_edge("format_response", END)

    return graph.compile()


def build_async_graph() -> StateGraph:
    """Async version for WebSocket handlers"""
    return build_graph()


# Compiled graph — import this in the WS handler
compiled_graph = build_graph()
