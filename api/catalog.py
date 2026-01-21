"""
Catalog service - provides dynamic listing of available classes, subjects, and chapters
No hardcoding - everything is data-driven from the NCERT data structure
"""
from pathlib import Path
from qdrant_client.models import Filter, FieldCondition, MatchValue
from core.qdrant_conn import get_qdrant_client
from api.chapter_names import get_chapter_display_name


def get_available_classes():
    """Get all available classes from NCERT data directory"""
    base_path = Path("data/NCERT")
    if not base_path.exists():
        return []
    
    classes = []
    for class_dir in base_path.iterdir():
        if class_dir.is_dir() and class_dir.name.startswith("class"):
            try:
                class_num = int(class_dir.name.split()[-1])
                classes.append(class_num)
            except ValueError:
                continue
    
    return sorted(classes)


def get_available_subjects(class_number: int):
    """Get all available subjects for a given class"""
    base_path = Path("data/NCERT") / f"class {class_number}"
    if not base_path.exists():
        return []
    
    subjects = []
    for subject_dir in base_path.iterdir():
        if subject_dir.is_dir():
            subjects.append({
                "id": subject_dir.name,
                "name": subject_dir.name.capitalize(),
                "description": f"Learn {subject_dir.name.capitalize()} for Class {class_number}"
            })
    
    return subjects


def get_available_chapters(class_number: int, subject: str):
    """Get all available chapters/concepts for a class and subject"""
    # First try to get from NCERT data directory
    base_path = Path("data/NCERT") / f"class {class_number}" / subject
    chapters = []
    
    if base_path.exists():
        # Get from PDF files
        for pdf_file in base_path.glob("*.pdf"):
            chapter_id = pdf_file.stem
            # Convert filename to readable name using mapping
            chapter_name = get_chapter_display_name(chapter_id)
            chapters.append({
                "id": chapter_id,
                "name": chapter_name
            })
    
    # Also check Qdrant for ingested chapters
    try:
        client = get_qdrant_client()
        results, _ = client.scroll(
            collection_name="learning_memory",
            scroll_filter={
                "must": [
                    {"key": "memory_type", "match": {"value": "ncert_knowledge"}},
                    {"key": "class", "match": {"value": class_number}},
                    {"key": "subject", "match": {"value": subject.capitalize()}}
                ]
            },
            limit=1000
        )
        
        # Extract unique chapters
        seen_chapters = {ch["id"] for ch in chapters}
        for point in results:
            chapter_id = point.payload.get("chapter", "")
            if chapter_id and chapter_id not in seen_chapters:
                chapter_name = get_chapter_display_name(chapter_id)
                chapters.append({
                    "id": chapter_id,
                    "name": chapter_name
                })
                seen_chapters.add(chapter_id)
    except Exception as e:
        print(f"Error querying Qdrant: {e}")
    
    # Remove duplicates and sort
    unique_chapters = {}
    for ch in chapters:
        if ch["id"] not in unique_chapters:
            unique_chapters[ch["id"]] = ch
    
    return sorted(unique_chapters.values(), key=lambda x: x["id"])


def get_revision_queue(student_id: str, class_number: int):
    """Get concepts that need revision based on decay and weak status"""
    from agents.reflection_agent import ReflectionAgent
    
    agent = ReflectionAgent(student_id)
    reflection = agent.reflect()
    
    revision_concepts = []
    
    # Add weak concepts
    for concept in reflection.get("weak_concepts", []):
        revision_concepts.append({
            "concept_id": concept["concept_id"],
            "confidence": concept["confidence"],
            "status": "weak",
            "reason": "Needs practice"
        })
    
    # Add decaying concepts
    for concept in reflection.get("decaying_concepts", []):
        revision_concepts.append({
            "concept_id": concept["concept_id"],
            "confidence": concept["confidence"],
            "status": "decaying",
            "reason": "Needs revision (forgetting)"
        })
    
    # Sort by confidence (lowest first - most urgent)
    revision_concepts.sort(key=lambda x: x["confidence"])
    
    return revision_concepts
