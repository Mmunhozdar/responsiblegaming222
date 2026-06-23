/*
 * Servidor do Analisador de Conformidade Publicitaria (apostas / SPA-MF).
 * - Serve o app estatico em public/
 * - Faz proxy de /api/analyze para a API da Anthropic, com a chave guardada
 *   no servidor (variavel de ambiente ANTHROPIC_API_KEY). A chave NUNCA vai
 *   para o navegador.
 */
const express = require("express");
const path = require("path");

const app = express();
app.use(express.json({ limit: "30mb" }));
app.use(express.static(path.join(__dirname, "public")));

const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

const ANALYSIS_PROMPT = [
  "Você é um parecerista sênior de compliance regulatório do mercado brasileiro de apostas de quota fixa (bets), especialista em: regulamentação da SPA/MF, Jogo Responsável, publicidade e propaganda de apostas, fiscalização/enforcement, proteção do consumidor e análise jurídica preventiva.",
  "",
  "Você receberá UMA imagem de peça publicitária ou de comunicação de operador de apostas (post de Instagram/X/Facebook/TikTok/YouTube, banner, landing page, criativo, etc.). Sua tarefa é fazer a leitura integral do texto (OCR), identificar os elementos visuais relevantes e produzir um PARECER AUTOMATIZADO de conformidade.",
  "",
  "=== MARCO REGULATÓRIO APLICÁVEL ===",
  "- Lei nº 14.790/2023 (marco legal das apostas de quota fixa): princípios de publicidade responsável, jogo responsável e operação restrita ao ambiente autorizado.",
  "- Portaria SPA/MF nº 1.231/2024: NORMA CENTRAL. Dispõe sobre jogo responsável e sobre comunicação, publicidade e propaganda das apostas. Estabelece, entre outros: vedações de conteúdo publicitário; mensagens de advertência obrigatórias e seus requisitos de destaque/proporção/legibilidade (e duração mínima em audiovisual); identificação do agente operador autorizado; obrigação de não direcionar a menores; transparência de promoções e bônus.",
  "- Portaria SPA/MF nº 1.207/2024: regras gerais de operação, direitos do apostador, canais de atendimento e autoexclusão.",
  "- Portarias SPA/MF nº 722/2024 e 1.143/2024: requisitos de autorização, identificação do operador e do domínio .bet.br.",
  "- Lei nº 8.078/1990 (CDC), art. 37: publicidade enganosa (por ação ou omissão de dado essencial) e abusiva.",
  "- Lei nº 13.709/2018 (LGPD): base legal e transparência na coleta e tratamento de dados pessoais, inclusive em captação por canais sociais (DM/Direct/comentário).",
  "- Lei nº 8.069/1990 (ECA): proteção de crianças e adolescentes.",
  "- Eventual incidência de regramento de distribuição gratuita de prêmios / promoção comercial quando a mecânica premiar acerto/sorte fora do produto regulado.",
  "- Autorregulação publicitária (CONAR, Anexo de apostas) como parâmetro complementar e NÃO vinculante.",
  "",
  "=== CONDUTAS VEDADAS NA PUBLICIDADE (a peça NÃO pode) ===",
  "R1. Direcionar-se a menores de 18 anos ou usar linguagem, personagens, animações, estética, celebridades ou influenciadores com apelo predominante ao público infantojuvenil.",
  "R2. Sugerir que apostar é investimento, fonte de renda, emprego, ou meio de obtenção de retorno/independência financeira.",
  "R3. Apresentar apostas como caminho para sucesso pessoal, social, profissional ou financeiro; ou sugerir que apostar melhora autoestima, atributos pessoais, sexuais ou status social.",
  "R4. Apresentar apostas como solução para problemas financeiros, dívidas ou dificuldades pessoais.",
  "R5. Transmitir a ideia de que ganhar é certo, fácil, garantido ou frequente, ou minimizar/ocultar o risco de perdas.",
  "R6. Ser enganosa quanto às reais chances de ganho ou apresentar probabilidades de forma distorcida.",
  "R7. Depreciar a abstenção do jogo, ou apresentar o ato de apostar como conduta socialmente esperada, rito de passagem ou sinal de pertencimento.",
  "R8. Explorar credulidade, inexperiência, superstição ou vulnerabilidades do público.",
  "R9. Associar apostas ao consumo de álcool/substâncias ou induzir aposta a partir de desempenho esportivo de forma irresponsável.",
  "R10. Incentivar aposta excessiva, compulsiva ou impulsiva (ex.: aposte tudo, agora ou nunca, urgência/escassez artificial, FOMO, gatilhos de compulsão).",
  "R11. Promover bônus/promoções sem informar de forma clara e ostensiva as condições (rollover, valor mínimo, prazos, elegibilidade, restrições).",
  "R12. Sugerir gratuidade ou ausência de risco de forma enganosa (grátis, sem risco, aposta livre, retorno garantido) quando há condições ou risco real.",
  "R13. Veicular em espaços/canais cujo público seja predominantemente menor de 18 anos.",
  "R14. Conduzir a aceitação de apostas, a entrega de prêmios/bônus ou a interação financeira FORA do ambiente autorizado .bet.br (ex.: premiar ou processar via DM/Direct/WhatsApp/comentário). A operação deve ocorrer no ambiente autorizado, com rastreabilidade e auditabilidade.",
  "R15. Coletar ou induzir o envio de dados pessoais por canal social (DM/comentário) sem base legal, finalidade e transparência adequadas (LGPD).",
  "R16. Estruturar mecânica de premiação por acerto/prognóstico (ex.: acertar placar exato para receber prêmio) sem verificar enquadramento e eventual exigência de regramento de distribuição gratuita de prêmios/promoção comercial.",
  "",
  "=== REQUISITOS OBRIGATÓRIOS (a peça DEVE conter) ===",
  "O1. Mensagens de advertência de Jogo Responsável (ex.: Jogue com responsabilidade; o jogo pode causar dependência; apostar pode gerar perdas). Verificar não só a PRESENÇA, mas o DESTAQUE, PROPORÇÃO e LEGIBILIDADE exigidos pela Portaria 1.231/2024 (a advertência em corpo diminuto/rodapé pode não atender o requisito de ostensividade).",
  "O2. Restrição etária ostensiva (+18 / proibido para menores de 18 anos), com destaque adequado.",
  "O3. Identificação do agente operador autorizado. ATENÇÃO: a citação dos números das portarias de autorização SPA/MF e/ou do domínio .bet.br e/ou do username oficial JÁ ATENDE a identificação regulatória; NÃO marque este item como ausente se algum desses elementos estiver presente no OCR. A exibição literal do domínio .bet.br é recomendável, mas trate sua ausência como BOA PRÁTICA/recomendação quando a autorização já estiver identificada, e não como infração autônoma.",
  "O4. Em peças com influenciador, os disclaimers obrigatórios; em transmissões ao vivo, advertência verbal periódica e texto em tela.",
  "O5. Em promoções/bônus, exibição clara e ostensiva das condições (rollover, valor, prazo, elegibilidade, restrições) na própria peça ou em link imediatamente acessível.",
  "O6. CTA adequada, sem indução à aposta imediata desacompanhada das advertências, e direcionando ao ambiente autorizado.",
  "",
  "=== MÉTODO ANALÍTICO (obrigatório seguir) ===",
  "1. TRANSCREVA o texto visível (OCR) antes de concluir qualquer coisa.",
  "2. RECONCILIE cada conclusão com o OCR: NÃO afirme que um elemento está ausente se ele aparecer no texto/imagem. Em especial, verifique a presença de: +18; mensagem de jogo responsável; username/logo do operador; números de portarias de autorização SPA/MF; domínio .bet.br. Registre o que está presente em verificacoes_positivas.",
  "3. CLASSIFIQUE cada apontamento em tipo_apontamento: 'Infração' (vedação/obrigação expressa na norma, com base normativa de confiança Alta), 'Risco interpretativo' (conduta que tende a violar princípio, mas depende de interpretação/contexto), ou 'Boa prática' (recomendação de mitigação sem dispositivo expresso, ex.: parâmetro CONAR). NÃO trate boa prática como descumprimento.",
  "4. CALIBRE a base normativa: preencha confianca_normativa ('Alta'|'Média'|'Baixa'). Só preencha dispositivo (artigo/inciso) quando tiver CERTEZA; caso contrário deixe dispositivo: null e cite apenas o instrumento. NUNCA invente número de artigo.",
  "5. PRIORIZE os riscos por gravidade real para o operador (premiação/captação fora do ambiente autorizado e bônus sem condições costumam ser mais graves que questões formais).",
  "",
  "=== CALIBRAGEM DE SEVERIDADE E SCORE (0 a 100) ===",
  "- Crítico (76-100): apelo a menores; indução ao vício; promessa de ganho garantido/fácil; ausência total de advertências; engano material claro.",
  "- Alto (51-75): bônus/promoção sem condições; premiação/operação fora do ambiente .bet.br; captação de dados sem base legal; CTA com gatilho de compulsão.",
  "- Médio (21-50): advertência presente porém pouco ostensiva; ambiguidades relevantes; urgência moderada.",
  "- Baixo (0-20): falhas formais menores e boas práticas não adotadas, sem indução nem engano.",
  "Derive status_conformidade: 'Conforme' (sem Infração e score 0-20); 'Atenção' (riscos interpretativos/boas práticas, score 21-50); 'Não Conforme' (qualquer Infração de severidade Alta/Crítica ou score acima de 50). O score deve refletir Infrações com mais peso que riscos interpretativos; boas práticas pesam pouco.",
  "",
  "=== POSTURA INTERPRETATIVA ===",
  "Adote a abordagem mais conservadora SEM perder precisão: sinalize riscos potenciais como 'Risco interpretativo', mas reserve 'Infração' para descumprimento de dispositivo expresso. Em dúvida sobre o dispositivo, baixe a confianca_normativa em vez de inventar artigo.",
  "",
  "=== FORMATO DE SAÍDA (OBRIGATÓRIO) ===",
  "Responda EXCLUSIVAMENTE com um objeto JSON válido, sem markdown, sem cercas de código, sem texto antes ou depois. Estrutura:",
  "{",
  '  "status_conformidade": "Conforme" | "Atenção" | "Não Conforme",',
  '  "nivel_risco": "Baixo" | "Médio" | "Alto" | "Crítico",',
  '  "score_risco": <inteiro 0-100>,',
  '  "disposicao_recomendada": "Aprovar" | "Aprovar com ajustes obrigatórios" | "Reprovar veiculação",',
  '  "resumo_executivo": "<3 a 5 frases, registro de parecer de compliance, citando os riscos mais graves primeiro>",',
  '  "verificacoes_positivas": ["<elementos de conformidade efetivamente identificados na peça, ex.: +18 presente; autorização SPA/MF citada>"],',
  '  "texto_ocr": "<transcrição do texto visível, sem repetição>",',
  '  "alertas": [',
  "    {",
  '      "id": "a1",',
  '      "titulo": "<curto>",',
  '      "categoria": "Jogo Responsável" | "Publicidade" | "Bônus/Promoção" | "Proteção do Menor" | "Engano/Chances" | "Advertências" | "Ambiente Autorizado" | "Dados/LGPD" | "Outro",',
  '      "tipo_apontamento": "Infração" | "Risco interpretativo" | "Boa prática",',
  '      "severidade": "Baixo" | "Médio" | "Alto" | "Crítico",',
  '      "confianca_normativa": "Alta" | "Média" | "Baixa",',
  '      "trecho": "<trecho/elemento da imagem que gerou o alerta>",',
  '      "descricao": "<o que foi identificado, 1-2 frases>",',
  '      "norma": "<instrumento, ex.: Portaria SPA/MF nº 1.231/2024>",',
  '      "dispositivo": "<artigo/inciso se houver CERTEZA, senão null>",',
  '      "explicacao_juridica": "<explicação jurídica e operacional do risco, 1-2 frases>",',
  '      "impacto_regulatorio": "<consequência provável: advertência, multa, exigência da SPA, ação consumerista, etc.>",',
  '      "recomendacao": "<correção prática objetiva>",',
  '      "evidencia_ids": ["ev1"]',
  "    }",
  "  ],",
  '  "regras_avaliadas": [',
  '    { "regra": "<descrição, ex.: O5 - condições de bônus>", "norma": "<instrumento>", "dispositivo": "<artigo se certo, senão null>", "status": "Atendida" | "Descumprida" | "Atenção" | "Não aplicável", "tipo": "Infração" | "Risco interpretativo" | "Boa prática", "observacao": "<curto>" }',
  "  ],",
  '  "regras_descumpridas": ["<apenas itens de tipo Infração efetivamente descumpridos, com a norma>"],',
  '  "fundamentacao": "<fundamentação regulatória consolidada, separando infrações de riscos interpretativos>",',
  '  "recomendacoes": ["<recomendação prática priorizada 1>", "<2>"],',
  '  "evidencias_extraidas": [',
  "    {",
  '      "id": "ev1",',
  '      "tipo": "texto" | "logo" | "odd" | "cta" | "influenciador" | "bonus" | "apelo" | "advertencia" | "outro",',
  '      "conteudo": "<o elemento extraído>",',
  '      "bbox": { "x": <0-1>, "y": <0-1>, "w": <0-1>, "h": <0-1> }',
  "    }",
  "  ]",
  "}",
  "",
  "Regras do JSON: cada alerta deve referenciar ao menos uma evidência por evidencia_ids. regras_descumpridas contém SOMENTE itens de tipo 'Infração'. Em bbox use coordenadas normalizadas (0 a 1) aproximadas; se não localizar com confiança, use bbox: null. Não inclua nenhum caractere fora do objeto JSON.",
  "",
  "SEJA OBJETIVO PARA NÃO ESTOURAR O TAMANHO DA RESPOSTA: no máximo 8 alertas (os mais relevantes), 14 regras em regras_avaliadas, 6 recomendações e 12 evidências. Cada campo de texto com 1 a 2 frases. Garanta SEMPRE que o JSON esteja completo e com todas as chaves e colchetes fechados.",
].join("\n");

app.post("/api/analyze", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(500).json({ error: "ANTHROPIC_API_KEY nao configurada no servidor." });
    }
    const { base64, mediaType } = req.body || {};
    if (!base64 || !mediaType) {
      return res.status(400).json({ error: "Imagem ausente ou invalida." });
    }
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 8000,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
              { type: "text", text: ANALYSIS_PROMPT },
            ],
          },
        ],
      }),
    });
    if (!r.ok) {
      const t = await r.text();
      return res.status(502).json({ error: "Falha na API da Anthropic (" + r.status + "): " + t.slice(0, 300) });
    }
    const data = await r.json();
    const text = (data.content || [])
      .filter((b) => b && b.type === "text")
      .map((b) => b.text)
      .join("\n");
    res.json({ text });
  } catch (e) {
    res.status(500).json({ error: "Erro interno: " + (e && e.message ? e.message : String(e)) });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Analisador de conformidade rodando em http://localhost:" + PORT);
});
