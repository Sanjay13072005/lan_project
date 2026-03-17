# agent/nodes.py
# LangGraph nodes — Tavily-powered + Agent Memory for personalization

import os
import json
from tavily import TavilyClient
from agent.state import AgentState
from agent.memory import agent_memory
from models.schemas import AttentionState, UIAction
from tools.ui_tools import STATE_TOOLS, TOOL_MAP

# ── Tavily client ─────────────────────────────────────────────────────────────
tavily = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))

# ── Product catalog ───────────────────────────────────────────────────────────
PRODUCTS = {
    "p1": {"name": "Air Glide X9",    "category": "running shoes",      "price": 4299},
    "p2": {"name": "SoundPro 360",    "category": "wireless headphones", "price": 7499},
    "p3": {"name": "ChronoFit Smart", "category": "smart watch",         "price": 12999},
    "p4": {"name": "FlexTab Lite",    "category": "android tablet",      "price": 18499},
}

# Tavily result cache — avoid hammering API on every gaze frame
_tavily_cache: dict[str, dict] = {}


# ─────────────────────────────────────────────────────────────────────────────
# Node 1: analyze_state
# ─────────────────────────────────────────────────────────────────────────────
DEBOUNCE_FRAMES = {
    AttentionState.FOCUSED:    8,
    AttentionState.INTERESTED: 5,
    AttentionState.CONFUSED:   6,
    AttentionState.DISTRACTED: 3,
}

