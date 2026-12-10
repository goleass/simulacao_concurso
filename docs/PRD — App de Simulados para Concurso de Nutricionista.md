# PRD — App de Simulados para Concurso de Nutricionista

Dec 9, 2026 · @Leonardo

## Visão geral

Um app web instalável no celular (PWA) para uma única usuária, nutricionista, treinar para concursos públicos com simulados que reproduzem a prova real: mesma distribuição de questões, mesmos pesos e mesma regra de aprovação. O primeiro perfil de prova é o do Concurso C/97/2026 da Prefeitura de Montenegro/RS, da FUNDATEC. A estrutura serve para qualquer outro concurso: basta criar um novo perfil.

**Problema:** estudar por PDFs de provas antigas é lento. Não há sorteio nem correção automática, e não dá para saber onde se erra mais.

**Objetivo:** abrir o app, fazer um simulado ou um treino curto, ver a nota no formato oficial e saber o que estudar em seguida. A cada nova tentativa, as questões e as alternativas vêm em outra ordem e com outras variações.

**Princípios**

- **Simples:** sem login, sem backend e sem painel administrativo. O banco de questões é um conjunto de arquivos JSON no repositório.
- **Funciona offline:** depois da primeira abertura, o app roda sem internet.
- **Conteúdo confiável:** só entra em simulado questão com gabarito oficial ou revisada pela usuária. O resto fica como rascunho.
- **Orientado por dados:** a prova, as matérias, os pesos e os mínimos vêm de um arquivo de perfil, não do código.
- **Construído por agentes de IA:** cada tarefa da seção "Plano de execução" é autocontida e pode ser entregue a um subagente.

## Contexto: o concurso de Montenegro/RS

A prova é a Teórico-Objetiva de nível superior da FUNDATEC: 40 questões de múltipla escolha, cada uma com 5 alternativas (A a E) e uma única correta. Para passar, é preciso fazer pelo menos 40 dos 80 pontos e acertar o mínimo exigido em cada matéria.

- **Edital:** Concurso Público nº C/97/2026, Prefeitura de Montenegro/RS, cargo 22 (Nutricionista), 2 vagas mais cadastro reserva, 40h semanais.
- **Datas:** aplicação provável em 12 e 13/12/2026. Os cadernos de questões e os gabaritos preliminares saem em 15/12/2026 e viram a primeira importação depois da prova.
- **Duração:** o edital não informa. Provas recentes de nível superior da FUNDATEC trazem 3h30 no caderno; esse é o padrão do perfil, e pode ser alterado.

| Matéria | Questões | Pontos por questão | Pontos máximos | Mínimo de acertos |
| --- | --- | --- | --- | --- |
| Língua Portuguesa | 5 | 1,50 | 7,50 | 1 |
| Legislação Municipal | 5 | 1,50 | 7,50 | 1 |
| Legislação Específica | 10 | 1,75 | 17,50 | 1 |
| Informática | 5 | 0,75 | 3,75 | 1 |
| Raciocínio Lógico | 5 | 0,75 | 3,75 | 1 |
| Conhecimentos Específicos | 10 | 4,00 | 40,00 | 5 |
| **Total** | **40** |  | **80,00** | **40 pontos** |

Conhecimentos Específicos vale metade da nota, e é a única matéria que exige 5 acertos. Por isso é a prioridade do banco de questões.

**Tópicos por matéria (a taxonomia do app)**

