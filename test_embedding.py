from core.embeddings import embed_text
from core.qdrant_conn import get_qdrant_client

# Test embedding
text = "Explain fractions"
try:
    embedding = embed_text(text)
    print(f"Embedding successful")
    print(f"Embedding size: {len(embedding)}")
    print(f"First 5 values: {embedding[:5]}")
except Exception as e:
    print(f"Embedding failed: {e}")
    import traceback
    traceback.print_exc()

# Try a simple search
try:
    client = get_qdrant_client()
    results = client.search(
        collection_name="learning_memory",
        query_vector=embedding,
        limit=3,
        with_payload=True,
        query_filter={
            "must": [
                {"key": "memory_type", "match": {"value": "ncert_knowledge"}},
                {"key": "subject", "match": {"value": "Mathematics"}},
                {"key": "class", "match": {"value": 6}}
            ]
        }
    )
    print(f"\nSearch results: {len(results)}")
    for i, result in enumerate(results):
        print(f"\n  Result {i+1}:")
        print(f"    Score: {result.score}")
        print(f"    Subject: {result.payload.get('subject')}")
        print(f"    Text preview: {result.payload.get('text')[:80]}...")
except Exception as e:
    print(f"Search failed: {e}")
    import traceback
    traceback.print_exc()