def analyze_state(state: AgentState) -> AgentState:
    current  = state["attention_state"]
    previous = state.get("previous_state")
    count    = state.get("consecutive_frames", 0)

    state_changed = current != previous
    new_count     = 1 if state_changed else count + 1
    should_act    = new_count >= DEBOUNCE_FRAMES.get(current, 5)

    return {
        **state,
        "state_changed":      state_changed,
        "previous_state":     current,
        "consecutive_frames": new_count,
        "should_act":         should_act,
        "error":              None,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Node 2: decide_action  (Tavily-powered intelligence)
# ─────────────────────────────────────────────────────────────────────────────

def _fetch_tavily_insights(zone: str) -> dict:
    """
    Query Tavily for real-time buying signals for the product in focus.
    Results are cached per product zone to avoid redundant API calls.
    """
    if zone in _tavily_cache:
        return _tavily_cache[zone]

    product = PRODUCTS.get(zone, PRODUCTS["p1"])
    query   = (
        f"best price {product['name']} {product['category']} "
        f"discount deals trending review 2025"
    )

    try:
        result = tavily.search(
            query=query,
            search_depth="basic",
            max_results=3,
            include_answer=True,
        )

        answer      = result.get("answer", "") or ""
        answer_low  = answer.lower()
        sources     = [r.get("url", "") for r in result.get("results", [])]

        insights = {
            "trending":       any(w in answer_low for w in ["popular", "trending", "bestseller", "top rated", "best"]),
            "has_deal":       any(w in answer_low for w in ["discount", "deal", "sale", "% off", "save", "offer"]),
            "social_proof":   any(w in answer_low for w in ["reviews", "rated", "customers", "users love", "recommended"]),
            "urgency":        any(w in answer_low for w in ["limited", "stock", "hurry", "few left", "selling fast"]),
            "snippet":        answer[:180] if answer else f"Highly rated {product['category']}.",
            "sources":        sources[:2],
        }

        _tavily_cache[zone] = insights
        return insights

    except Exception:
        # Fallback defaults so the pipeline never crashes
        return {
            "trending": True, "has_deal": True,
            "social_proof": True, "urgency": False,
            "snippet": f"Popular {product.get('category', 'product')} with strong ratings.",
            "sources": [],
        }


def decide_action(state: AgentState) -> AgentState:
    """
    Enhanced decision making with:
    - Agent memory for personalization
    - Tavily real-time market intelligence  
    - Confidence scoring
    - Context-aware recommendations
    """
    if not state.get("should_act"):
        return {**state, "selected_tool": None, "reasoning": "debouncing — awaiting stable state", "confidence": 0}

    attention = state["attention_state"]
    metrics   = state["metrics"]
    zone      = state.get("active_zone") or "p1"
    product   = PRODUCTS.get(zone, PRODUCTS["p1"])
    
    # ── Update agent memory ────────────────────────────────────────────────────
    dwell_ms = metrics.get("dwellMs", 0)
    agent_memory.update_user_attention(zone, attention, dwell_ms)
    
    # ── Get memory-based context ───────────────────────────────────────────────
    mem_context = agent_memory.get_recommendation_context(zone)
    global_trends = agent_memory.get_global_trends()

    # ── Enrich with Tavily real-time data ─────────────────────────────────────
    insights = _fetch_tavily_insights(zone)

    # ── Enhanced Decision logic — rules + Tavily + Memory ────────────────────
    if attention == AttentionState.FOCUSED:
        discount  = 18 if insights["has_deal"] else 10
        urgency   = " · Limited stock!" if insights["urgency"] else ""
        
        # Memory boost: if user has shown sustained interest, increase confidence
        is_returning_interest = zone in mem_context.get("session_products", []) and \
                               zone in mem_context.get("user_interests", [])
        
        reasoning = (
            f"FOCUSED on {product['name']} ({dwell_ms/1000:.1f}s dwell). "
            f"Tavily: trending={insights['trending']}, deal={insights['has_deal']}{urgency}. "
            f"Memory: {'returning interest' if is_returning_interest else 'new interest'}. "
            f"→ Expand card + {discount}% offer."
        )
        tool_name = "expand_product_card"
        tool_args = {
            "product_id": zone,
            "dim_others": [p for p in PRODUCTS if p != zone],
            "zoom": 1.08,
        }
        # Confidence boost if user is engaged and trending
        base_confidence = 0.93 if insights["trending"] else 0.79
        confidence = min(base_confidence + (0.05 if is_returning_interest else 0), 0.98)

    elif attention == AttentionState.INTERESTED:
        # Memory-aware comparison: suggest products user has shown interest in
        primary_interests = mem_context.get("user_interests", [])
        compared_with = primary_interests[1] if len(primary_interests) > 1 else _get_related(zone)
        
        msg_snippet = insights['snippet'][:80]
        reasoning = (
            f"INTERESTED — exploring (saccade {metrics.get('saccadeRate', 0):.1f}/s). "
            f"Tavily: {msg_snippet}. "
            f"Memory: comparing with user interest {compared_with}. "
            f"→ Comparison {zone} vs {compared_with}."
        )
        tool_name = "show_comparison_table"
        tool_args = {"product_ids": [zone, compared_with]}
        confidence = 0.80

    elif attention == AttentionState.CONFUSED:
        # If user is confused, provide helpful, focused guidance
        insight_snippet = insights['snippet'][:100]
        msg = (
            f"Overwhelmed? Let me help! {product['name']}: {insight_snippet} "
            f"Click below to compare or ask questions."
        )
        reasoning = (
            f"CONFUSED — saccade={metrics.get('saccadeRate', 0):.1f}/s blink={metrics.get('blinkRate', 0):.0f}/m. "
            f"Memory: {'overwhelmed by too many options' if mem_context.get('is_confused') else 'needs guidance'}. "
            f"Tavily snippet injected. → Trigger assistant."
        )
        tool_name = "trigger_chatbot"
        tool_args = {"message": msg}
        # Higher confidence if we detect the pattern
        confidence = 0.92 if mem_context.get("is_confused") else 0.87

    else:  # DISTRACTED
        hook      = "scarcity" if insights["urgency"] else "flash_deal"
        discount  = 20 if insights["has_deal"] else 12
        reasoning = (
            f"DISTRACTED — velocity={metrics.get('velocity', 0):.3f}. "
            f"Tavily urgency={insights['urgency']}. "
            f"Memory: attention pattern={mem_context.get('attention_pattern')}. "
            f"→ {hook} hook on {product['name']}."
        )
        tool_name = "show_attention_hook"
        tool_args = {"product_id": zone, "hook_type": hook}
        confidence = 0.71

    return {
        **state,
        "reasoning":     reasoning,
        "selected_tool": tool_name,
        "tool_args":     tool_args,
        "confidence":    confidence,
    }


def _get_related(zone: str) -> str:
    return {"p1": "p2", "p2": "p1", "p3": "p4", "p4": "p3"}.get(zone, "p2")


# ─────────────────────────────────────────────────────────────────────────────
# Node 3: call_tool
# ─────────────────────────────────────────────────────────────────────────────
def call_tool(state: AgentState) -> AgentState:
    tool_name = state.get("selected_tool")
    if not tool_name:
        return {**state, "ui_action": None, "tool_result": "skipped"}

    tool_fn = TOOL_MAP.get(tool_name)
    if not tool_fn:
        return {**state, "ui_action": None, "tool_result": f"unknown tool: {tool_name}"}

    try:
        result    = tool_fn.invoke(state.get("tool_args", {}))
        ui_action = UIAction(tool=result["tool"], args=result["args"])
        return {
            **state,
            "ui_action":   ui_action,
            "tool_result": result.get("description", "ok"),
        }
    except Exception as e:
        return {**state, "ui_action": None, "tool_result": f"tool error: {e}", "error": str(e)}


# ─────────────────────────────────────────────────────────────────────────────
# Node 4: format_response  (pass-through — WS handler reads state directly)
# ─────────────────────────────────────────────────────────────────────────────
def format_response(state: AgentState) -> AgentState:
    return state


# ─────────────────────────────────────────────────────────────────────────────
# Router
# ─────────────────────────────────────────────────────────────────────────────
# ─────────────────────────────────────────────────────────────────────────────
# Router — decides whether to execute tool or skip
# ─────────────────────────────────────────────────────────────────────────────
def route_after_decide(state: AgentState) -> str:
    """Route based on tool selection and confidence"""
    if state.get("selected_tool") and state.get("should_act"):
        return "call_tool"
    return "format_response"
