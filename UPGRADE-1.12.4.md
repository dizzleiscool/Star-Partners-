# Star Partners 1.12.4 — AutoReview diagnostics
Replace the project files in your GitHub repository and redeploy Railway. No new database migration or required environment variable.
- Run /autoreview logs as a server manager to see errors and review IDs, including older HTTP-status failures.
- Submit fresh screenshot proof to see the specific error in the ticket and Railway deployment logs.
- Verify OPENAI_API_KEY, OPENAI_MODEL (default gpt-4.1-mini), API billing, and project model access.
- The OpenAI API has separate billing from ChatGPT subscriptions. No bot review-count quota is introduced.
- Failed AI reviews remain pending staff verification; no ad is automatically published on an AI error.
