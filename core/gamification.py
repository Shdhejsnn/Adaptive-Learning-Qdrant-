from datetime import datetime, timedelta
import uuid
from core.qdrant_conn import get_qdrant_client
from core.embeddings import embed_text

GAMIFICATION_COLLECTION = "gamification_data"

# Achievement badges
BADGES = {
    "first_step": {
        "name": "First Step",
        "description": "Learned your first concept",
        "icon": "🎯",
        "rarity": "common"
    },
    "week_warrior": {
        "name": "Week Warrior",
        "description": "Maintained 7-day learning streak",
        "icon": "🔥",
        "rarity": "uncommon"
    },
    "scholar": {
        "name": "Scholar",
        "description": "Mastered 5 concepts",
        "icon": "📚",
        "rarity": "uncommon"
    },
    "streak_master": {
        "name": "Streak Master",
        "description": "30-day learning streak",
        "icon": "⚡",
        "rarity": "rare"
    },
    "perfect_score": {
        "name": "Perfect Score",
        "description": "Got 100% on a quiz",
        "icon": "💯",
        "rarity": "rare"
    },
    "speed_reader": {
        "name": "Speed Reader",
        "description": "Learned 10 concepts in a day",
        "icon": "⚡",
        "rarity": "epic"
    },
    "legend": {
        "name": "Legend",
        "description": "Reached 1000 XP",
        "icon": "👑",
        "rarity": "legendary"
    }
}


def init_gamification_collection():
    """Initialize gamification collection if it doesn't exist"""
    client = get_qdrant_client()
    existing = [c.name for c in client.get_collections().collections]
    if GAMIFICATION_COLLECTION not in existing:
        from qdrant_client.models import VectorParams, Distance
        client.create_collection(
            collection_name=GAMIFICATION_COLLECTION,
            vectors_config=VectorParams(size=384, distance=Distance.COSINE)
        )


def get_user_gamification_stats(student_id: str):
    """Get gamification stats for a student"""
    client = get_qdrant_client()
    
    try:
        results = client.scroll(
            collection_name=GAMIFICATION_COLLECTION,
            scroll_filter={
                "must": [
                    {"key": "student_id", "match": {"value": student_id}},
                    {"key": "data_type", "match": {"value": "stats"}}
                ]
            },
            limit=1
        )
        
        if results[0]:
            return results[0][0]
        return None
    except:
        return None


def create_gamification_stats(student_id: str):
    """Create initial gamification stats for a student"""
    client = get_qdrant_client()
    
    today = datetime.utcnow().date().isoformat()
    
    payload = {
        "student_id": student_id,
        "data_type": "stats",
        "total_xp": 0,
        "level": 1,
        "current_streak": 0,
        "longest_streak": 0,
        "last_learning_date": None,
        "concepts_learned": 0,
        "concepts_mastered": 0,
        "quizzes_taken": 0,
        "perfect_quizzes": 0,
        "badges_earned": [],
        "created_at": datetime.utcnow().isoformat(),
        "updated_at": datetime.utcnow().isoformat()
    }
    
    vector = embed_text(f"{student_id} gamification stats")
    
    from qdrant_client.models import PointStruct
    point = PointStruct(
        id=str(uuid.uuid4()),
        vector=vector,
        payload=payload
    )
    
    client.upsert(collection_name=GAMIFICATION_COLLECTION, points=[point])
    return point


