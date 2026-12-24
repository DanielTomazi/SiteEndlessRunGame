# Pumpkin Run - Website

Site do **Pumpkin Run**, um endless runner de navegador. A página conta a lenda do jogo em uma cidade 3D guiada pela rolagem, apresenta os personagens, oferece um treino jogável e mostra o ranking dos jogadores.

- **Site:** [site-endless-run-game.vercel.app](https://site-endless-run-game.vercel.app/)
- **Jogo:** [pumpkin-run.vercel.app](https://pumpkin-run.vercel.app/)

![Tela inicial com Pumpkin correndo pela cidade e Jack Sombrio logo atrás](docs/inicio.webp)

## Por dentro do site

### A lenda em 3D

![Eclipse da Noite Eterna, com Vortex e Jack perseguindo Pumpkin](docs/lenda.webp)

A abertura é uma cena WebGL feita com Three.js. As casas são desenhadas por código e ficam em camadas de profundidade, com névoa, morcegos e brasas em shaders próprios. A rolagem dirige a câmera por quatro trechos da história: a cidade acorda, o feitiço cria Pumpkin, a Noite Eterna encobre a lua e a corrida começa.

### Personagens

![Ficha de Jack Sombrio com fundo vermelho](docs/personagens.webp)

Uma seleção de personagens no estilo dos jogos de luta. Cada escolha muda a cor da seção e mostra o papel do personagem e como lidar com ele. As abas também funcionam pelas setas do teclado, e a figura se inclina conforme o mouse.

### Treino jogável

![Pumpkin pulando sobre Jack no treino, com as teclas de pulo acesas](docs/treino.webp)

Uma versão curta do jogo em Canvas 2D, com os sprites originais. As teclas na tela acendem junto com as do teclado e também servem como botões. No celular, um toque pula e deslizar para baixo rasteja. O recorde fica salvo só no navegador e não entra no ranking.

### Ranking

![Pódio com os três primeiros colocados e a lista até a décima posição](docs/ranking.webp)

Pódio, lista dos dez melhores e busca por nome, com atualização a cada 30 segundos. Se a API sair do ar, o site mostra o último placar salvo no navegador ou um aviso com botão para tentar de novo. *Os nomes e pontos deste print são ilustrativos.*

### Equipe

![Painéis com as fotos da equipe, um deles aberto](docs/equipe.webp)

Painéis que se abrem com o mouse ou com o foco do teclado e levam ao LinkedIn de cada integrante.

### No celular

![Quatro telas do site no celular: início, personagem, ranking e menu](docs/mobile.webp)

O layout se adapta a partir de 320px. A cena 3D muda de enquadramento em telas verticais para manter o texto livre, a navegação vira um menu em tela cheia e o treino passa a responder a gestos.

## Outros recursos

- **Painel administrativo** em `/admin`, carregado sob demanda, para ocultar ou restaurar jogadores.
- **Contato** que abre uma issue já preenchida neste repositório.
- **Progresso da leitura** no cabeçalho, com Pumpkin correndo conforme a página rola.
- **Acessibilidade:** navegação por teclado, foco visível e respeito à preferência por menos movimento.
- **Desempenho:** o motor 3D é carregado depois do conteúdo, e as animações param quando saem da tela.

## Tecnologias

| Área | Ferramentas |
| --- | --- |
| Aplicação | Angular 22, TypeScript, Signals, RxJS |
| Visual | SCSS, animações ligadas à rolagem, View Transitions |
| Gráficos | Three.js, GLSL, Canvas 2D |
| Dados | API do ranking e JSONBin.io |
| Hospedagem | Vercel |

## Como rodar

É preciso ter o Node.js instalado, em uma versão compatível com o Angular 22.

```bash
cd EndlessRunSite
npm install
npm start
```

O site abre em `http://localhost:4200`. Para gerar a versão de produção, use `npm run build`.

## Estrutura

```text
EndlessRunSite/
  public/assets/       Sprites e fotos otimizados
  src/environments/    Endereços e configuração das APIs
  src/app/
    core/              Modelos, dados e serviços
    layout/            Cabeçalho e rodapé
    shared/            Sprites, casas da cidade e utilitários
    features/home/     Uma pasta para cada seção da página
    features/admin/    Painel administrativo
docs/                  Imagens deste README
```

## Projeto acadêmico

Desenvolvido para fins educacionais por estudantes de Ciência da Computação da Universidade Nove de Julho: Daniel Tomazi, Cynthia Ribamar, Marcio Galvão, Paulo Henrique e Vitor Carvalho.
