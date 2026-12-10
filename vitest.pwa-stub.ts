// Stand-in for the build-time `virtual:pwa-register/react` module, which only exists inside vite-plugin-pwa.
export function useRegisterSW() {
  return {
    needRefresh: [false, () => {}] as const,
    offlineReady: [false, () => {}] as const,
    updateServiceWorker: async () => {},
  }
}
