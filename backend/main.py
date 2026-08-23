import os
import json

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai


# ============================================================
# LOAD ENVIRONMENT VARIABLES
# ============================================================

load_dotenv()


# ============================================================
# GEMINI CLIENT
# ============================================================

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


# ============================================================
# FASTAPI APP
# ============================================================

app = FastAPI(
    title="CodeMind AI Code Explainer API",
    description="Backend API for the CodeMind AI Code Explainer",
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
# ROOT ENDPOINT
# ============================================================

@app.get("/")
def root():
    return {
        "message": "AI Code Explainer API is running"
    }


# ============================================================
# CODE EXPLANATION ENDPOINT
# ============================================================

@app.post("/api/explain")
def explain_code(request: CodeRequest):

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

If there are no issues, return an empty array for "issues".

Keep explanations beginner-friendly but technically accurate.

Here is the code:

{request.code}
"""

    # ========================================================
    # CALL GEMINI
    # ========================================================

    response = client.models.generate_content(
        model="gemini-3.5-flash",
        contents=prompt,
    )


    # ========================================================
    # PARSE GEMINI RESPONSE
    # ========================================================

    response_text = response.text.strip()

    try:
        analysis = json.loads(response_text)

    except json.JSONDecodeError:

        # Gemini may occasionally return JSON inside
        # markdown code fences.

        cleaned = response_text

        if cleaned.startswith("```json"):
            cleaned = cleaned[len("```json"):]

        elif cleaned.startswith("```"):
            cleaned = cleaned[len("```"):]

        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]

        cleaned = cleaned.strip()

        analysis = json.loads(cleaned)


    # ========================================================
    # RETURN RESPONSE TO FRONTEND
    # ========================================================

    return {
        "language": request.language,
        "code": request.code,
        "analysis": analysis,
    }