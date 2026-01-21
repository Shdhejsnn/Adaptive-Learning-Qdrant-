from datetime import datetime, timedelta
import uuid

from core.qdrant_conn import get_qdrant_client
from core.embeddings import embed_text
from qdrant_client.models import PointStruct

COLLECTION_NAME = "learning_memory"

DECAY_DAYS = 20
DECAY_AMOUNT = 0.05


# ----------------------------------------
# FETCH MEMORY
# ----------------------------------------
def get_concept_memory(student_id: str, concept_id: str):
    client = get_qdrant_client()

    results = client.scroll(
        collection_name=COLLECTION_NAME,
        scroll_filter={
            "must": [
                {"key": "memory_type", "match": {"value": "concept_mastery"}},
                {"key": "student_id", "match": {"value": student_id}},
                {"key": "concept_id", "match": {"value": concept_id}},
            ]
        },
        limit=1
    )

    if results[0]:
        return results[0][0]
    return None


# ----------------------------------------
# CREATE MEMORY
# ----------------------------------------
def create_concept_memory(student_id, subject, class_number, concept_id):
    client = get_qdrant_client()

    payload = {
        "memory_type": "concept_mastery",
        "student_id": student_id,
        "subject": subject,
        "class": class_number,
        "concept_id": concept_id,

        "attempts": 0,
        "correct_attempts": 0,
        "wrong_attempts": 0,

        "confidence_score": 0.3,
        "importance_score": 0.7,

        "status": "learning",
        "last_result": None,
        "last_seen": datetime.utcnow().isoformat(),
        "explanation": None,
        "explanation_generated_at": None
    }

    vector = embed_text(f"{subject} {concept_id}")

    point_id = str(uuid.uuid4())
    client.upsert(
        collection_name=COLLECTION_NAME,
        points=[{
            "id": point_id,
            "vector": vector,
            "payload": payload
        }]
    )

    # Return the point object with ID for consistency
    return PointStruct(id=point_id, vector=vector, payload=payload)


# ----------------------------------------
# APPLY DECAY
# ----------------------------------------
def apply_decay(payload):
    last_seen = datetime.fromisoformat(payload["last_seen"])
    now = datetime.utcnow()

    days_passed = (now - last_seen).days

    if days_passed >= DECAY_DAYS:
        steps = days_passed // DECAY_DAYS
        payload["confidence_score"] -= steps * DECAY_AMOUNT

    payload["confidence_score"] = round(
        max(0.0, payload["confidence_score"]), 2
    )

    return payload


# ----------------------------------------
# UPDATE MEMORY
# ----------------------------------------
def update_concept_memory(point, was_correct: bool):
    payload = point.payload

    payload = apply_decay(payload)

    payload["attempts"] += 1
    payload["last_seen"] = datetime.utcnow().isoformat()

    if was_correct:
        payload["correct_attempts"] += 1
        payload["confidence_score"] += 0.1
        payload["last_result"] = "correct"
    else:
        payload["wrong_attempts"] += 1
        payload["confidence_score"] -= 0.15
        payload["last_result"] = "wrong"

    payload["confidence_score"] = round(
        min(max(payload["confidence_score"], 0.0), 1.0), 2
    )

    # Lifecycle
    c = payload["confidence_score"]
    if c < 0.4:
        payload["status"] = "weak"
    elif c < 0.75:
        payload["status"] = "learning"
    elif c < 0.9:
        payload["status"] = "stable"
    else:
        payload["status"] = "archived"

    vector = embed_text(f"{payload['subject']} {payload['concept_id']}")

    client = get_qdrant_client()
    client.upsert(
        collection_name=COLLECTION_NAME,
        points=[{
            "id": point.id,
            "vector": vector,
            "payload": payload
        }]
    )

    return payload


# ----------------------------------------
# STORE & RETRIEVE EXPLANATIONS
# ----------------------------------------
def store_explanation(point, explanation: str):
    """Store generated explanation in concept memory"""
    if not point:
        return None
    
    payload = dict(point.payload)  # Create a copy to avoid reference issues
    payload["explanation"] = explanation
    payload["explanation_generated_at"] = datetime.utcnow().isoformat()

    vector = embed_text(f"{payload['subject']} {payload['concept_id']}")

    client = get_qdrant_client()
    
    try:
        client.upsert(
            collection_name=COLLECTION_NAME,
            points=[{
                "id": point.id,
                "vector": vector,
                "payload": payload
            }]
        )
    except Exception as e:
        print(f"[ERROR] Failed to store explanation: {e}")
        return None

    return payload


def get_explanation(student_id: str, concept_id: str):
    """Retrieve stored explanation for a concept"""
    memory = get_concept_memory(student_id, concept_id)
    
    if not memory:
        return None
    
    explanation = memory.payload.get("explanation")
    return explanation if explanation else None


def debug_get_concept_memory(student_id: str, concept_id: str):
    """Debug function to see what's stored"""
    memory = get_concept_memory(student_id, concept_id)
    if memory:
        return {
            "id": memory.id,
            "payload": memory.payload
        }
    return None
