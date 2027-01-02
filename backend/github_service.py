import os
import base64
import requests
from dotenv import load_dotenv

load_dotenv()


class GitHubService:

    def __init__(self):
        self.token = os.getenv("GITHUB_TOKEN")
        self.owner = os.getenv("GITHUB_OWNER")
        self.repo = os.getenv("GITHUB_REPO")
        self.branch = os.getenv("GITHUB_BRANCH", "main")

        if not all([self.token, self.owner, self.repo]):
            raise ValueError("Missing GitHub credentials")

        self.base_url = (
            f"https://api.github.com/repos/"
            f"{self.owner}/{self.repo}"
        )

        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Accept": "application/vnd.github+json"
        }

    def test_connection(self):
        response = requests.get(
            self.base_url,
            headers=self.headers,
            timeout=15
        )

        response.raise_for_status()

        print("GitHub connection successful!")
        print("Repository:", response.json()["full_name"])

    def get_file(self, file_path):
        url = f"{self.base_url}/contents/{file_path}"

        response = requests.get(
            url,
            headers=self.headers,
            params={"ref": self.branch},
            timeout=15
        )

        if response.status_code == 404:
            return None

        response.raise_for_status()

        return response.json()

    def upload_file(self, file_path, content, message):

        url = f"{self.base_url}/contents/{file_path}"

        existing_file = self.get_file(file_path)

        encoded_content = base64.b64encode(
            content.encode("utf-8")
        ).decode("utf-8")

        payload = {
            "message": message,
            "content": encoded_content,
            "branch": self.branch
        }

        if existing_file is not None:

            old_content = base64.b64decode(
                existing_file["content"]
            ).decode("utf-8")

            if old_content == content:
                print("Skipped: Solution already exists")
                return {"status": "skipped"}

            payload["sha"] = existing_file["sha"]
            action = "updated"

        else:
            action = "created"

        response = requests.put(
            url,
            headers=self.headers,
            json=payload,
            timeout=15
        )

        response.raise_for_status()

        print(f"File {action} successfully!")
        print("File:", file_path)

        return {
            "status": action,
            "data": response.json()
        }