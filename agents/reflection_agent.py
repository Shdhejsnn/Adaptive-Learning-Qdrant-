from datetime import datetime, timedelta
from core.qdrant_conn import get_qdrant_client

COLLECTION_NAME = "learning_memory"
DECAY_WARNING_DAYS = 15


class ReflectionAgent:
    def __init__(self, student_id: str):
        self.student_id = student_id

    def reflect(self):
        client = get_qdrant_client()

        results, _ = client.scroll(
            collection_name=COLLECTION_NAME,
            scroll_filter={
                "must": [
                    {"key": "memory_type", "match": {"value": "concept_mastery"}},
                    {"key": "student_id", "match": {"value": self.student_id}},
                ]
            },
            limit=100
        )

        weak = []
        learning = []
        stable = []
        decaying = []

        now = datetime.utcnow()

        for point in results:
            p = point.payload
            confidence = p["confidence_score"]
            last_seen = datetime.fromisoformat(p["last_seen"])
            days_idle = (now - last_seen).days

            concept_summary = {
                "concept_id": p["concept_id"],
                "confidence": confidence,
                "attempts": p["attempts"]
            }

            if days_idle >= DECAY_WARNING_DAYS and confidence > 0.4:
                decaying.append(concept_summary)

            if p["status"] == "weak":
                weak.append(concept_summary)
            elif p["status"] == "learning":
                learning.append(concept_summary)
            elif p["status"] in ["stable", "archived"]:
                stable.append(concept_summary)

        # 🔮 Decide next teaching priorities
        recommended_next = []

        if weak:
            recommended_next = sorted(
                weak,
                key=lambda x: x["confidence"]
            )[:2]
        elif learning:
            recommended_next = sorted(
                learning,
                key=lambda x: x["confidence"]
            )[:1]
        elif decaying:
            recommended_next = decaying[:1]

        return {
            "weak_concepts": weak,
            "learning_concepts": learning,
            "stable_concepts": stable,
            "decaying_concepts": decaying,
            "recommended_next": recommended_next
        }
