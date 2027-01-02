from backend.github_service import GitHubService
from backend.utils import (
    generate_file_path,
    generate_commit_message
)

github = GitHubService()

github.test_connection()

problem = {
    "id": 1,
    "title": "Two Sum",
    "slug": "two-sum",
    "date": "2026-12-30",
    "language": "python3",
    "code": """
class Solution:
    def twoSum(self, nums, target):
        seen = {}

        for i, num in enumerate(nums):
            complement = target - num

            if complement in seen:
                return [seen[complement], i]

            seen[num] = i
"""
}

file_path = generate_file_path(
    problem["id"],
    problem["slug"],
    problem["date"],
    problem["language"]
)

commit_message = generate_commit_message(
    problem["id"],
    problem["title"],
    problem["date"]
)

result = github.upload_file(
    file_path=file_path,
    content=problem["code"],
    message=commit_message
)

print("Sync status:", result["status"])