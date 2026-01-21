from core.qdrant_conn import get_qdrant_client

client = get_qdrant_client()

# Get all ncert_knowledge points
points, _ = client.scroll("learning_memory", limit=100)

# Group by subject
subjects = {}
for point in points:
    if point.payload.get('memory_type') == 'ncert_knowledge':
        subj = point.payload.get('subject')
        if subj not in subjects:
            subjects[subj] = 0
        subjects[subj] += 1

print("Subjects in NCERT data:")
for subj, count in subjects.items():
    print(f"  '{subj}': {count} items")

# Also show a sample point
print("\nSample NCERT point:")
for point in points:
    if point.payload.get('memory_type') == 'ncert_knowledge':
        print(f"  Subject field: '{point.payload.get('subject')}'")
        print(f"  Class field: {point.payload.get('class')} (type: {type(point.payload.get('class'))})")
        print(f"  Memory type: '{point.payload.get('memory_type')}'")
        break
