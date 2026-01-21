from core.qdrant_conn import get_qdrant_client

if __name__ == "__main__":
    client = get_qdrant_client()

    collections = [c.name for c in client.get_collections().collections]
    
    # Delete learning_memory (stores NCERT + concept memory + cached explanations)
    if "learning_memory" in collections:
        client.delete_collection("learning_memory")
        print("✅ learning_memory collection deleted")
    
    # Delete gamification_data (to reset stats tied to old incorrect learning)
    if "gamification_data" in collections:
        client.delete_collection("gamification_data")
        print("✅ gamification_data collection deleted")
