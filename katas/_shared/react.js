// Testing Library for the React katas, with automatic cleanup between tests.
import { afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

export * from '@testing-library/react';
