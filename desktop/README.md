# ResoluteFlow para PC (app desktop)

O aplicativo de PC **é o próprio site**. A janela abre a interface publicada do
ResoluteFlow, então tudo o que existe no site está aqui, sem cópia e sem atraso:

- trilho lateral (Início, Histórico, Favoritos, Diretório, Ferramentas, Painel, Perfil, Atalhos, Sobre)
- faixa de abas, barra de endereço, guia privada, biblioteca, menu de comandos
- nova aba com busca, sites em destaque, ferramentas rápidas, recentes e favoritos
- diretório de sites `.Resolute`, ferramentas internas, painel administrativo e do Owner
- editor de sites, DevTools completo, configurações, som e efeitos
- a mesma conta `@Resolute.flow`, o mesmo histórico e os mesmos favoritos

Como é a mesma tela do site, qualquer publicação nova aparece na próxima abertura
— não existe uma segunda interface para manter em dia.

## Instalador único (.exe)

O app é distribuído como **um arquivo só**: `ResoluteFlow-Setup-1.0.0.exe`, com
ícone próprio (`build/icon.png`), nome, descrição e atalho na área de trabalho e
no menu Iniciar.

**No pacote baixado do site:** abra `Instalar ResoluteFlow.cmd`. Ele instala o
Node.js se faltar, gera o instalador e já abre — depois disso você pode guardar o
`.exe` e instalar em outros PCs sem precisar de nada.

**Com o projeto em mãos:**

```bash
cd desktop
npm install
npm run dist
```

O instalador sai em `desktop/dist/ResoluteFlow-Setup-1.0.0.exe`.

**Sem PC com Windows:** o arquivo `.github/workflows/instalador.yml` gera o mesmo
`.exe` no GitHub Actions — envie esta pasta para um repositório, rode a ação
`instalador` e baixe o artefato (ou publique uma tag `v1.0.0` para ele ir para as
releases).

## Rodando direto do código

Precisa do [Node.js 20+](https://nodejs.org). No terminal:

```bash
cd desktop
npm install
npm start
```

## Estrutura

| arquivo | o que é |
| --- | --- |
| `main.js` | processo principal: janela, atalhos nativos, devtools, links externos, memória da janela |
| `renderer/index.html` | tela de espera exibida quando não há conexão (volta ao site sozinha) |
| `build/icon.png` | ícone do app (512×512), usado no instalador, no atalho e na janela |
| `package.json` | nome, descrição e as opções do instalador (NSIS, atalhos, ícone) |

## Atalhos nativos

- **F12** ou **Ctrl+Shift+I** — Ferramentas do desenvolvedor
- **F5** / **Ctrl+R** — recarregar (com **Shift**, ignorando o cache)
- os demais atalhos (`Ctrl+T`, `Ctrl+W`, `Ctrl+L`, `Ctrl+K`…) são os do próprio site

## Limites conhecidos

- Conteúdo protegido por DRM (Netflix, Spotify Web) pede o módulo Widevine, que não vem
  por padrão no Electron.
- Sites que recusam incorporação são lidos no modo leitura do ResoluteFlow, como no site.
