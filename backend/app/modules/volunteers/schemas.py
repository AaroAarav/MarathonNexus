from pydantic import BaseModel

class ScanRequest(BaseModel):
    bib_number: str
