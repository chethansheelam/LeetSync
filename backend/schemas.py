from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class Submission(BaseModel):

    submission_id: str = Field(
        pattern=r"^\d+$"
    )

    problem_id: str = Field(
        pattern=r"^\d+$"
    )

    title: str = Field(
        min_length=1,
        max_length=300
    )

    slug: str = Field(
        pattern=r"^[a-z0-9-]+$",
        max_length=200
    )

    difficulty: Literal[
        "Easy", "Medium", "Hard"
    ]

    challenge_date: date

    language: Literal[
        "python", "python3",
        "java", "cpp", "c",
        "javascript", "typescript",
        "csharp", "mysql"
    ]

    code: str = Field(
        min_length=1,
        max_length=200000
    )

    status: Literal["Accepted"]

    runtime: str | None = None

    memory: str | None = None