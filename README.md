# Ofertas que valem ouro — Dashboard + Extensão

Curadoria de criativos vencedores da Biblioteca de Anúncios do Meta.

- **App (raiz do repositório):** dashboard que acompanha a evolução diária das ofertas.
- **`/extension`:** extensão do Chrome que minera as ofertas e alimenta o app.

## Site ao vivo (GitHub Pages)
Depois de subir este repositório e ativar o GitHub Pages (ver abaixo), o app fica em:
`https://SEU-USUARIO.github.io/SEU-REPO/`

## Publicar no GitHub Pages
1. Suba este repositório para o GitHub (veja os comandos no fim).
2. No GitHub: **Settings → Pages**.
3. Em **Source**, escolha **Deploy from a branch**, branch **main**, pasta **/(root)** → Save.
4. Aguarde 1–2 min e acesse o link que aparecer.

## Ligar a extensão ao site
A extensão já está autorizada a conversar com qualquer endereço `*.github.io`.
Depois que o app estiver no ar, instale a extensão (pasta `/extension`) e cadastre
ofertas colando a URL da Biblioteca Meta — os dados e a imagem vêm automaticamente.

## Estrutura
- `index.html`, `styles.css`, `app.js`, `store.js` — o web app
- `extension/` — a extensão do Chrome (Escala Detector)