def add_xp(student_id: str, xp_amount: int, reason: str = "learning"):
    """Add XP to student"""
    stats_point = get_user_gamification_stats(student_id)
    
    if not stats_point:
        stats_point = create_gamification_stats(student_id)
    
    payload = dict(stats_point.payload)
    payload["total_xp"] += xp_amount
    
    # Level up calculation: 100 XP per level
    payload["level"] = (payload["total_xp"] // 100) + 1
    payload["updated_at"] = datetime.utcnow().isoformat()
    
    client = get_qdrant_client()
    vector = embed_text(f"{student_id} gamification stats")
    
    client.upsert(
        collection_name=GAMIFICATION_COLLECTION,
        points=[{
            "id": stats_point.id,
            "vector": vector,
            "payload": payload
        }]
    )
    
    return payload


def update_streak(student_id: str):
    """Update learning streak for a student"""
    stats_point = get_user_gamification_stats(student_id)
    
    if not stats_point:
        stats_point = create_gamification_stats(student_id)
    
    payload = dict(stats_point.payload)
    today = datetime.utcnow().date().isoformat()
    last_date = payload.get("last_learning_date")
    
    # Check if learning was already done today
    if last_date == today:
        return payload  # Already updated today
    
    # Check if streak should continue
    if last_date:
        last_date_obj = datetime.fromisoformat(last_date).date()
        today_obj = datetime.fromisoformat(today).date()
        days_since = (today_obj - last_date_obj).days
        
        if days_since == 1:
            # Continue streak
            payload["current_streak"] += 1
        elif days_since > 1:
            # Streak broken, reset
            payload["current_streak"] = 1
    else:
        # First time
        payload["current_streak"] = 1
    
    # Update longest streak
    if payload["current_streak"] > payload.get("longest_streak", 0):
        payload["longest_streak"] = payload["current_streak"]
    
    payload["last_learning_date"] = today
    payload["updated_at"] = datetime.utcnow().isoformat()
    
    client = get_qdrant_client()
    vector = embed_text(f"{student_id} gamification stats")
    
    client.upsert(
        collection_name=GAMIFICATION_COLLECTION,
        points=[{
            "id": stats_point.id,
            "vector": vector,
            "payload": payload
        }]
    )
    
    return payload


def unlock_badge(student_id: str, badge_id: str):
    """Unlock a badge for a student"""
    if badge_id not in BADGES:
        return None
    
    stats_point = get_user_gamification_stats(student_id)
    
    if not stats_point:
        stats_point = create_gamification_stats(student_id)
    
    payload = dict(stats_point.payload)
    
    # Check if already unlocked
    if badge_id in payload.get("badges_earned", []):
        return payload
    
    payload["badges_earned"].append(badge_id)
    payload["updated_at"] = datetime.utcnow().isoformat()
    
    # Award XP for badge
    payload["total_xp"] += 50
    payload["level"] = (payload["total_xp"] // 100) + 1
    
    client = get_qdrant_client()
    vector = embed_text(f"{student_id} gamification stats")
    
    client.upsert(
        collection_name=GAMIFICATION_COLLECTION,
        points=[{
            "id": stats_point.id,
            "vector": vector,
            "payload": payload
        }]
    )
    
    return payload


def check_and_award_badges(student_id: str, stats: dict):
    """Check which badges can be awarded based on current stats"""
    awarded = []
    current_badges = set(stats.get("badges_earned", []))
    
    # First concept
    if stats.get("concepts_learned", 0) >= 1 and "first_step" not in current_badges:
        unlock_badge(student_id, "first_step")
        awarded.append("first_step")
    
    # 5 concepts mastered
    if stats.get("concepts_mastered", 0) >= 5 and "scholar" not in current_badges:
        unlock_badge(student_id, "scholar")
        awarded.append("scholar")
    
    # 7-day streak
    if stats.get("current_streak", 0) >= 7 and "week_warrior" not in current_badges:
        unlock_badge(student_id, "week_warrior")
        awarded.append("week_warrior")
    
    # 30-day streak
    if stats.get("current_streak", 0) >= 30 and "streak_master" not in current_badges:
        unlock_badge(student_id, "streak_master")
        awarded.append("streak_master")
    
    # Perfect quiz score
    if stats.get("perfect_quizzes", 0) >= 1 and "perfect_score" not in current_badges:
        unlock_badge(student_id, "perfect_score")
        awarded.append("perfect_score")
    
    # 10 concepts in a day
    if stats.get("concepts_learned", 0) >= 10 and "speed_reader" not in current_badges:
        unlock_badge(student_id, "speed_reader")
        awarded.append("speed_reader")
    
    # 1000 XP
    if stats.get("total_xp", 0) >= 1000 and "legend" not in current_badges:
        unlock_badge(student_id, "legend")
        awarded.append("legend")
    
    return awarded
