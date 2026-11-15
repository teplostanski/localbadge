import type { CoverageMap } from '@vitest/istanbul-lib-coverage'
import { type Reporter, startVitest } from 'vitest/node'

export const getCoveragePercent = async (cwd: string = process.cwd()): Promise<number> => {
  let linesPercent: number | undefined

  const coverageReporter: Reporter = {
    onCoverage(coverage: unknown) {
      const pct = (coverage as CoverageMap).getCoverageSummary().lines.pct
      if (typeof pct !== 'number') {
        throw new Error('Vitest coverage "lines": Unknown')
      }
      linesPercent = pct
    },
  }

  await startVitest([], {
    root: cwd,
    run: true,
    reporters: ['dot', coverageReporter],
    silent: true,
    coverage: {
      enabled: true,
      clean: false,
      reporter: [],
      reportOnFailure: true,
    },
  })

  if (linesPercent === undefined) {
    throw new Error('Vitest did not provide coverage data')
  }

  return linesPercent
}
