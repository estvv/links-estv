/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Public address of the portals, when it is not this site's own.
  readonly VITE_APP_URL?: string
}