| Matéria | Tópicos do edital |
| --- | --- |
| Conhecimentos Específicos | PNAE e alimentação escolar (FNDE, agricultura familiar, cardápios, necessidades especiais, EAN na escola); Guias Alimentares; PNAN, PLANSAN, SISVAN e programas do MS (PSE, Amamenta e Alimenta Brasil, Melhor em Casa, carências nutricionais); nutrientes e DRIs; ciclos da vida; avaliação e diagnóstico nutricional; dietoterapia e condutas por patologia; BPF, APPCC e RDCs da Anvisa; microbiologia e DTAs; compras, recebimento e armazenamento; composição dos alimentos e técnica dietética; Código de Ética do CFN; sustentabilidade |
| Legislação Específica | CF/88 (arts. 1–4, 5–17, 18–43, 37–41, 44–135, 136–144, 193–232); Constituição do RS; ECA; Estatuto da Pessoa Idosa; Estatuto da Pessoa com Deficiência; Estatutos da Igualdade Racial (federal e RS); Lei Maria da Penha; Decreto RS 48.598/2011; crimes contra a Administração (CP, arts. 312–327); improbidade; LAI; Lei 13.460/2017; LGPD; ouvidorias (CGU); ética, relações humanas, atendimento ao público, governança pública |
| Legislação Municipal | Lei Orgânica de Montenegro; LC 2.635/1990 (regime jurídico); LC 6.228/2015 (plano de carreira); LC 7.533/2026 (Código de Posturas) |
| Língua Portuguesa | interpretação de texto; tipos e gêneros textuais; coesão e coerência; semântica; ortografia e acentuação; morfologia; sintaxe; regência e crase; concordância; colocação pronominal; pontuação |
| Informática | Windows 10/11; Word/Writer; Excel/Calc; PowerPoint/Impress; Outlook e Gmail; navegadores; segurança digital; fundamentos e uso ético de IA |
| Raciocínio Lógico | proposições e conectivos; tabelas-verdade; equivalências e De Morgan; quantificadores; argumentação; sequências; diagramas lógicos |

## Escopo do MVP

O MVP é um app de estudo completo para uma pessoa, em um celular. Tudo o que exigiria servidor, conta ou edição de conteúdo dentro do app fica de fora.

**Entra**

- Simulado completo, mini-simulado e treino por matéria ou tópico
- Resultado no formato oficial (nota ponderada, mínimos, aprovada ou eliminada)
- Caderno de erros e desempenho por matéria e por tópico
- Revisão de rascunhos: ela aprova ou aponta problema nas questões criadas pela IA
- Vários perfis de prova (começando por Montenegro 2026)
- Funcionamento offline, instalação na tela inicial, tema claro e escuro
- Backup do histórico (exportar e importar JSON)
- Questões com texto de apoio compartilhado e com imagem opcional

**Fica de fora**

- Login, backend, sincronização entre aparelhos e multiusuário
- Edição de questões dentro do app (o banco é editado nos JSON do repositório, pelos agentes)
- Chamadas a APIs de IA dentro do app
- Prova discursiva, prova de títulos e avaliação psicológica
- Notificações e lembretes de estudo

## Funcionalidades

São dez funcionalidades. O simulado completo e o resultado são o núcleo; as demais existem para direcionar o estudo.

| # | Funcionalidade | Comportamento |
| --- | --- | --- |
| F1 | Início | Mostra o perfil ativo (ex.: Montenegro 2026, Nutricionista), a última nota, a matéria mais fraca e os botões dos modos. Se houver um simulado em andamento, o primeiro botão é Continuar. |
| F2 | Simulado completo | Monta as 40 questões do perfil com cronômetro regressivo. Ela navega livremente, marca questões para revisar e abre uma grade com todas. Ao finalizar, o app confirma e avisa quantas ficaram em branco. Se o tempo acabar, finaliza sozinho. |
| F3 | Mini-simulado | 10 ou 20 questões sorteadas na proporção do peso de cada matéria, sem cronômetro. O resultado mostra o percentual de acertos por matéria, sem aprovada ou eliminada. |
| F4 | Treino | Ela escolhe uma matéria e, se quiser, um tópico. A correção e a explicação aparecem logo depois de cada resposta. Não gera nota. |
| F5 | Resultado | Nota total ponderada, nota e acertos por matéria comparados ao mínimo, status Aprovada ou Eliminada com o motivo, e tempo gasto. Depois, revisão questão a questão: resposta dada, resposta correta, explicação e fonte. |
| F6 | Caderno de erros | Toda questão errada ou em branco entra aqui. O modo Refazer erros sorteia daqui. A questão sai depois de 2 acertos seguidos. |
| F7 | Desempenho | Percentual de acertos por matéria e por tópico, os 5 tópicos mais fracos e a evolução das notas dos simulados completos. |
| F8 | Revisão de rascunhos | Mostra as questões em status rascunho, uma por vez, com gabarito e explicação. Ela toca em Aprovar ou Tem problema (com comentário). As decisões são exportadas em JSON para um agente aplicar no banco. |
| F9 | Backup | Exporta e importa um JSON com histórico, caderno de erros e decisões de revisão. |
| F10 | Configurações | Perfil ativo, tema (segue o sistema por padrão), tamanho da fonte, opção de usar só questões oficiais e apagar histórico (com confirmação). |

