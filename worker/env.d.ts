// Von Vite beim Bauen ersetzt: true im Dev-Server und in Tests, false im veröffentlichten Build.
interface ImportMetaEnv {
  readonly DEV: boolean;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
