# Contributing

Install dependencies with `pnpm install --frozen-lockfile` and run `pnpm check:ci`.
CI checks lint, types, tests, build output, and the contents of the npm tarball on
Node 24 and 26. The package includes the self-contained skills under `skills/`.
There is no need to fetch skill instructions from an external service.

## Releases

The release workflow is adapted from undevice. A pushed `v*` tag must match the
version in `package.json`. Stable versions publish to `latest`; named prereleases
such as `0.2.0-beta.1` publish to `beta` and create a GitHub prerelease.
The workflow runs the same checks as CI before publishing with npm OIDC and
provenance, then creates a GitHub Release with generated notes.

Before the first automated release:

1. Set the correct GitHub repository URL in `package.json`. Its repository must
   match the repository running the publishing workflow for provenance.
2. In the npm package settings, add a GitHub Actions trusted publisher using the
   actual repository owner, repository name, and workflow filename `release.yml`.
   Leave the environment field empty: the workflow does not select an environment.
3. Enable the workflows in the repository. No NPM_TOKEN secret is required.
   If npm requires an initial manual publication to create the package, complete
   that setup before configuring its trusted publisher.

The maintainer updates the version, runs checks, commits, and pushes the matching
tag. These actions publish publicly; do them only when ready for a release.

## Dependency updates

Enable the Renovate GitHub App for this repository. The config groups npm updates
on the first day of each month and GitHub Actions updates on Mondays, using
UTC time. It permits at most two concurrent update PRs and one new PR
per hour. It does not automerge. Schedules limit when Renovate may create or
update branches; they do not control the App's internal polling frequency.
