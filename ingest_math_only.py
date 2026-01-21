from pathlib import Path
from pypdf import PdfReader
from core.memory_store import store_memory
import os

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

# Get absolute path
project_root = Path("C:/Users/Skanda H M/Desktop/IITproj")
base_path = project_root / "data" / "NCERT"
subject_path = base_path / "class 6" / "mathematics"

print(f"Looking for PDFs in: {subject_path}")
print(f"Path exists: {subject_path.exists()}\n")

pdf_files = list(subject_path.glob("*.pdf"))
print(f"Found {len(pdf_files)} PDF files\n")

total = 0
for pdf_file in pdf_files:
    try:
        print(f"Processing {pdf_file.name}...")
        paragraphs = extract_paragraphs(pdf_file)
        print(f"  Extracted {len(paragraphs)} paragraphs")

        chapter_title = pdf_file.stem
        concept_id = chapter_title

        for idx, para in enumerate(paragraphs):
            anchored_text = f"""
Chapter: {chapter_title}
Class: 6
Subject: Mathematics

{para}
""".strip()

            store_memory({
                "memory_type": "ncert_knowledge",
                "subject": "Mathematics",
                "class": 6,
                "chapter": chapter_title,
                "concept_id": concept_id,
                "concept": f"{chapter_title}_para_{idx}",
                "text": anchored_text,
                "textbook_name": "NCERT Mathematics Class 6",
                "source": "ncert"
            })
        
        print(f"  Stored {len(paragraphs)} items")
        total += len(paragraphs)
    except Exception as e:
        print(f"  ERROR: {e}")
        continue

print(f"\nTotal Mathematics items ingested: {total}")
