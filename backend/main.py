import json
import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from pydantic import BaseModel


# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise RuntimeError("GEMINI_API_KEY is not configured.")


# ============================================================
# GEMINI CLIENT
# ============================================================

client = genai.Client(api_key=GEMINI_API_KEY)


# ============================================================
# FASTAPI APP
# ============================================================

app = FastAPI(
    title="CodeMind AI Code Explainer API",
    description="Backend API for CodeMind",
    version="1.0.0",
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://codemind-a4da.onrender.com",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# REQUEST MODEL
# ============================================================

class CodeRequest(BaseModel):
    code: str
    language: str


# ============================================================
# ROOT / HEALTH
# ============================================================

@app.get("/")
def root():
    return {
        "message": "AI Code Explainer API is running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "CodeMind Backend"
    }


# ============================================================
# CODE EXPLANATION
# ============================================================

@app.post("/api/explain")
def explain_code(request: CodeRequest):

    if not request.code.strip():
        raise HTTPException(
            status_code=400,
            detail="Code cannot be empty."
        )

    prompt = f"""
You are CodeMind, an expert AI code explanation assistant.

Analyze the following {request.language} code.

Return ONLY valid JSON.
Do NOT use markdown.
Do NOT wrap the JSON in triple backticks.

The JSON must have exactly these fields:

{{
    "overview": "A short explanation of what the code does.",

    "logic": [
        "Step 1 of how the code works",
        "Step 2 of how the code works",
        "Step 3 of how the code works"
    ],

    "line_by_line": [
        {{
            "line": 1,
            "code": "code on this line",
            "explanation": "What this line does"
        }}
    ],

    "issues": [
        {{
            "severity": "low/medium/high",
            "title": "Issue title",
            "description": "Explanation of the issue"
        }}
    ],

    "complexity": {{
        "time": "Big-O time complexity",
        "space": "Big-O space complexity",
        "explanation": "Why this complexity applies"
    }},

    "improvements": [
        "Suggestion 1",
        "Suggestion 2"
    ]
}}

IMPORTANT:

1. Include every meaningful line of code in "line_by_line".
2. Use the actual line numbers from the supplied code.
3. Keep explanations beginner-friendly but technically accurate.
4. If there are no issues, return an empty array for "issues".
5. Do not add any fields outside the fields specified above.

Here is the code:

{request.code}
"""

    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash",
            contents=prompt,
        )

    except Exception as e:
        print("Gemini API error:", str(e))

        raise HTTPException(
            status_code=500,
            detail="Failed to generate AI analysis."
        )


    # ========================================================
    # GET GEMINI RESPONSE
    # ========================================================

    if not response.text:
        raise HTTPException(
            status_code=500,
            detail="Gemini returned an empty response."
        )

    response_text = response.text.strip()


    # ========================================================
    # CLEAN POSSIBLE MARKDOWN FENCES
    # ========================================================

    if response_text.startswith("```json"):
        response_text = response_text[7:]

    elif response_text.startswith("```"):
        response_text = response_text[3:]


    if response_text.endswith("```"):
        response_text = response_text[:-3]

    response_text = response_text.strip()


    # ========================================================
    # PARSE JSON
    # ========================================================

    try:
        analysis = json.loads(response_text)

    except json.JSONDecodeError as e:

        print("Gemini returned invalid JSON:")
        print(response_text)

        raise HTTPException(
            status_code=500,
            detail=f"Gemini returned invalid JSON: {str(e)}"
        )


    # ========================================================
    # RETURN TO FRONTEND
    # ========================================================

    return {
        "language": request.language,
        "code": request.code,
        "analysis": analysis
    }