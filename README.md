# Analisador de Conformidade Publicitária — Apostas (Jogo Responsável / SPA-MF)

Aplicação web que recebe imagens de peças publicitárias (posts, banners, stories, landing pages) e gera um parecer automatizado de conformidade com o Jogo Responsável e a regulamentação brasileira de apostas de quota fixa.

A análise é executada pelo modelo da Anthropic. A chave de API fica **somente no servidor** (variável de ambiente) e nunca é exposta ao navegador. O `public/index.html` é o app; o `server.js` serve o app e faz o proxy seguro para a API.

---

## Pré-requisitos

- Node.js 18 ou superior (usa o `fetch` nativo).
- Uma chave de API da Anthropic (`ANTHROPIC_API_KEY`). Obtida em console.anthropic.com.

---

## Rodar localmente

```bash
npm install
export ANTHROPIC_API_KEY="sua-chave-aqui"   # no Windows: set ANTHROPIC_API_KEY=...
npm start
```

Acesse `http://localhost:3000`.

Para usar um arquivo `.env`, copie `.env.example` para `.env` e preencha a chave (carregue-o com seu gerenciador de processo ou com `--env-file=.env` no Node 20+: `node --env-file=.env server.js`).

---

## Publicar para a equipe acessar pelo navegador

Qualquer hospedagem que rode Node serve. O essencial é definir a variável de ambiente `ANTHROPIC_API_KEY` no painel do provedor.

**Render / Railway / Fly.io / Heroku (mais simples):**
1. Suba esta pasta para um repositório Git.
2. Crie um serviço Web Node apontando para o repositório.
3. Build command: `npm install` · Start command: `npm start`.
4. Em *Environment*, adicione `ANTHROPIC_API_KEY`.
5. O provedor gera a URL pública (https) que a equipe acessa.

**VM / servidor próprio (mais controle):**
1. Instale o Node 18+.
2. Copie a pasta, rode `npm install`.
3. Defina `ANTHROPIC_API_KEY` no ambiente.
4. Rode com um gerenciador de processo (ex.: `pm2 start server.js`) atrás de um proxy reverso (Nginx) com HTTPS.

---

## Variáveis de ambiente

| Variável             | Obrigatória | Padrão               | Descrição                                  |
|----------------------|-------------|----------------------|--------------------------------------------|
| `ANTHROPIC_API_KEY`  | Sim         | —                    | Chave da API da Anthropic.                 |
| `PORT`               | Não         | `3000`               | Porta do servidor.                         |
| `ANTHROPIC_MODEL`    | Não         | `claude-sonnet-4-6`  | Modelo usado na análise.                   |

---

## Pontos de atenção (uso por operador regulado)

- **Acesso restrito.** A aplicação não tem login. Se for usada internamente, coloque-a atrás de uma rede privada, VPN ou autenticação do provedor (ex.: Access do Cloudflare), para que só o time de Legal/Compliance acesse.
- **Custo.** Cada análise é uma chamada paga à API da Anthropic. O consumo é proporcional ao número de peças analisadas.
- **Caráter da ferramenta.** A análise é uma triagem preventiva, com postura conservadora, e não substitui revisão jurídica humana nem constitui parecer formal. A fundamentação gerada deve ser conferida contra o texto vigente das normas da SPA/MF antes de qualquer decisão.
- **Atualização das regras.** O conjunto normativo da análise está embutido em `server.js` (constante `ANALYSIS_PROMPT`). Para ajustar critérios, severidade ou incluir novas portarias, edite esse trecho — ele é a fonte única de verdade da análise.

---

## Estrutura

```
.
├── server.js            # servidor Express + proxy seguro + prompt de análise
├── public/
│   └── index.html       # aplicação (React via CDN, sem etapa de build)
├── package.json
├── .env.example
└── README.md
```
