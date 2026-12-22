# Sala de Hannibal — pacote para o Antigravity

Tudo o que foi reunido até aqui para reconstruir/evoluir o site no Antigravity.

## Como usar

1. Descompacte este zip dentro da pasta do projeto no Antigravity.
2. Abra `PROMPT.md`, copie tudo abaixo da linha e cole como prompt inicial.
3. Os modelos 3D e as referências já estarão no workspace para o agente usar.

## Linguagens e stack recomendadas para este tipo de site

| Camada | Escolha | Por quê |
|---|---|---|
| Linguagem | **TypeScript** | Segurança de tipos num projeto 3D grande; é o padrão do ecossistema |
| App/interface | **Vite + React** | Build rápido, componentes para HUD/lightbox/upload |
| 3D/WebGL | **Three.js** via **@react-three/fiber** + **@react-three/drei** | A forma madura de fazer 3D no navegador; carrega GLB nativamente |
| Estilo da UI | **Tailwind CSS** | Interface sobreposta rápida e consistente |
| Estado | **Zustand** | Simples, combina com R3F |
| Fotos do dono | **IndexedDB** agora, **Supabase** depois | Sem backend na v1; caminho pronto para publicar para visitantes |
| Deploy | Build estático (Vercel/Netlify) | Site abre por link, sem servidor |

Evitar: Unity/Unreal/Godot (pesado para site), JavaScript puro (manutenção), backend próprio na v1 (desnecessário).

## Inventário do pacote

### modelos-3d/
- `cadeira_mesa.glb` (8,9 MB) — poltrona de couro marrom de trás da mesa; 362.652 triângulos, 0,80 × 1,29 × 0,87 m, materiais couro_marrom/costura/tachas/cromado/rodizio. **Não decimar.**
- `mesinha_caixa_lencos.glb` (254 KB) — mesinha de vidro/cromo com caixa de lenços; vai à esquerda.
- `mesinha_livro.glb` (215 KB) — mesinha de vidro/cromo com livro; vai à direita.

### referencias/
- `00-sala-hannibal-foto-original.jpg` — foto da sala que originou o projeto.
- `01-poltrona-chesterfield.jpg` — modelo das duas poltronas frente a frente.
- `02-previa-mesinhas.png` — prévia das duas mesinhas.
- `escritorio-render-386.jpg` … `391.jpg` — 6 renders do escritório de vários ângulos (layout, cortinas listradas, parede bordô, mesa de desenho, iluminação).

### PROMPT.md
Prompt completo e autossuficiente: stack, assets, layout da sala móvel a móvel, iluminação, navegação, fotos da mesa com upload, performance/robustez e critérios de aceite.

## Decisões já tomadas (não reabrir sem o Igor pedir)

- Visitante anda em primeira pessoa da entrada até a mesa; botão "Ir até a mesa" como atalho.
- 6 espaços de foto na mesa (2 emoldurados, 4 impressões), clicáveis com lightbox e legenda; dono troca pelas fotos dele pelo próprio site, com persistência.
- Chesterfields de couro conhaque **de frente uma para a outra**, caminho central livre.
- Poltrona de trás da mesa e mesinhas são os GLBs do Igor, fiéis aos arquivos.
- Iluminação escura cinematográfica dos renders, mas legível para andar.
- Interface em português.

## Problemas já enfrentados (para não repetir)

- Versão anterior deu **tela preta** e depois **"A sala 3D não conseguiu abrir neste aparelho agora"** no PC do Igor (GTX 1660): cena montada de forma síncrona sem tela de carregamento, GLBs carregando todos de uma vez e falha de modelo derrubando a página inteira. O PROMPT.md traz as proteções obrigatórias.
- Simplificar a poltrona de 363 mil para 57 mil triângulos fez ela deixar de parecer o modelo original. Carregar em segundo plano resolve o peso sem degradar.
- Correção posterior (após este pacote ser montado): a abertura foi refeita eliminando os suspeitos que só aparecem em navegador real — atributos quantizados/extensões glTF no GLB servido, contexto WebGL "sonda" criado e forçado a perder, primeiro frame síncrono no boot, PMREM sem proteção e contexto perdido tratado como fatal. A poltrona servida voltou a ter geometria idêntica à do arquivo original, mudando só texturas PNG→JPEG em resolução cheia e índices uint32→uint16. Esses pontos entraram como itens 7–9 da seção de robustez do PROMPT.md. A confirmação final depende do teste no PC do Igor, porque a auditoria automática roda WebGL por software, que já passava enquanto o PC falhava.

## O que NÃO está neste zip

O código da versão atual feita aqui no Muse: ela é um app hospedado com camada de dados (fotos salvas no servidor) e não é exportável como arquivos de projeto. Por isso o pacote traz o prompt completo de reconstrução + todos os assets e referências — no Antigravity o projeto nasce como código seu, editável e publicável onde quiser.
