# Contributing to LUMA Studio

Thanks for taking the time to improve LUMA Studio.

## Before opening a change

- Check existing issues and pull requests to avoid duplicate work.
- For substantial changes, open an issue first to discuss the intended behavior.
- Keep language syntax, parser/compiler behavior, runtime behavior, and IDE behavior consistent.
- Do not describe a feature as supported unless it is implemented and covered by an appropriate test.

## Development workflow

1. Create a focused branch from `main`.
2. Make the smallest coherent change.
3. Add or update tests for changed behavior, especially parser, compiler, runtime, and editor behavior.
4. Run the checks defined by the repository's `package.json` and CI workflow.
5. Update documentation and examples when syntax or behavior changes.
6. Open a pull request with the motivation, implementation summary, test results, and known limitations.

## Pull request expectations

- Keep unrelated refactoring out of feature and bug-fix pull requests.
- Include a minimal reproducible example for language bugs.
- Never commit credentials, generated build output, or personal data.
- Report failed or skipped checks honestly; do not mark an unverified test as passing.
