from pathlib import Path
from pypdf import PdfReader

# Test reading a math PDF
pdf_path = Path("C:/Users/Skanda H M/Desktop/IITproj/data/NCERT/class 6/mathematics/fegp107.pdf")

print(f"PDF exists: {pdf_path.exists()}")
print(f"PDF size: {pdf_path.stat().st_size} bytes")

try:
    reader = PdfReader(str(pdf_path))
    print(f"PDF pages: {len(reader.pages)}")
    
    text = []
    for i, page in enumerate(reader.pages):
        page_text = page.extract_text()
        text.append(page_text)
        print(f"  Page {i+1}: {len(page_text) if page_text else 0} chars")
    
    full_text = "\n".join(text)
    print(f"\nTotal text: {len(full_text)} chars")
    
    paragraphs = [
        p.strip()
        for p in full_text.split("\n\n")
        if len(p.strip()) > 200
    ]
    
    print(f"Paragraphs (>200 chars): {len(paragraphs)}")
    
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()
