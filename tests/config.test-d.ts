import { defineConfig } from '../src/config'

defineConfig({
  bundleSize: {
    entry: { main: './src/index.ts', utils: './src/utils.ts' },
    badge: { color: 'green', style: 'flat' },
    main: { fileName: 'core', badge: { style: 'flat' } },
  },
})
defineConfig({ coverage: { badge: { color: 'red' } } })
// @ts-expect-error Entry must not be empty.
defineConfig({ bundleSize: { entry: {} } })
// @ts-expect-error Unknown entry settings must be rejected.
defineConfig({ bundleSize: { entry: { main: './src/index.ts' }, typo: { badge: { color: 'red' } } } })
// @ts-expect-error Entry names must not conflict with settings.
defineConfig({ bundleSize: { entry: { badge: './src/index.ts' } } })
// @ts-expect-error Badge styles must be valid.
defineConfig({ bundleSize: { entry: { main: './src/index.ts' }, main: { badge: { style: 'invalid' } } } })

// @ts-expect-error Labels belong in badge settings.
defineConfig({ label: 'shared' })
// @ts-expect-error Coverage labels belong in badge settings.
defineConfig({ coverage: { label: 'shared' } })
// @ts-expect-error Bundle labels belong in badge settings.
defineConfig({ bundleSize: { entry: { main: './main.ts' }, label: 'shared' } })
defineConfig({
  badge: { color: 'blue' },
  bundleSize: {
    entry: { main: './main.ts' },
    badge: { label: 'bundle' },
    main: { badge: { label: 'core' } },
  },
})

// @ts-expect-error Appearance belongs in command badge settings.
defineConfig({ color: 'green' })
// @ts-expect-error Appearance belongs in command badge settings.
defineConfig({ labelColor: 'gray' })
// @ts-expect-error Appearance belongs in command badge settings.
defineConfig({ style: 'flat' })

// @ts-expect-error Coverage appearance belongs in badge.
defineConfig({ coverage: { color: 'green' } })
// @ts-expect-error Coverage appearance belongs in badge.
defineConfig({ coverage: { labelColor: 'gray' } })
// @ts-expect-error Coverage appearance belongs in badge.
defineConfig({ coverage: { style: 'flat' } })
