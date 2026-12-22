# Sala de Hannibal — experiência 3D em primeira pessoa

TypeScript + Vite + React + Three.js (@react-three/fiber / drei) + Tailwind + Zustand.

## Rodar

```bash
npm install
npm run dev        # desenvolvimento
npm run build      # build estático em dist/ (Vercel/Netlify)
npm run preview    # testar o build
```

## Estrutura

- `public/models/` — GLBs originais (poltrona `cadeira_mesa.glb` sem decimação, mesinhas de vidro).
- `src/App.tsx` — telas, HUD, lightbox, modal "Colocar minhas fotos", escada de tentativas do renderer.
- `src/scene/` — `Sala`, `Moveis`, `ModelosGLB` (com reservas procedurais), `FotosDaMesa`, `Iluminacao`, `Jogador`.
- `src/photoStore.ts` — IndexedDB hoje; trocar as 3 funções por Supabase depois.
- `src/textures.ts` — texturas procedurais (piso, madeira, couro, tapete, cortinas, placeholders das fotos).

## Robustez

- `index.html` mostra "Preparando a sala…" antes do JS.
- GLBs carregam em segundo plano, cada um com ErrorBoundary + reserva procedural.
- Renderer em 3 degraus (completo → sem AA/sombras → DPR 1) antes da tela de erro com mensagem técnica.
- `webglcontextlost` mostra "Restaurando a sala…" (não é fatal).
- Environment 100% local (Lightformers), sem download de HDR, dentro de ErrorBoundary.
- Sombras estáticas (`shadowMap.autoUpdate = false`), livros instanciados, DPR com teto.

## Parâmetros de teste na URL

- `?enter=1` pula a tela inicial.
- `?preset=desk` já começa indo até a mesa.