## Regras do simulado

O motor de montagem e pontuação é um conjunto de funções puras, sem dependência de tela, e é a parte com testes automatizados.

**Quais questões podem entrar**

- Status `oficial` ou `revisada`. As de status `rascunho` e `anulada` nunca entram.
- Matéria igual à do componente do perfil. Legislação Municipal é específica de cada município, então o perfil aponta para a matéria `legislacao_municipal_montenegro`.
- Se a configuração "só oficiais" estiver ligada, apenas as de status `oficial`.

**Montagem (por componente do perfil)**

1. Separar as questões elegíveis da matéria.
2. Agrupar por `familia` (a original e suas variações) e escolher uma única questão por família, ao acaso, evitando a última vista daquela família.
3. Priorizar as famílias nunca vistas, depois as do caderno de erros e, por fim, as vistas há mais tempo. Dentro de cada faixa, a ordem é aleatória.
4. Pegar as N primeiras, sendo N o número de questões do componente.
5. Se faltarem questões, montar com o que houver e avisar no início (ex.: "faltam 3 questões de Legislação Municipal").

**Ordem e embaralhamento**

- As matérias seguem a ordem do perfil, como no caderno real. Dentro de cada matéria, a ordem das questões é aleatória.
- Questões que compartilham o mesmo `texto_id` ficam juntas, com o texto de apoio visível em todas elas.
- As alternativas são embaralhadas e recebem de novo as letras A a E. A exceção são as questões com `travar_alternativas: true`, como sequências de V/F, "Apenas I e II" e "todas as anteriores".
- O embaralhamento usa Fisher–Yates com `crypto.getRandomValues`. A ordem sorteada fica gravada na tentativa, para que ela retome exatamente igual.

**Pontuação**

- Nota = soma, por matéria, de acertos × pontos por questão. Questão em branco conta como erro, sem descontar pontos.
- Aprovada se a nota total for maior ou igual ao mínimo do perfil (40) e todas as matérias atingirem o mínimo de acertos.
- Eliminada nos demais casos, com o motivo exato: "Conhecimentos Específicos: 4 acertos, mínimo 5" ou "Total 38,25, mínimo 40".
- Mini-simulado e treino mostram só os percentuais de acerto; não há aprovação.

## Modelo de dados

O conteúdo (perfis, questões, textos) é JSON versionado no repositório e entra no build do app. O histórico de uso fica no IndexedDB do celular. Os esquemas são escritos uma vez em Zod e usados tanto pelo app quanto pelo script de validação.

**Questão** (`data/questoes/<origem>.json`, uma lista por arquivo)

```json
{
  "id": "ev26-36",
  "familia": "ev26-36",
  "materia": "conhecimentos_especificos",
  "topico": "pnae",
  "formato": "assertivas",
  "texto_id": null,
  "enunciado": "Analise as assertivas sobre o PNAE:\n\nI. ...\nII. ...\nIII. ...\n\nQuais estão corretas?",
  "imagem": null,
  "alternativas": ["Apenas I.", "Apenas II.", "Apenas I e III.", "Apenas II e III.", "I, II e III."],
  "correta": 2,
  "travar_alternativas": true,
  "explicacao": "A assertiva II está errada porque ...",
  "referencias": ["Resolução CD/FNDE nº 06/2020"],
  "fonte": { "tipo": "oficial", "banca": "FUNDATEC", "orgao": "Pref. Estrela Velha/RS", "ano": 2026, "cargo": "Nutricionista", "numero": 36 },
  "status": "oficial",
  "atualizado_em": "2026-12-10"
}
```

