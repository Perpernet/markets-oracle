import base64
import io
from typing import List, Optional

import pdfplumber
import camelot
import pytesseract
from pdf2image import convert_from_bytes
from PIL import Image
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Oraicle PDF Parser", version="1.0.0")


class IncomingFile(BaseModel):
  name: str
  type: Optional[str] = "application/pdf"
  data: str  # base64
  size: Optional[int] = None


class ParseRequest(BaseModel):
  files: List[IncomingFile]
  ocr_enabled: bool = True
  ocr_lang: str = "eng"


@app.get("/health")
def health():
  return {"ok": True}


@app.post("/parse")
def parse(req: ParseRequest):
  results = []
  total_pages = 0

  for f in req.files:
    try:
      raw = base64.b64decode(f.data)
      file_like = io.BytesIO(raw)

      pages_text: List[str] = []
      pages_count = 0
      with pdfplumber.open(file_like) as pdf:
        pages_count = len(pdf.pages)
        for page in pdf.pages:
          text = page.extract_text() or ""
          pages_text.append(text)

      combined = "\n\n".join(pages_text)

      # Try table extraction with Camelot (lattice+stream)
      tables_json = []
      try:
        file_like.seek(0)
        tmp_bytes = file_like.read()
        # Camelot works with files; use stream=True (fallback) from bytes
        # Write to a temporary in-memory like path using ghostscript/poppler tools
        # For simplicity in container, let camelot read by file path alternative is to skip if fails
        # Here we handle by catching exceptions; it's optional
        import tempfile
        with tempfile.NamedTemporaryFile(suffix=".pdf") as tmp:
          tmp.write(tmp_bytes)
          tmp.flush()
          # lattice for ruling-based tables
          try:
            t_lattice = camelot.read_pdf(tmp.name, flavor="lattice", pages="all")
            for t in t_lattice:
              tables_json.append(t.df.fillna("").values.tolist())
          except Exception:
            pass
          # stream for whitespace-based tables
          try:
            t_stream = camelot.read_pdf(tmp.name, flavor="stream", pages="all")
            for t in t_stream:
              tables_json.append(t.df.fillna("").values.tolist())
          except Exception:
            pass
      except Exception:
        pass

      # Optional OCR pass if enabled and text pages look mostly empty
      if req.ocr_enabled and pages_count > 0 and sum(len(p) for p in pages_text) < 50 * pages_count:
        try:
          file_like.seek(0)
          images = convert_from_bytes(file_like.read(), fmt="png")
          ocr_texts: List[str] = []
          for img in images:
            if not isinstance(img, Image.Image):
              img = Image.fromarray(img)
            ocr_texts.append(pytesseract.image_to_string(img, lang=req.ocr_lang) or "")
          if any(ocr_texts):
            combined = combined + "\n\n[OCR]\n" + "\n\n".join(ocr_texts)
        except Exception:
          pass
      total_pages += max(1, pages_count)

      # Compute naive confidence (length & tables presence)
      text_len = len(combined)
      confidence = min(1.0, 0.3 + (text_len / 20000.0) + (0.1 if tables_json else 0))

      # Simple per-document structured summary (first N lines, table count)
      lines = [ln.strip() for ln in combined.splitlines() if ln.strip()]
      summary = {
        "lines_preview": lines[:10],
        "tables": len(tables_json),
        "ocr_used": req.ocr_enabled and ("[OCR]" in combined),
      }

      results.append({
        "name": f.name,
        "size": f.size or len(raw),
        "type": f.type or "application/pdf",
        "content": combined,
        # Provide per-page text for paged viewers in the UI
        "pages_text": pages_text,
        "tables": tables_json,
        "metadata": {
          "pages": max(1, pages_count),
          "confidence": round(confidence, 3),
          "summary": summary
        },
        "success": True
      })
    except Exception as e:
      results.append({
        "name": f.name,
        "size": f.size or 0,
        "type": f.type or "application/pdf",
        "content": "",
        "metadata": {"pages": 0},
        "success": False,
        "error": str(e)
      })

  unit_price = 0.0015
  billing = {
    "request_id": f"pdf_{id(req)}",
    "cost_usd": round(total_pages * unit_price, 6),
    "files": len(req.files),
    "pages": total_pages,
    "unit_price_per_page": unit_price,
  }

  return {"success": True, "data": {"results": results}, "billing": billing}


