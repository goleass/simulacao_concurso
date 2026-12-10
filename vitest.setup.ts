import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest has no globals, so Testing Library does not unmount between tests on its own.
afterEach(cleanup)