| Campo | Regra |
| --- | --- |
| `familia` | Igual ao `id` na questão original; as variações repetem o valor da original. |
| `formato` | `multipla`, `vf`, `assertivas` ou `associacao`. Serve só para exibição e estatística. |
| `enunciado`, `explicacao` | Markdown (listas, negrito, tabelas simples para associação de colunas). |
| `alternativas`, `correta` | De 4 a 5 alternativas; `correta` é o índice (começando em 0) na ordem do arquivo. |
| `fonte.tipo` | `oficial` (prova real), `variacao` (com `de`: id da original) ou `gerada`. |
| `fonte.gabarito` | Só em questões reais: `definitivo`, `preliminar` ou `inferido` (resolvido por IA). |
| `status` | `oficial` (gabarito oficial), `revisada` (aprovada por ela), `rascunho` ou `anulada`. |

**Texto de apoio** (`data/textos/<origem>.json`): `{ "id", "titulo", "conteudo" (markdown), "fonte" }`.

**Perfil de prova** (`data/perfis/montenegro-2026-nutricionista.json`)

```json
{
  "id": "montenegro-2026-nutricionista",
  "nome": "Montenegro/RS 2026 — Nutricionista",
  "banca": "FUNDATEC",
  "duracao_min": 210,
  "min_pontos_total": 40,
  "componentes": [
    { "materia": "lingua_portuguesa", "nome": "Língua Portuguesa", "questoes": 5, "pontos": 1.5, "min_acertos": 1 },
    { "materia": "legislacao_municipal_montenegro", "nome": "Legislação Municipal", "questoes": 5, "pontos": 1.5, "min_acertos": 1 },
    { "materia": "legislacao_especifica", "nome": "Legislação Específica", "questoes": 10, "pontos": 1.75, "min_acertos": 1 },
    { "materia": "informatica", "nome": "Informática", "questoes": 5, "pontos": 0.75, "min_acertos": 1 },
    { "materia": "raciocinio_logico", "nome": "Raciocínio Lógico", "questoes": 5, "pontos": 0.75, "min_acertos": 1 },
    { "materia": "conhecimentos_especificos", "nome": "Conhecimentos Específicos", "questoes": 10, "pontos": 4, "min_acertos": 5 }
  ]
}
```

**Taxonomia** (`data/topicos.json`): lista de `{ "materia", "topico", "nome" }`, gerada a partir da tabela de tópicos do edital. O validador recusa tópicos fora dela.

**No celular (IndexedDB, via Dexie)**

| Tabela | Conteúdo |
| --- | --- |
| `tentativas` | `id`, `perfil_id`, `modo`, `iniciada_em`, `finalizada_em`, `tempo_restante_s`, `questoes[]` (id, ordem das alternativas, resposta, marcada), `resultado` |
| `estatisticas` | Por questão: `vistas`, `acertos`, `erros`, `ultima_vez`, `acertos_seguidos`, `no_caderno_erros` |
| `revisoes` | `questao_id`, `decisao` (aprovar ou problema), `comentario`, `data` |
| `config` | Perfil ativo, tema, tamanho da fonte, só oficiais |

## Pipeline de conteúdo

O banco cresce por dois caminhos: as provas reais da FUNDATEC e as questões criadas por IA. Os dois terminam no mesmo portão. Questão com gabarito oficial entra direto; todo o resto espera a revisão dela no app.

&#91;embedded content: pipeline de conteúdo · dois caminhos, um portão\]

Questão com problema na revisão volta para rascunho depois de corrigida, ou é apagada.

**Etapa 0 — Organizar os PDFs.** Os arquivos baixados vão para `provas/_brutos/`. Um agente lê a capa de cada prova (órgão, cargo, ano) e o cabeçalho de cada gabarito, forma os pares e move tudo para `provas/<orgao-uf-ano>[-sufixo]/prova.pdf` e `gabarito.pdf`. Depois escreve `provas/indice.json` com órgão, ano, cargo e tipo de gabarito (definitivo, preliminar ou nenhum).

Acervo inicial (dezembro de 2026):

| Prova | Gabarito |
| --- | --- |
| Estrela Velha/RS 2026 | definitivo |
| Pinheiro Preto/SC 2026 — Saúde | sim |
| Pinheiro Preto/SC 2026 — Educação | sim (PCI) |
| Água Doce/SC 2026 | sim |
| Pontão/RS 2026 | sim |
| Bom Jesus/RS 2026 | sim |
| Araquari/SC 2026 | sim |
| Cerro Grande/RS 2025 | sim |
| Tapera/RS 2026, Redentora/RS 2026, Flores da Cunha/RS 2026, Gravataí/RS 2026, Venâncio Aires/RS 2025, GHC/RS 2025 | não (buscar no site da FUNDATEC) |

