# Contributing to Grimoire

Thank you for wanting to help with Grimoire. Whether you are fixing a typo, reporting a bug, or helping build a page of the book, you are welcome here. Please read the [Code of Conduct](CODE_OF_CONDUCT.md) before taking part.

## Before you start

- Look through existing issues and pull requests to see whether someone is already working on the same thing.
- **Found a bug?** Open an issue describing what happened, what you expected, and the steps to reproduce it. Screenshots or error messages are helpful.
- **Have an idea?** Open an issue describing the feature and why it would fit Grimoire.
- **Want to work on something?** Comment on the issue to say so, and wait for a maintainer to confirm before investing a lot of time. This keeps work from being duplicated.

Issues are enabled on the `CoderSilicon/Grimoire` repository. If the Issues tab is not available to you, contact the maintainers privately through the repository.

## Workflow

The project's default branch is `main`.

1. Fork the repository, or use your existing fork, and clone it locally.
2. Create a branch with a short, descriptive name, for example `docs/fix-typo` or `feature/glowing-pages`.
3. Make your changes and keep them focused on one issue or idea.
4. Run the project checks before opening a pull request:
   ```bash
   pnpm install
   pnpm lint
   pnpm build
   ```
   The project does not currently have an automated test script, so also describe any manual checks you performed.
5. Commit with a clear message explaining what changed.
6. Push the branch to your fork and open a pull request against `main` on `CoderSilicon/Grimoire`.

## Writing a good pull request

- Explain what changed and why, and link the related issue if there is one.
- Keep pull requests small enough to review comfortably.
- Mention how you tested the change, including screenshots for visual changes.
- Be open to feedback and happy to make revisions.
- Mark work that is still in progress as a draft.

## Keep secrets out

Never commit API keys, passwords, access tokens, `.env` files, or other credentials. Keep secrets in local environment variables or a local `.env` file that is not committed; the repository's `.gitignore` already ignores `.env*` files. If you accidentally commit a secret, remove it from the branch, rotate the secret immediately, and let the maintainers know.

## Questions

If something is unclear, ask in the related issue or pull request. For concerns about behavior, follow the reporting guidance in the [Code of Conduct](CODE_OF_CONDUCT.md).
