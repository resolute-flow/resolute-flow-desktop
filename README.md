# Resolute Flow — Desktop

Empacotador desktop do Resolute Flow. O instalador gerado abre o app publicado
(https://resolute-flow.base44.app) em uma janela própria e cria um atalho na
Área de Trabalho.

## Gerar o instalador

O instalador é produzido pelo GitHub Actions (Windows). Depois de rodar a rotina
**Build Windows Installer**, baixe o artefato **ResoluteFlow-Installer** na aba
Actions do repositório: dentro dele está o arquivo `ResoluteFlow-Installer.exe`.

Para gerar na sua máquina (Windows), com Node instalado:

```bash
npm install
npm run dist
```

O arquivo aparece na pasta `dist`.
