from core.embeddings import embed_text
from core.qdrant_conn import get_qdrant_client

# Test embedding
text = "Explain fractions"
embedding = embed_text(text)

client = get_qdrant_client()

# Try without filter first
print("1. Searching WITHOUT filters:")
results = client.search(
    collection_name="learning_memory",
    query_vector=embedding,
    limit=5,
    with_payload=True
)
print(f"   Results: {len(results)}")
for i, result in enumerate(results[:3]):
    print(f"   {i+1}. Score: {result.score}, Type: {result.payload.get('memory_type')}, Subject: {result.payload.get('subject')}")

# Try with memory_type filter only
print("\n2. Searching WITH memory_type=ncert_knowledge filter:")
results = client.search(
    collection_name="learning_memory",
    query_vector=embedding,
    limit=5,
    with_payload=True,
    query_filter={
        "must": [
            {"key": "memory_type", "match": {"value": "ncert_knowledge"}}
        ]
    }
)
print(f"   Results: {len(results)}")

# Try with subject filter
print("\n3. Searching WITH subject=Mathematics filter:")
results = client.search(
    collection_name="learning_memory",
    query_vector=embedding,
    limit=5,
    with_payload=True,
    query_filter={
        "must": [
            {"key": "memory_type", "match": {"value": "ncert_knowledge"}},
            {"key": "subject", "match": {"value": "Mathematics"}}
        ]
    }
)
print(f"   Results: {len(results)}")

# Try with all filters (the problematic one)
print("\n4. Searching WITH all filters (memory_type, subject, class):")
results = client.search(
    collection_name="learning_memory",
    query_vector=embedding,
    limit=5,
    with_payload=True,
    query_filter={
        "must": [
            {"key": "memory_type", "match": {"value": "ncert_knowledge"}},
            {"key": "subject", "match": {"value": "Mathematics"}},
            {"key": "class", "match": {"value": 6}}
        ]
    }
)
print(f"   Results: {len(results)}")
if results:
    for i, result in enumerate(results[:3]):
        print(f"   {i+1}. Score: {result.score}")
        print(f"      Text: {result.payload.get('text')[:100]}...")
