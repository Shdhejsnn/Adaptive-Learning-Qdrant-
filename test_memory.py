#!/usr/bin/env python3
"""
Quick test to verify concept memory storage and retrieval
"""

from core.concept_memory import (
    create_concept_memory,
    get_concept_memory,
    get_explanation,
    store_explanation
)

# Test parameters
student_id = "TEST_STUDENT"
subject = "Mathematics"
class_number = 6
concept_id = "test_concept_123"

print("=" * 60)
print("CONCEPT MEMORY STORAGE TEST")
print("=" * 60)

# Step 1: Create memory
print("\n[STEP 1] Creating concept memory...")
point = create_concept_memory(student_id, subject, class_number, concept_id)
print(f"✓ Created memory with ID: {point.id}")
print(f"  Student: {student_id}")
print(f"  Concept: {concept_id}")

# Step 2: Retrieve memory
print("\n[STEP 2] Retrieving concept memory...")
memory = get_concept_memory(student_id, concept_id)
if memory:
    print(f"✓ Found memory with ID: {memory.id}")
    print(f"  Explanation: {memory.payload.get('explanation', 'None')}")
else:
    print("✗ Failed to retrieve memory!")
    exit(1)

# Step 3: Store explanation
print("\n[STEP 3] Storing explanation...")
test_explanation = "This is a test explanation for the concept."
result = store_explanation(memory, test_explanation)
if result:
    print(f"✓ Stored explanation")
    print(f"  Length: {len(test_explanation)} chars")
else:
    print("✗ Failed to store explanation!")
    exit(1)

# Step 4: Retrieve explanation
print("\n[STEP 4] Retrieving stored explanation...")
retrieved = get_explanation(student_id, concept_id)
if retrieved:
    print(f"✓ Retrieved explanation")
    print(f"  Content: {retrieved}")
    if retrieved == test_explanation:
        print(f"✓ Content matches!")
    else:
        print(f"✗ Content doesn't match!")
        exit(1)
else:
    print("✗ Failed to retrieve explanation!")
    exit(1)

print("\n" + "=" * 60)
print("ALL TESTS PASSED ✓")
print("=" * 60)
