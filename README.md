# Stante — Catálogo Digital Pessoal

Catálogo digital pessoal para pesquisar filmes, séries e desenhos da coleção física de DVDs e localizar a posição exata de cada título na estante real.

## Estrutura do Projeto

```text
STANTE-VIRTUAL-OFICIAL/
├── index.html            # Página principal (na raiz do projeto)
├── manifest.json         # Configuração PWA (ícones e metadados)
├── css/
│   └── style.css         # Estilos da interface
├── js/
│   ├── catalog-data.js   # Lista de filmes, séries, categorias e coleções
│   ├── app.js            # Lógica de busca, filtros, carrossel, modal e roleta
│   └── firebase.js       # Integração com Firebase (perfis e avaliações)
├── img/
│   ├── covers/           # Capas e banners dos filmes, séries e coleções
│   └── icons/            # Logos e ícones do aplicativo (PWA / favicon)
├── fonts/                # Fontes locais (se necessário no futuro)
├── mockups/              # Arquivos de mockup/design (PSDs mantidos localmente)
└── OLDs/                 # Versões antigas arquivadas para referência
```

## Como Adicionar Novos Filmes

1. Salve a imagem da capa em `img/covers/`.
2. Adicione o item correspondente no array `movies` em `js/catalog-data.js`, usando o caminho `img/covers/nome-do-arquivo.jpg`.
