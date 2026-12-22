# PROMPT PARA O ANTIGRAVITY — Sala de Hannibal 3D interativa

Cole tudo abaixo da linha no Antigravity, com esta pasta (modelos-3d/ e referencias/) dentro do workspace do projeto.

---

Crie um site 3D interativo em primeira pessoa: o visitante entra no escritório/biblioteca do Hannibal Lecter (série Hannibal), anda pela sala e chega até a mesa central, onde há imagens/fotos sobre a mesa que ele pode clicar para ampliar. O dono do site poderá trocar essas imagens depois por fotos próprias, direto pelo site.

## Stack obrigatória (linguagens e bibliotecas adequadas para este tipo de site)

- **TypeScript** como linguagem principal (nada de JavaScript puro).
- **Vite + React** para o app e a interface (HUD, telas, lightbox, upload).
- **Three.js** como motor 3D/WebGL, via **@react-three/fiber** (R3F) e **@react-three/drei** (useGLTF, PointerLockControls ou controle próprio, Environment, etc.).
- **Tailwind CSS** para a interface 2D sobreposta (telas, botões, legendas).
- **Zustand** para estado global simples (posição/modo, fotos da mesa, lightbox aberto).
- Persistência das fotos: comece com **IndexedDB** no navegador (sem backend); estruture o código com uma camada `photoStore` para depois trocar por **Supabase** (Storage + tabela) sem mudar a cena.
- Deploy alvo: build estático (Vercel/Netlify). Sem backend próprio na v1.
- Não use Unity/Unreal/Godot nem exportação de jogo: é um site, tem que abrir rápido no navegador do PC e do celular.

Comandos de referência:
`npm create vite@latest sala-hannibal -- --template react-ts`
`npm i three @react-three/fiber @react-three/drei zustand`
`npm i -D tailwindcss @tailwindcss/vite` (ou a configuração atual do Tailwind)

## Assets que já existem nesta pasta (use de verdade, não recrie)

Em `modelos-3d/` (copie para `public/models/` do projeto e carregue com useGLTF/GLTFLoader):

1. `cadeira_mesa.glb` — poltrona de couro marrom do Hannibal, 8,9 MB, 362.652 triângulos, 123 meshes, materiais `couro_marrom` (com textura), `costura`, `tachas`, `cromado`, `rodizio`. Escala real em metros: 0,80 larg. × 1,29 alt. × 0,87 prof., origem no chão.
   - **NÃO simplifique/decime esta poltrona**: uma tentativa anterior reduziu para 57 mil triângulos e ela deixou de parecer o modelo original. Mantenha geometria, materiais e texturas fiéis. Otimização permitida só sem perda visual (texturas JPEG de alta qualidade, compressão de entrega).
   - Ela fica **atrás da mesa principal, centrada sobre o tapete, de frente para quem entra** (encosto para a lareira).
2. `mesinha_caixa_lencos.glb` — mesinha redonda de vidro e cromo com caixa de lenços preta, 254 KB, 0,57 × 0,89 × 0,56 m. Fica ao lado da poltrona Chesterfield da **esquerda**.
3. `mesinha_livro.glb` — mesma mesinha com livro preto de páginas amareladas, 215 KB, 0,57 × 0,74 × 0,56 m. Fica ao lado da Chesterfield da **direita**.
   - Nas duas: alça/haste cromada para trás, abertura da base em C voltada para a poltrona, vidro transparente de verdade (sem escurecer a cena, cuidar da ordem de transparência).

Em `referencias/` estão as imagens-guia: foto original da sala, a poltrona Chesterfield, a prévia das mesinhas e 6 renders do escritório de vários ângulos. Use-as como referência visual de layout, móveis, cores e iluminação. Não use essas imagens como textura da cena.

## A sala (layout e fidelidade)

