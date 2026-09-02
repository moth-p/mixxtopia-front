import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// Merged onto the real build config rather than restated, so the `@` alias and the
// plugin list are inherited from one place. Keeping this in its own file - instead of
// a `test` block inside vite.config.ts - keeps test settings out of what CI builds.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      // jsdom rather than node: nothing here needs a DOM today, but the data specs
      // import modules that may reach for one, and a missing global reads as a
      // confusing type error rather than a clear failure.
      environment: 'jsdom',

      // Unit specs are colocated with the module they cover. `e2e/` is Playwright's
      // and must never be picked up here - the two runners share the word "test".
      include: ['src/**/*.test.{ts,tsx}'],

      // `globals` stays OFF deliberately. Specs import describe/it/expect from
      // 'vitest' explicitly, which is what lets tsconfig.json's `types` array stay
      // ["node"] - no `vitest/globals` entry, so the app's own type surface is
      // unchanged by the test setup.
      globals: false,

      coverage: {
        provider: 'v8',
        // Only the pure modules are unit-testable; reporting coverage over the
        // components would show a low number that means nothing, since their
        // behaviour is covered by Playwright instead.
        include: [
          'src/flight/path.ts',
          'src/events/reel.ts',
          'src/i18n/segment.ts',
          'src/theme/accent.ts',
          'src/game/catch.ts',
        ],
        reporter: ['text', 'lcov'],
      },
    },
  }),
)
