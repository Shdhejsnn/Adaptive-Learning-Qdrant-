from core.qdrant_conn import get_qdrant_client

client = get_qdrant_client()

# Check collections
collections = [c.name for c in client.get_collections().collections]
print(f"Collections: {collections}\n")

# Check learning_memory collection
if "learning_memory" in collections:
    try:
        # Get first 5 points to see what's stored
        points, _ = client.scroll("learning_memory", limit=5)
        print(f"learning_memory has {len(points)} points (showing first 5):")
        for i, point in enumerate(points):
            print(f"\n  Point {i+1}:")
            print(f"    Memory Type: {point.payload.get('memory_type')}")
            print(f"    Subject: {point.payload.get('subject')}")
            print(f"    Class: {point.payload.get('class')}")
            print(f"    Concept ID: {point.payload.get('concept_id')}")
            text = point.payload.get('text', '')
            print(f"    Text preview: {text[:80]}...")
    except Exception as e:
        print(f"Error scrolling collection: {e}")
        print("Trying count instead...")
        try:
            count_result = client.count("learning_memory")
            print(f"learning_memory has {count_result.count} points total")
        except Exception as e2:
            print(f"Error counting: {e2}")
else:
    print("learning_memory collection does not exist!")

if "gamification_data" in collections:
    print(f"\ngamification_data exists")
else:
    print("\ngamification_data collection does not exist")
