from pathlib import Path
from pypdf import PdfReader

from core.memory_store import store_memory


def extract_paragraphs(pdf_path: Path):
    reader = PdfReader(str(pdf_path))
    text = []

    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text.append(page_text)

    full_text = "\n".join(text)

    # Split by blank lines → paragraphs
    paragraphs = [
        p.strip()
        for p in full_text.split("\n\n")
        if len(p.strip()) > 200   # ignore tiny junk
    ]

    return paragraphs


def ingest_class_subject(base_path: Path, class_number: int, subject: str):
    subject_path = base_path / f"class {class_number}" / subject
    
    print(f"Looking for PDFs in: {subject_path}")
    print(f"Path exists: {subject_path.exists()}")

    pdf_files = list(subject_path.glob("*.pdf"))
    print(f"Found {len(pdf_files)} PDF files")
    
    total_stored = 0
    for pdf_file in pdf_files:
        try:
            print(f"  Ingesting {pdf_file.name}")

            paragraphs = extract_paragraphs(pdf_file)
            print(f"    Extracted {len(paragraphs)} paragraphs")

            chapter_title = pdf_file.stem  # PDF filename is the concept_id (e.g., "fegp102")
            
            # Use the PDF filename as concept_id directly (it's already the proper format)
            concept_id = chapter_title

            for idx, para in enumerate(paragraphs):
                anchored_text = f"""
Chapter: {chapter_title}
Class: {class_number}
Subject: {subject.capitalize()}

{para}
""".strip()

                store_memory({
                    "memory_type": "ncert_knowledge",
                    "subject": subject.capitalize(),
                    "class": class_number,
                    "chapter": chapter_title,
                    "concept_id": concept_id,
                    "concept": f"{chapter_title}_para_{idx}",
                    "text": anchored_text,
                    "textbook_name": f"NCERT {subject.capitalize()} Class {class_number}",
                    "source": "ncert"
                })
            print(f"    Stored {len(paragraphs)} items")
            total_stored += len(paragraphs)
        except Exception as e:
            print(f"    ERROR processing {pdf_file.name}: {e}")
            continue
    
    print(f"  Total stored for {subject}: {total_stored}")
    return total_stored


if __name__ == "__main__":
    # Use absolute path from project root
    import os
    project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    BASE = Path(project_root) / "data" / "NCERT"

    print("Ingesting NCERT data for Class 6...")
    print(f"Data directory: {BASE}\n")
    
    science_count = ingest_class_subject(BASE, 6, "science")
    print()
    math_count = ingest_class_subject(BASE, 6, "mathematics")
    
    total = science_count + math_count
    print(f"\nTotal items ingested: {total}")
    print("✓ Smart NCERT ingestion complete for Class 6")
