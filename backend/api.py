import os
import secrets
import logging

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Header

from backend.schemas import Submission
from backend.github_service import GitHubService

from backend.utils import (
    generate_file_path,
    generate_commit_message
)

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("LeetSync")

API_KEY = os.getenv("LEETSYNC_API_KEY")

if not API_KEY:
    raise RuntimeError(
        "LEETSYNC_API_KEY is missing"
    )

app = FastAPI(
    title="LeetSync API",
    version="1.0.0",
    description="Sync LeetCode solutions to GitHub"
)


@app.get("/")
def home():

    return {
        "application": "LeetSync",
        "status": "running",
        "version": "1.0.0"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy"
    }


@app.post("/sync")
def sync_submission(
    submission: Submission,
    x_api_key: str = Header(default="")
):

    if not secrets.compare_digest(
        x_api_key, API_KEY
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid API key"
        )

    if not submission.code.strip():
        raise HTTPException(
            status_code=422,
            detail="Source code is empty"
        )

    try:

        challenge_date = (
            submission.challenge_date.isoformat()
        )

        file_path = generate_file_path(
            submission.problem_id,
            submission.slug,
            challenge_date,
            submission.language
        )

        commit_message = generate_commit_message(
            submission.problem_id,
            submission.title,
            challenge_date
        )

        github = GitHubService()

        result = github.upload_file(
            file_path,
            submission.code,
            commit_message
        )

        return {
            "status": result["status"],
            "submission_id": submission.submission_id,
            "problem": submission.title,
            "file_path": file_path,
            "commit_message": commit_message
        }

    except Exception:

        logger.exception("GitHub sync failed")

        raise HTTPException(
            status_code=502,
            detail="GitHub synchronization failed"
        )