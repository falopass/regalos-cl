# regalos-cl — Instrucciones del repositorio

- **No ejecutar checks ni servidores locales por defecto:** Diego decidió explícitamente no ejecutar `build`, `dev`, `test`, `typecheck`, `lint` ni comandos equivalentes (`npm run ...` / `pnpm ...`) en este repositorio, ni agregar suites de tests, salvo que lo pida de forma explícita.
- Revisa los cambios leyendo el código afectado; solo ejecuta `pnpm deploy` cuando corresponda publicar a Cloudflare Workers.
