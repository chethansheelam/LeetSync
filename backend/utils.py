from datetime import date


def generate_file_path(
    problem_id,
    title_slug,
    challenge_date,
    language="python"
):

    extensions = {
        "python": "py",
        "python3": "py",
        "java": "java",
        "cpp": "cpp",
        "c": "c",
        "javascript": "js",
        "typescript": "ts",
        "csharp": "cs",
        "mysql": "sql"
    }

    if language not in extensions:
        raise ValueError("Unsupported programming language")

    extension = extensions[language]

    day = date.fromisoformat(challenge_date)

    year = day.year
    month = day.strftime("%m-%B")

    filename = (
        f"{int(problem_id):04d}-"
        f"{title_slug}.{extension}"
    )

    return f"{year}/{month}/{challenge_date}/{filename}"


def generate_commit_message(problem_id, title, challenge_date):

    return (
        f"solve: {problem_id}. {title} "
        f"({challenge_date})"
    )