- Sala retangular ampla, pé-direito duplo, **mezanino/biblioteca** em volta (fundo e laterais) com guarda-corpo fino de metal claro com travessas em X, estantes de madeira escura lotadas de livros antigos coloridos e caixas de arquivo na prateleira inferior do mezanino.
- **Arcos góticos suaves verde-escuros** sob o mezanino, colunas duplas finas verde-escuras com capitéis.
- Paredes verde-sálvia/cinza-esverdeado escuro; **uma parede lateral inteira em vermelho escuro/bordô** com quadros emoldurados em preto e branco e um sofá/chaise azul-claro capitonê encostado nela.
- Piso de **tábuas largas de madeira clara acinzentada**, correndo no sentido do comprimento.
- Parede atrás de quem entra: **duas janelas altas e estreitas com cortinas longas listradas** em faixas horizontais largas vermelho escuro e branco/cinza, luz fria difusa pelas frestas; **escada de madeira** encostada levando ao mezanino; **chaise longue azul-marinho** com almofada sob as janelas.
- Fundo: **lareira escura larga** com quadros pequenos e castiçais sobre o manto, porta cinza-esverdeada fechada à direita, outra porta na parede lateral.
- **Mesa principal** de madeira escura avermelhada, tampo grosso, sobre **tapete persa grande** vermelho/creme/preto bem detalhado. Atrás dela, a poltrona `cadeira_mesa.glb`.
- Sobre a mesa: luminária de latão articulada de base redonda pesada **acesa**, relógio de mesa redondo dourado, livro aberto de páginas amareladas, pilhas de livros antigos (capas verde, preta, marrom), tinteiro preto duplo, caneta, pequeno ovo de pedra sobre base dourada — e os **6 espaços de foto** integrados entre esses objetos.
- **Duas poltronas Chesterfield** de couro conhaque/marrom avermelhado brilhante, totalmente capitonê com botões, braços rolados, tachas douradas na frente dos braços, pés de madeira escura com rodízios de latão (ver `referencias/01-poltrona-chesterfield.jpg`), posicionadas **uma de frente para a outra** nas laterais do tapete, com as mesinhas de vidro ao lado de cada uma e o **caminho central livre** da entrada até a mesa.
- **Mesa secundária de desenho** à esquerda da principal, com folhas de desenho anatômico/arquitetônico espalhadas, luminária de chão articulada preta e um refletor de estúdio ao lado.
- Armário alto antigo de madeira escura (armoire), cômoda, estantes laterais com livros, armário-biblioteca com portas de vidro, mesinha redonda com cadeiras de madeira e **busto branco** de escultura, **estatueta de cervo** sobre pedestal, cadeiras de madeira encostadas nas paredes, quadros/gravuras emoldurados (preto e branco, anatomia, arquitetura), incluindo um quadro escuro com colar desenhado perto das janelas.
- Materiais com textura: madeira com veios, couro gasto brilhante, papel amarelado, latão polido, vidro, tecido das cortinas e da chaise. Livros podem ser instanciados (InstancedMesh) ou texturas procedurais — nada de milhares de objetos individuais.

## Iluminação e clima

- Cena escura e cinematográfica como nos renders: penumbra geral fria esverdeada, **poças de luz quente** da luminária de latão sobre a mesa e de abajures ao fundo, luz fria fraca das janelas listradas, sombras suaves e profundas, leve poeira no ar (partículas) se não pesar.
- Escuro, mas **legível**: o visitante precisa enxergar o caminho, a mesa e as fotos ao se aproximar. Um pouco mais claro que os renders (que são quase pretos).
- Elegante e inquietante, sem terror barato nem gore.

## Navegação (andar pela sala)

- O visitante começa perto da entrada, de frente para a mesa (como na foto original).
- PC: **WASD/setas** para andar + arrastar o mouse para olhar (pointer lock opcional ao clicar, sem prender o usuário; ESC libera).
- Celular: **joystick virtual** + arrastar para olhar.
- **Colisão simples** (AABB/cápsula) com mesa, poltronas, mesinhas, paredes, estantes e demais móveis: não atravessar móveis nem sair da sala. Circulação livre ao redor da mesa.
- Botão discreto **"Ir até a mesa"** que move a câmera suavemente até em frente à mesa, e botão para voltar à entrada (acessibilidade/mobile).
- Tela inicial curta e elegante em português: título, botão "Entrar na sala" e instruções de controles.
- Altura dos olhos ~1,6 m, movimento suave com aceleração/desaceleração leves, sem balanço de cabeça exagerado.

## As imagens na mesa (coração do site)

- **6 espaços de imagem** sobre a mesa: 2 emoldurados em pé e 4 como impressões/fotos deitadas, visíveis ao se aproximar.
- Clicar/tocar numa imagem abre **lightbox** com a imagem ampliada e legenda; fechar com clique fora, botão ou ESC.
- Modo do dono **"Colocar minhas fotos"**: para cada espaço, enviar imagem do dispositivo, trocar, remover e editar a legenda. Salvar no IndexedDB (camada `photoStore` preparada para Supabase depois), de forma que as fotos continuem lá ao recarregar.
- Enquanto não houver foto do dono, placeholders elegantes no clima da sala (desenhos anatômicos antigos, cervo, natureza-morta, arquitetura clássica — gerados/desenhados, sem fotos protegidas da série), claramente substituíveis.

## Performance e robustez (lições de uma versão anterior que falhou)

Estes pontos são obrigatórios, porque uma versão anterior deu **tela preta** e depois **erro ao abrir** no PC do dono (Ryzen 5 3600 + GTX 1660, hardware de sobra — era bug de abertura, não falta de potência):

