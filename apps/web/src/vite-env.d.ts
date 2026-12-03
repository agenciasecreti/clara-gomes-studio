/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  /** 'true' mostra os usuários de demonstração no login (só ambiente local). */
  readonly VITE_MOSTRAR_ACESSO_DEMO?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
