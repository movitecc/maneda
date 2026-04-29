"""PyMuPDF-based PDF parser."""
import fitz  # PyMuPDF


def extract_pages(pdf_path: str) -> list[dict]:
    """Extract text from each page of a PDF.
    
    Returns list of {page: int (1-indexed), text: str}.
    """
    try:
        doc = fitz.open(pdf_path)
        pages = []
        for i, page in enumerate(doc):
            text = page.get_text("text")
            if text.strip():
                pages.append({"page": i + 1, "text": text})
        doc.close()
        return pages
    except Exception as e:
        print(f"PDF parse error: {e}")
        return []