1. **Nunca tela preta**: mostrar "Preparando a sala…" desde o primeiro instante; a interface (HTML/React) aparece antes da cena 3D ser construída.
2. **Carregamento assíncrono e progressivo**: a sala abre primeiro; os GLBs (principalmente a poltrona de 8,9 MB) carregam em segundo plano e substituem reservas procedurais simples quando prontos. Nada de montar a cena inteira de forma síncrona bloqueando o primeiro frame.
3. **Falha isolada**: se um GLB falhar ao carregar/parsear, só ele fica com a reserva procedural e a sala abre normalmente. Só uma falha real de contexto WebGL pode mostrar tela de erro — e essa tela deve exibir também o **erro técnico real** (nome + mensagem, texto pequeno e copiável) e um botão "Tentar de novo".
4. **Renderer em escada de tentativas**: se a criação do contexto falhar, tentar configurações mais simples (sem antialias, pixelRatio 1, sem sombras) antes de desistir; tratar `webglcontextlost` com restauração.
5. **Orçamento de performance**: pixelRatio com teto (ex.: máx. 1,75 no PC, 1,5 no celular), sombras estáticas sem recalcular a cada frame (`shadowMap.autoUpdate = false` com `needsUpdate` quando algo muda), poucas luzes com sombra (1–2), livros instanciados, qualidade adaptativa automática em aparelhos fracos — mas **sem degradar a poltrona do dono** como padrão.
6. Testar a abertura do zero (cache limpo) em navegador real de PC e celular, não só em ambiente de teste com WebGL por software. Atenção: na versão anterior a auditoria com WebGL por software (SwiftShader) passava enquanto o navegador real do PC falhava — passar no ambiente de teste **não** prova que abre no PC.
7. **Não criar contexto WebGL "sonda"** para testar suporte e forçar a perda dele (`WEBGL_lose_context`): isso pode envenenar a criação do contexto real no mesmo navegador. Detecte suporte sem criar/destruir contextos, ou crie só o contexto que será usado.
8. **GLB servido sem extensões nem atributos quantizados**: se otimizar a entrega da poltrona, mantenha a geometria idêntica à do arquivo original (362.652 triângulos, 185.670 vértices, 123 meshes/materiais) e mude só o que não altera a aparência nem exige extensão do loader — texturas PNG→JPEG de alta qualidade em resolução cheia e índices uint32→uint16 quando couber. Nada de `KHR_draco_mesh_compression`, `EXT_meshopt_compression` ou quantização de atributos sem testar no navegador real do dono. Versão simplificada da poltrona só como reserva para aparelho fraco detectado, nunca como padrão no PC.
9. **Ambiente/iluminação com proteção**: geração de PMREM/environment map dentro de try/catch com fallback (luzes simples) — falha de PMREM não pode derrubar a abertura. `webglcontextlost` deve mostrar aviso "Restaurando a sala…" e restaurar automaticamente, nunca ser tratado como erro fatal de primeira.

## Estrutura sugerida do projeto

```
sala-hannibal/
  public/models/        (os 3 GLBs)
  src/
    App.tsx             (telas, HUD, lightbox, upload)
    scene/
      Sala.tsx          (arquitetura, mezanino, paredes, piso)
      Moveis.tsx        (mesa, Chesterfields, estantes, props)
      ModelosGLB.tsx    (poltrona e mesinhas com reserva procedural)
      FotosDaMesa.tsx   (6 espaços clicáveis)
      Iluminacao.tsx
      Jogador.tsx       (movimento, olhar, colisões, joystick)
    store.ts            (zustand)
    photoStore.ts       (IndexedDB hoje, Supabase depois)
  index.html            (com fallback "Preparando a sala…" embutido)
```

## Critérios de aceite

- Abre sem tela preta no PC e no celular; dá para andar da entrada até a mesa e ao redor dela sem atravessar móveis.
- A poltrona atrás da mesa é o modelo `cadeira_mesa.glb` fiel ao arquivo; as mesinhas são os GLBs, lenços à esquerda e livro à direita.
- As Chesterfield ficam de frente uma para a outra, caminho central livre.
- As 6 imagens da mesa abrem em lightbox; o dono consegue trocar por fotos próprias e elas persistem ao recarregar.
- Visual reconhecível como o escritório dos renders: mezanino, cortinas listradas, parede bordô, mesa de desenho, luz baixa cinematográfica.
- Interface toda em português, mínima, sem poluir a imersão.

Trabalhe em etapas verificáveis: 1) esqueleto Vite+React+TS+R3F com tela de carregamento e uma sala vazia navegável; 2) arquitetura e iluminação; 3) móveis procedurais e Chesterfields; 4) GLBs com reserva e carregamento progressivo; 5) fotos da mesa + lightbox + upload; 6) polimento de performance e testes de abertura. Ao fim de cada etapa, rode o build e confirme que abre.
