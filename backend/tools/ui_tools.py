# tools/ui_tools.py
# Tool definitions called by the LangGraph decision engine
# Each tool returns a dict that maps to a frontend UIAction

from langchain_core.tools import tool
from models.schemas import AttentionState


@tool
def expand_product_card(product_id: str, dim_others: list = [], zoom: float = 1.0) -> dict:
    """
    Expand a product card to show full details, size selector, and CTA.
    Use when user is FOCUSED on a specific product (high dwell time).

    Args:
        product_id:  ID of the product to expand (e.g. 'p1')
        dim_others:  List of product IDs to dim/fade out
        zoom:        Scale factor for the expanded card (default 1.0)
    """
    return {
        "tool": "expand_product_card",
        "args": {"product_id": product_id, "dim_others": dim_others, "zoom": zoom},
        "description": f"Expanded {product_id}, dimmed {dim_others}"
    }


@tool
def show_limited_offer(product_id: str, discount: int = 10, duration_sec: int = 300) -> dict:
    """
    Show a limited-time discount offer on a product.
    Use when user shows purchase intent (FOCUSED state, high dwell).

    Args:
        product_id:   Product to show offer on
        discount:     Discount percentage (1-80)
        duration_sec: How long to show the offer (seconds)
    """
    return {
        "tool": "show_limited_offer",
        "args": {"product_id": product_id, "discount": discount, "duration_sec": duration_sec},
        "description": f"Showing {discount}% offer on {product_id} for {duration_sec}s"
    }


@tool
def simplify_layout(density: str = "minimal") -> dict:
    """
    Simplify the page layout to reduce cognitive load.
    Use when user is CONFUSED (high saccade rate, elevated blink rate).

    Args:
        density: 'minimal' removes secondary content, 'normal' restores
    """
    return {
        "tool": "simplify_layout",
        "args": {"density": density},
        "description": f"Layout simplified to {density}"
    }


@tool
def show_comparison_table(product_ids: list) -> dict:
    """
    Show a side-by-side comparison of products.
    Use when CONFUSED — helps user make a decision.

    Args:
        product_ids: List of product IDs to compare
    """
    return {
        "tool": "show_comparison",
        "args": {"product_ids": product_ids},
        "description": f"Showing comparison for {product_ids}"
    }


@tool
def trigger_chatbot(message: str) -> dict:
    """
    Show the AI shopping assistant with a contextual opening message.
    Use when CONFUSED to guide the user.

    Args:
        message: Opening message for the chatbot
    """
    return {
        "tool": "trigger_chatbot",
        "args": {"message": message},
        "description": f"Chatbot triggered: {message[:40]}"
    }


@tool
def show_attention_hook(product_id: str, hook_type: str = "flash_deal") -> dict:
    """
    Show an attention-recapturing element when user is DISTRACTED.
    Use for DISTRACTED state to bring user back.

    Args:
        product_id: Product to feature in the hook
        hook_type:  'flash_deal' | 'social_proof' | 'scarcity'
    """
    return {
        "tool": "show_limited_offer",
        "args": {"product_id": product_id, "discount": 15, "duration_sec": 120},
        "description": f"Attention hook ({hook_type}) on {product_id}"
    }


@tool
def reset_ui() -> dict:
    """
    Reset the UI to default state — remove all overlays, offers, and expansions.
    Use when transitioning between states or after long DISTRACTED period.
    """
    return {
        "tool": "reset_ui",
        "args": {},
        "description": "UI reset to default state"
    }


# ── Tool registry ──────────────────────────────────────────────────────────────
ALL_TOOLS = [
    expand_product_card,
    show_limited_offer,
    simplify_layout,
    show_comparison_table,
    trigger_chatbot,
    show_attention_hook,
    reset_ui,
]

TOOL_MAP = {t.name: t for t in ALL_TOOLS}

# Tools available per attention state
STATE_TOOLS = {
    AttentionState.FOCUSED:    [expand_product_card, show_limited_offer],
    AttentionState.INTERESTED: [show_limited_offer, show_comparison_table],
    AttentionState.CONFUSED:   [simplify_layout, show_comparison_table, trigger_chatbot],
    AttentionState.DISTRACTED: [show_attention_hook, reset_ui],
}
