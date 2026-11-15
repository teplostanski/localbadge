---
name: localbadge-ci
description: Integrate localbadge coverage badge generation into GitHub Actions or other CI. Use when replacing hosted coverage badge services or deciding how to persist a generated SVG; use localbadge-coverage for styling and API configuration.
---

# Coverage badges in CI

Inspect the project's workflow, package manager and Vitest configuration before
editing. Use its existing installation and Node setup. Vitest and
@vitest/coverage-v8 must have matching versions, at least 5.1.0.

After dependency installation, run:

```sh
pnpm exec localbadge coverage --output-dir .github/badges --file-name coverage
```

This command already runs the tests with coverage. Avoid adding another identical
test run solely to produce the badge. It does not upload results to a service.
A dry run executes tests but does not persist a badge.

A README link to `.github/badges/coverage.svg` reads the file from the repository,
not from the runner. A generated runner file or downloadable Actions artifact
does not update that README badge. Agree on how the SVG will be persisted before
adding write credentials or automatic commits. Do not create commits or PRs unless
the user has authorized them. Keep untrusted pull-request runs read-only.

For an initial verification, use `--dry-run --debug-config` to inspect the selected
settings and test the calculation. To generate an artifact, omit `--dry-run` and
use the project's artifact upload step with the actual output path. Report whether
the result is only an artifact or has been made available to the README.
