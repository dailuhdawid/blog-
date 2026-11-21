# Plural — Blog de Design por adageovb

Projeto acadêmico de blog editorial criado por **Ada (`adageovb`)**, designer de Brasília, desenvolvido em HTML5 semântico, CSS3 puro (variáveis CSS por página, Flexbox e Grid, *mobile first*) e JavaScript puro (sem frameworks e sem build), seguindo fielmente as artboards dos arquivos `blog ada.ai` e `BLOG.ai`.

---

## Link público (Vercel)

- Produção: https://plural-adageovb.vercel.app

---

## Como editar o blog visualmente (Pages CMS + GitHub + Vercel)

O projeto já está configurado com **`.pages.yml`** e arquivos JSON em **`data/`** (`data/album.json`, `data/sobre.json` e `data/linguagens/*.json`) para edição 100% visual pelo navegador usando o **Pages CMS** (gratuito):

1. Crie um repositório no **GitHub** (pode ser privado ou público) e envie os arquivos da pasta `blog-adageovb`.
2. No painel da **Vercel**, conecte o projeto `plural-adageovb` a esse repositório do GitHub (em *Settings → Git*).
3. Acesse https://app.pagescms.org, faça login com o **GitHub** e selecione o repositório.
4. Pronto! No menu lateral do Pages CMS aparecem 7 painéis prontos (**Álbum da semana**, **Sobre & Contato** e as **5 Linguagens**) com upload direto de imagens para `assets/img/`. Cada clique em **Save** dispara automaticamente uma nova publicação na Vercel!

---

## Como rodar localmente

1. Abra a pasta `blog-adageovb`.
2. Dê um duplo clique em `index.html` para abrir diretamente no navegador.

---

## Estrutura de pastas

```text
blog-adageovb/
├── index.html          # Primeira tela ("Plural" + círculo giratório com tracinhos) + Prancha 1 + 5 cards + Álbum da semana
├── post.html           # Páginas/abas individuais das 5 linguagens (?id=) com navegação Anterior / Próxima
├── sobre.html          # Seção "Quem está por trás disso" (Ada / adageovb) e ficha individual
├── contato.html        # Página de contato com formulário validado e canais diretos
├── 404.html            # Página 404
├── README.md           # Documentação do projeto
├── css/
│   └── style.css       # Variáveis por página (--bg, --texto, --destaque), Bitcount com hierarquia por peso e animações
├── js/
│   ├── posts.js        # Base das 5 linguagens (Publicitária, Fotográfica, Documental, Poética e Ficção)
│   └── main.js         # Partículas "Plural", palavra "design", 20 bolhas pretas, polaroid no scroll, abas e formulários
└── assets/
    └── img/            # Imagens extraídas diretamente do arquivo blog ada.ai
```

---

## Decisões de design e interatividade

### 1. Primeira página minimalista com círculo giratório (`index.html`)
- A primeira tela exibe apenas a palavra **Plural** parada e legível no centro de um círculo grande com marcações radiais (tracinhos finos girando continuamente em loop suave via CSS, respeitando `prefers-reduced-motion`).
- Hover e toque sobre **Plural** dispersam a palavra em partículas no `<canvas>` e a recompõem suavemente.

### 2. Navegação por abas (uma página por linguagem)
- Menu fixo e visível em todas as páginas (carrossel horizontal no mobile), destacando a aba ativa na cor da própria linguagem.
- Ao final de cada linguagem, botões **← Anterior** e **Próxima →** na ordem **Publicitária → Fotográfica → Documental → Poética → Ficção** (sem botão "Anterior" na primeira e sem "Próxima" na última).

### 3. Tipografia única em `Bitcount Prop Single`
- Todo o site utiliza **`Bitcount Prop Single`** (`wght@200;300;400;500`), diferenciando cada nível apenas pelo peso: `--peso-detalhe: 200`, `--peso-titulo: 300`, `--peso-subtitulo: 400`, `--peso-menu: 400`, `--peso-corpo: 500`.

### 4. Destaques das 5 linguagens e Contato
- **Publicitária (`#3CD261` + `#000000`):** 20 bolhas pretas sutis flutuando ao fundo, barras pretas removidas do painel esquerdo e retângulos pretos de composição na análise.
- **Fotográfica (`#000000`):** polaroids limpas sem contorno, queda/rotação guiada pelo scroll e vídeos recomendados do Gawx.
- **Documental (`#FFFFFF`):** estética limpa com artes ASCII e evolução do ícone do Instagram.
- **Poética (`#0068FF`):** capa de *Blonde* limpa direto sobre o fundo azul (clicável para *"Nights"* no Spotify) + seção analítica original sobre *"Nights"* (sem letras ou traduções) com botão **"Ver a letra"**.
- **Ficção (`#6B1010` + `#F05A23`):** curadoria semanal de pôsteres alternativos, contato `@fromkieran` no X e seção **Meu Letterboxd**.
- **Contato:** disponível no rodapé de todas as páginas e em `contato.html` com e-mail (`adageovb@gmail.com`) e Instagram (`@adageovb`).
