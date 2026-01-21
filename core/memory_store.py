from qdrant_client.models import VectorParams, Distance, PointStruct, Filter, FieldCondition, MatchValue
from datetime import datetime
import uuid

from core.qdrant_conn import get_qdrant_client
from core.embeddings import embed_text

COLLECTION_NAME = "learning_memory"
VECTOR_SIZE = 384


def init_memory_collection():
    client = get_qdrant_client()

    existing = [c.name for c in client.get_collections().collections]
    if COLLECTION_NAME not in existing:
        client.create_collection(
            collection_name=COLLECTION_NAME,
            vectors_config=VectorParams(
                size=VECTOR_SIZE,
                distance=Distance.COSINE
            )
        )


def store_memory(payload: dict):
    client = get_qdrant_client()
    vector = embed_text(payload["text"])

    point = PointStruct(
        id=str(uuid.uuid4()),
        vector=vector,
        payload={
            **payload,
            "timestamp": datetime.utcnow().isoformat()
        }
    )

    client.upsert(
        collection_name=COLLECTION_NAME,
        points=[point]
    )

def retrieve_memory(
    query_text: str,
    subject: str,
    class_number: int,
    concept_id: str = None,
    limit: int = 5
):
    print("→ Retrieving memory...")
    client = get_qdrant_client()

    print("→ Creating query embedding...")
    query_vector = embed_text(query_text)

    # Build filter using proper Qdrant FieldCondition
    must_conditions = [
        FieldCondition(
            key="memory_type",
            match=MatchValue(value="ncert_knowledge")
        ),
        FieldCondition(
            key="subject",
            match=MatchValue(value=subject.capitalize())
        ),
        FieldCondition(
            key="class",
            match=MatchValue(value=class_number)
        )
    ]
    
    # If concept_id provided, filter by it for more specific results
    if concept_id:
        must_conditions.append(
            FieldCondition(
                key="concept_id",
                match=MatchValue(value=concept_id)
            )
        )
        print(f"→ Searching for concept_id: {concept_id} in subject: {subject.capitalize()}")
    else:
        print(f"→ Searching for subject: {subject.capitalize()}, class: {class_number}")

    print("→ Querying Qdrant...")
    results = client.search(
        collection_name=COLLECTION_NAME,
        query_vector=query_vector,
        limit=limit,
        with_payload=True,
        query_filter=Filter(must=must_conditions)
    )

    # If concept_id filter returned nothing, fallback to subject+class search (without concept_id)
    if not results and concept_id:
        print(f"→ No results for concept_id, trying subject + class filter...")
        must_conditions = [
            FieldCondition(
                key="memory_type",
                match=MatchValue(value="ncert_knowledge")
            ),
            FieldCondition(
                key="subject",
                match=MatchValue(value=subject.capitalize())
            ),
            FieldCondition(
                key="class",
                match=MatchValue(value=class_number)
            )
        ]
        results = client.search(
            collection_name=COLLECTION_NAME,
            query_vector=query_vector,
            limit=limit,
            with_payload=True,
            query_filter=Filter(must=must_conditions)
        )

    print(f"→ Retrieved {len(results)} results")
    return results

def retrieve_student_memory(
    student_id: str,
    concept_id: str
):
    client = get_qdrant_client()

    results = client.search(
        collection_name=COLLECTION_NAME,
        query_vector=embed_text(concept_id),
        limit=1,
        with_payload=True,
        query_filter={
            "must": [
                {"key": "memory_type", "match": {"value": "student_memory"}},
                {"key": "student_id", "match": {"value": student_id}},
                {"key": "concept_id", "match": {"value": concept_id}}
            ]
        }
    )

    return results[0].payload if results else None

  