Fontes: [PCI Concursos](https://www.pciconcursos.com.br/provas/nutricionista-tecnico-abrangente/3), que traz prova e gabarito, e o acervo em PDF do [QConcursos](https://arquivos.qconcursos.com/prova/arquivo_prova/161632/fundatec-2026-prefeitura-de-tapera-rs-nutricionista-prova.pdf), só com a prova. Depois de 15/12/2026, entram o caderno e o gabarito da própria prova de Montenegro.

**Etapa 1 — Importar as provas reais.** Um subagente por prova:

1. Extrair o texto (`pdftotext -layout`; para páginas com imagem ou tabela, ler a página renderizada).
2. Separar as questões por matéria e os textos de apoio, preservando assertivas, listas de V/F e colunas.
3. Cruzar com o gabarito do cargo de nutricionista. As questões da Prova Base podem usar o gabarito comum de nível superior.
4. Marcar como `anulada` toda questão anulada no gabarito definitivo.
5. Classificar o tópico pela taxonomia e escrever a explicação, citando a norma quando houver.
6. Gravar com status `oficial`. Prova sem gabarito vira `rascunho`, com a resposta resolvida pela IA e `fonte.gabarito: "inferido"`.

**Etapa 2 — Criar variações.** Para cada questão oficial de Conhecimentos Específicos e Legislação Específica, criar 1 ou 2 variações na mesma `familia`. As técnicas são: inverter o comando (correta para incorreta), trocar quais assertivas são verdadeiras, mudar o cenário clínico ou os valores, ou transformar múltipla escolha em V/F. Toda variação nasce `rascunho`.

**Etapa 3 — Cobrir os tópicos que faltam.** Um script conta as questões por tópico. Para cada tópico abaixo da meta, um agente cria questões novas no estilo FUNDATEC, com base nas normas vigentes, sempre com `referencias`. A ordem segue o peso da prova: Conhecimentos Específicos, Legislação Específica, Português e Raciocínio Lógico, Informática. Legislação Municipal só é gerada a partir do texto das leis, guardado em `data/fontes/`.

**Etapa 4 — Revisão.** Ela revisa no app (F8) e exporta as decisões. Um agente aplica: aprovada vira `revisada`; com problema é corrigida e volta como `rascunho`, ou é apagada.

**Etapa 5 — Validar e publicar.** `npm run validar` checa o esquema, ids únicos, índice da correta, tópicos conhecidos, `texto_id` existente e famílias coerentes, e imprime a cobertura por matéria. Se passar, o commit publica sozinho.

**Metas de volume** (questões aptas para simulado)

| Matéria | Mínimo para usar | Meta |
| --- | --- | --- |
| Conhecimentos Específicos | 60 | 150 |
| Legislação Específica | 40 | 80 |
| Língua Portuguesa | 20 | 40 |
| Raciocínio Lógico | 15 | 30 |
| Informática | 15 | 30 |
| Legislação Municipal (Montenegro) | 15 | 30 |

**Regras para questões criadas por IA**

- Seguir o formato da FUNDATEC: comando curto, 5 alternativas, uso frequente de assertivas I/II/III, sequência de V/F e associação de colunas.
- Basear-se em normas vigentes, citando-as em `referencias` (ex.: Resolução CD/FNDE nº 06/2020, RDC 216/2004, Guia Alimentar de 2014).
- Distratores plausíveis, sem pegadinha de português nas questões técnicas.
- Explicação obrigatória, dizendo por que a correta está certa e por que a principal alternativa errada está errada.
- Nunca copiar o enunciado de uma questão real como se fosse questão nova.

## Experiência no celular

O app é pensado para uma mão e uma tela de 360 a 430 px de largura, com interface em português. Cada tela faz uma coisa só.

| Tela | O que tem |
| --- | --- |
| Início | Perfil ativo, cartão "Continuar simulado" (se houver), botões Simulado completo, Mini-simulado, Treino, Refazer erros; atalhos para Desempenho e Revisão de rascunhos |
| Questão | Topo fixo com cronômetro, "12 de 40" e matéria. Texto de apoio recolhível acima do enunciado. Alternativas em cartões grandes. Rodapé com Anterior, Marcar e Próxima |
| Grade | 40 quadrados coloridos (respondida, em branco, marcada) agrupados por matéria; tocar leva à questão; botão Finalizar |
| Resultado | Status grande (Aprovada ou Eliminada e o motivo), nota total, tabela por matéria com acertos e mínimo, botão Revisar questões |
| Revisão de questão | Enunciado, a resposta dela, a correta destacada, explicação, fonte e referências |
| Treino | Escolha de matéria e tópico; depois, a mesma tela de questão, com correção imediata |
| Desempenho | Barras de acerto por matéria, lista dos tópicos mais fracos, linha da nota dos simulados |
| Revisão de rascunhos | A questão com gabarito e explicação; botões Aprovar e Tem problema; Exportar decisões |
| Configurações | Perfil, tema, fonte, só oficiais, backup, apagar histórico |

**Comportamentos**

- Cada toque numa alternativa é salvo na hora; fechar o app no meio não perde nada.
- Deslizar para os lados troca de questão, além dos botões.
- Áreas de toque com pelo menos 48 px; fonte do enunciado ajustável (A− e A+).
- O cronômetro continua contando com o app fechado, porque é calculado pelo horário de início, não por um contador na tela.
- Ações destrutivas (finalizar, apagar histórico) sempre pedem confirmação.
- Quando sai uma versão nova do app ou do banco, aparece o aviso "Nova versão disponível" com o botão Atualizar.

## Stack e arquitetura

O app é um site estático em React. O banco de questões é empacotado no build e guardado no cache para uso offline. Não há servidor.

| Camada | Escolha | Por quê |
| --- | --- | --- |
| App | React + Vite + TypeScript | Stack que você já usa; build rápido |
| Estilo | Tailwind CSS | Telas simples sem CSS solto |
| Rotas | React Router | Poucas telas, navegação com o botão voltar do celular |
| Estado | Zustand | Estado da tentativa em andamento, sem boilerplate |
| Persistência | Dexie (IndexedDB) | Histórico e estatísticas no aparelho, com espaço de sobra |
| Esquemas | Zod | Um esquema só para o app e para o validador |
| Markdown | react-markdown + remark-gfm | Enunciados com listas e tabelas |
| PWA | vite-plugin-pwa (Workbox) | Instalável, offline e aviso de nova versão |
| Testes | Vitest | Motor de montagem e pontuação |
| Hospedagem | Vercel ou Netlify (gratuito) | Publicação automática a cada commit |

**Estrutura do repositório**

```
simulado-nutri/
  data/
    perfis/montenegro-2026-nutricionista.json
    questoes/estrela-velha-rs-2026.json   # uma origem por arquivo
    questoes/geradas-pnae.json
    textos/
    fontes/                              # textos das leis municipais
    topicos.json
  provas/                                # PDFs e indice.json (fora do build)
  scripts/
    validar.ts                           # npm run validar
    cobertura.ts                         # questões por tópico x meta
    aplicar-revisoes.ts                  # lê o JSON exportado da F8
  src/
    engine/   montar.ts, pontuar.ts, embaralhar.ts (+ testes)
    db/       dexie.ts
    schemas/  questao.ts, perfil.ts, texto.ts
    screens/  Inicio, Questao, Grade, Resultado, Treino, Desempenho, Revisao, Config
    components/
```

As questões são carregadas com `import.meta.glob('/data/questoes/*.json', { eager: true })`. Assim, um arquivo novo entra no app sem mudar código. A pasta `provas/` fica fora do build (está no `.gitignore` ou na raiz, sem ser importada).

## Plano de execução com agentes

O trabalho corre em duas frentes paralelas, App e Conteúdo, que dependem só da fundação (T0) e se encontram no teste final no celular. Cada tarefa abaixo pode ser entregue inteira a um subagente, junto com este PRD.

**Fundação**

- **T0 — Projeto e esquemas.** Criar o projeto Vite + React + TS + Tailwind + PWA; escrever os esquemas Zod, o perfil de Montenegro, `topicos.json`, `scripts/validar.ts` e um arquivo com 6 questões de exemplo (uma por matéria). Pronto quando: `npm run validar` e `npm run build` passam.

**Frente App** (depois de T0)

- **A1 — Motor.** `montar`, `embaralhar` e `pontuar` como funções puras, seguindo "Regras do simulado". Testes Vitest para: distribuição por matéria, uma questão por família, `travar_alternativas`, texto de apoio agrupado, banco insuficiente, aprovada, eliminada por mínimo e eliminada por total.
- **A2 — Fazer a prova.** Telas Início, Questão e Grade; simulado completo e mini-simulado; persistência em Dexie com retomada; cronômetro calculado pelo horário de início.
- **A3 — Depois da prova.** Resultado, revisão de questão, estatísticas por questão e caderno de erros (com o modo Refazer erros).
- **A4 — Estudo.** Treino com correção imediata, tela de Desempenho e Revisão de rascunhos com exportação.
- **A5 — Acabamento.** Configurações, backup, tema escuro, aviso de nova versão, deploy na Vercel ou Netlify.

**Frente Conteúdo** (C1 pode começar já; C2 em diante depois de T0)

- **C1 — Organizar provas.** Etapa 0 do pipeline: pares prova e gabarito em pastas e `provas/indice.json`.
- **C2 — Importar provas com gabarito.** Etapa 1, um subagente por prova, em paralelo (8 provas). Cada um entrega `data/questoes/<pasta>.json` e os textos de apoio.
- **C3 — Importar provas sem gabarito.** Mesma etapa, gravando como `rascunho` com gabarito inferido (6 provas).
- **C4 — Variações.** Etapa 2 sobre as questões oficiais de Conhecimentos Específicos e Legislação Específica.
- **C5 — Lacunas.** Etapa 3: rodar `cobertura.ts` e gerar questões até o mínimo de cada matéria. Legislação Municipal fica para quando houver os textos das leis.
- **C6 — Validar.** `npm run validar` sem erros e relatório de cobertura no commit.

**Final**

- **QA no celular.** Instalar na tela inicial, testar em modo avião, fazer um simulado completo, fechar no meio e retomar, conferir uma nota calculada à mão.

## Critérios de aceite

O MVP está pronto quando todos os itens abaixo passam no celular dela.

- [ ] Um simulado completo tem 40 questões na distribuição do perfil, sem duas questões da mesma família.
- [ ] Dois simulados seguidos têm ordem de questões e de alternativas diferentes, exceto nas questões travadas.
- [ ] A nota e o status batem com o cálculo à mão em três casos: aprovada, eliminada por Conhecimentos Específicos e eliminada pelo total.
- [ ] Nenhuma questão `rascunho` ou `anulada` aparece em simulado, mini-simulado ou treino.
- [ ] Fechar o app no meio do simulado e reabrir retoma a mesma questão, as mesmas respostas e o tempo correto.
- [ ] O app instala na tela inicial e funciona em modo avião depois da primeira abertura.
- [ ] Exportar e importar o backup restaura o histórico e o caderno de erros.
- [ ] `npm run validar` passa e o banco atinge o mínimo de cada matéria (exceto Legislação Municipal, enquanto faltarem as leis).

## Próximos passos e pontos em aberto

- **Montenegro 2026:** importar o caderno e o gabarito definitivo assim que forem publicados (a partir de 15/12/2026).
- **Gabaritos que faltam:** buscar no site da FUNDATEC os gabaritos das 6 provas sem gabarito, para promover essas questões a `oficial`.
- **Legislação Municipal:** conseguir no site da Prefeitura de Montenegro a Lei Orgânica e as LCs 2.635/1990, 6.228/2015 e 7.533/2026.
- **Duração:** confirmar o tempo de prova quando saírem as instruções do caderno; o padrão é 3h30.
- **Celular dela:** se for iPhone, a instalação é pelo Safari (Compartilhar, Adicionar à Tela de Início) e o armazenamento offline pode ser limpo pelo iOS depois de semanas sem uso. O backup (F9) cobre esse caso.
- **Depois do MVP:** novos perfis para outros concursos; repetição espaçada no caderno de erros; sincronização (ex.: Supabase) se ela passar a usar mais de um aparelho.
