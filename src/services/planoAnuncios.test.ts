/**
 * AS REGRAS DO PLANO DO ANÚNCIO — FOTOS, VALIDADE E COMPARTILHAMENTO.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE ESTE ARQUIVO TESTA
 *
 *  - o COMPORTAMENTO: o limite de fotos é 4, a validade sai da data de
 *    criação PERSISTIDA e a mensagem de compartilhamento diz o número
 *    real de fotos;
 *  - a FIAÇÃO: a tela e a validação leem o MESMO lugar, a data chumbada
 *    saiu do código, e NENHUMA constante ficou presa dentro de uma
 *    string sem interpolação (o bug que a Zapia achou);
 *  - o CPF: não existe validação de dígito verificador, e o CPF de
 *    teste do Dono (999.999.999-99) não é barrado.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  limiteDeFotos,
  FOTOS_PLAN_GRATIS,
  FOTOS_PLAN_VERIFICADO,
  DIAS_PLAN_GRATIS,
  dataDeExpiracao,
  dataDeExpiracaoBr,
  formatarDataBr,
  textoDeExpiracao,
  lerDataBr,
  lerDataDeExpiracao,
  dataCriacaoConfiavel,
  expiracaoDoAnuncio,
  rotuloDeExpiracao,
  mensagemDeCompartilhamento,
  TEXTO_VALIDADE_DESCONHECIDA,
} from './planoAnuncios';

const raiz = join(import.meta.dirname, '..', '..');
const wizard = readFileSync(join(raiz, 'src', 'components', 'WizardModal.tsx'), 'utf-8');
const adCard = readFileSync(join(raiz, 'src', 'components', 'AdCard.tsx'), 'utf-8');
const videoUnlock = readFileSync(join(raiz, 'src', 'components', 'VideoUnlockModal.tsx'), 'utf-8');
const antiBloqueio = readFileSync(join(raiz, 'src', 'components', 'AntiBloqueioWhatsAppModal.tsx'), 'utf-8');
const productService = readFileSync(join(raiz, 'src', 'services', 'productService.ts'), 'utf-8');

/** Todos os arquivos de código (sem teste), para varrer o CPF. */
const arquivosDeCodigo = (pasta: string): string[] => {
  const fora: string[] = [];
  for (const nome of readdirSync(pasta)) {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) {
      fora.push(...arquivosDeCodigo(caminho));
      continue;
    }
    if (!/\.(ts|tsx)$/.test(nome)) continue;
    if (/\.test\./.test(nome)) continue;
    fora.push(caminho);
  }
  return fora;
};

/**
 * O código sem os comentários — para procurar data chumbada de verdade.
 *
 * O `//` precedido de `:` NÃO é comentário: é o `//` de uma URL
 * (`https://...`). Sem esse cuidado, o pedaço de código depois da URL
 * na mesma linha é engolido junto — e a busca "não encontra nada" por
 * causa de um texto que estava ali.
 */
const semComentarios = (texto: string): string =>
  texto
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');

/**
 * Acha uma CONSTANTE que está PRESA dentro de um texto — ou seja, que a
 * tela mostraria com o nome da variável escrito.
 *
 * O bug que a Zapia achou era exatamente este:
 *
 *     `Veja minha ${maquina} com {FOTOS_PLAN_GRATIS} fotos ...`
 *
 * Sem o `${`, o `{FOTOS_PLAN_GRATIS}` é TEXTO — e o comprador lê
 * "com {FOTOS_PLAN_GRATIS} fotos" no WhatsApp.
 *
 * Como é conferido:
 *
 *  - a ocorrência precisa estar entre chaves, com o nome de uma
 *    constante em CAIXA ALTA, e SEM o `$` na frente (com o `$`, é
 *    interpolação — e funciona);
 *  - e precisa estar DENTRO de um texto: dentro de um template
 *    literal (backtick) ou de uma string (aspas).
 *
 * A conferência é por linha, porque é onde a armadilha aparece: uma
 * linha com template literal começa e termina nela. Um scanner global
 * se perde em template aninhado e em apóstrofo de texto JSX — e aí a
 * caça passaria batido, que é o pior jeito de falhar.
 */
const constantesPresasEmTextos = (codigo: string): string[] => {
  const achados: string[] = [];
  const RE = /(?<!\$)\{\s*([A-Z][A-Z0-9_]{2,})\s*\}/g;

  for (const linha of codigo.split('\n')) {
    // Tira o comentário de linha (sem comer o `//` de uma URL).
    const limpo = linha.replace(/(^|[^:])\/\/.*$/, '$1');

    for (const achado of limpo.matchAll(RE)) {
      const antes = limpo.slice(0, achado.index);
      const dentroDeTemplate = (antes.match(/`/g) ?? []).length % 2 === 1;
      const dentroDeAspas =
        (antes.match(/"/g) ?? []).length % 2 === 1 ||
        (antes.match(/'/g) ?? []).length % 2 === 1;
      if (dentroDeTemplate || dentroDeAspas) {
        achados.push(`${linha.trim()}  ←  ${achado[0]}`);
      }
    }
  }
  return achados;
};

// ═══════════════════════════════════════════════════════════════════
// 1. O LIMITE DE FOTOS
// ═══════════════════════════════════════════════════════════════════

test('FOTOS: o plano grátis permite 4', () => {
  assert.equal(limiteDeFotos('gratis'), 4);
  assert.equal(FOTOS_PLAN_GRATIS, 4);
});

test('FOTOS: o plano verificado permite 12', () => {
  assert.equal(limiteDeFotos('verificado'), 12);
  assert.equal(FOTOS_PLAN_VERIFICADO, 12);
});

test('FOTOS: plano desconhecido cai no grátis (falha fechada)', () => {
  assert.equal(limiteDeFotos('qualquer-coisa'), 4);
  assert.equal(limiteDeFotos(''), 4);
});

test('FOTOS: a VALIDAÇÃO do código usa a mesma constante do aviso', () => {
  // A validação que barra a 5ª foto.
  assert.match(wizard, /const maxPhotos = limiteDeFotos\(sellerPlan\);/);
  // E o corte da lista de fotos também.
  assert.match(wizard, /\.slice\(0, maxPhotos\)/);
  // O aviso da tela mostra o mesmo número.
  assert.match(wizard, /Fotos: \{sellerPhotos\.length\}\/\{limiteDeFotos\(sellerPlan\)\} fotos/);
  assert.match(wizard, /Máximo \$\{FOTOS_PLAN_GRATIS\} fotos no Grátis/);
});

test('FOTOS: não sobrou nenhum número de foto escrito à mão no formulário', () => {
  const codigo = semComentarios(wizard);
  // Nenhum "4 fotos" / "12 fotos" solto — tudo vem da constante. É o
  // que impede a contradição que a Zapia viu de voltar.
  assert.doesNotMatch(codigo, /\b4 fotos\b/);
  assert.doesNotMatch(codigo, /\b12 fotos\b/);
});

test('FOTOS: o desbloqueio de vídeo (tela viva do vendedor) usa a constante', () => {
  // VideoUnlockModal é renderizado pelo App (fluxo de vendedor) — não é
  // código morto. Se ele escrever "1 foto" num texto, a contradição volta
  // por outra porta.
  const codigo = semComentarios(videoUnlock);
  assert.doesNotMatch(codigo, /\b4 fotos\b/);
  assert.doesNotMatch(codigo, /\b12 fotos\b/);
  assert.match(videoUnlock, /import \{ FOTOS_PLAN_GRATIS \} from '\.\.\/services\/planoAnuncios';/);
  assert.match(videoUnlock, /\$\{FOTOS_PLAN_GRATIS\} fotos grátis/);
});

test('FOTOS: o botão "Publicar" continua mostrando o mesmo texto de sempre', () => {
  // A troca foi por constante, não por outro texto. O que o usuário lê
  // é idêntico: "Publicar Anúncio Grátis (4 fotos · Sem taxa)".
  assert.match(
    wizard,
    /`Publicar Anúncio Grátis \(\$\{FOTOS_PLAN_GRATIS\} fotos · Sem taxa\)`/
  );
  assert.doesNotMatch(semComentarios(wizard), /Publicar Anúncio Grátis \(4 fotos/);
});

test('FOTOS: o selo do card vem da constante de dias', () => {
  assert.match(adCard, /Plano Grátis \(\{DIAS_PLAN_GRATIS\} Dias\)/);
  assert.match(adCard, /Até \{FOTOS_PLAN_GRATIS\} fotos leves/);
});

test('VALIDADE: os textos de "30 dias" do plano vêm da constante', () => {
  const codigo = semComentarios(wizard);
  const semJanelaDaCota = codigo.replace(
    /Você pode publicar 5 anúncios grátis em \d+ dias\./,
    ''
  );
  assert.match(wizard, /Plano Grátis \(\{DIAS_PLAN_GRATIS\} Dias\)/);
  assert.match(wizard, /\{DIAS_PLAN_GRATIS\} dias grátis - Sem vídeo/);
  assert.match(wizard, /válidos por \{DIAS_PLAN_GRATIS\} dias/);
  assert.doesNotMatch(semJanelaDaCota, /\b30 dias\b/);
  assert.doesNotMatch(semJanelaDaCota, /\b30 Dias\b/);
});

// ═══════════════════════════════════════════════════════════════════
// 2. NENHUMA CONSTANTE PRESA DENTRO DE UMA STRING
//    (o bug que a Zapia achou na revisão)
// ═══════════════════════════════════════════════════════════════════

test('STRING: nenhuma constante ficou presa dentro de uma string', () => {
  // O bug: `... com {FOTOS_PLAN_GRATIS} fotos ...` dentro de um template
  // literal. Sem o `${`, a tela mostra "{FOTOS_PLAN_GRATIS}" escrito.
  const arquivos: Array<[string, string]> = [
    ['WizardModal.tsx', wizard],
    ['AdCard.tsx', adCard],
    ['VideoUnlockModal.tsx', videoUnlock],
    ['AntiBloqueioWhatsAppModal.tsx', antiBloqueio],
  ];
  for (const [nome, codigo] of arquivos) {
    const presas = constantesPresasEmTextos(codigo);
    assert.deepEqual(
      presas,
      [],
      `${nome}: tem uma constante presa dentro de um texto — ela apareceria escrita na tela`
    );
  }
});

test('STRING: o texto do botão Publicar aparece com a constante interpolada', () => {
  // Confirma que o texto final NÃO tem chave nenhuma dentro da string.
  const trecho = wizard.match(/`Publicar Anúncio Grátis \(([^`]*)\)`/);
  assert.ok(trecho, 'o rótulo do botão não é um template literal');
  assert.match(trecho[1], /\$\{FOTOS_PLAN_GRATIS\} fotos/);
  assert.doesNotMatch(trecho[1], /(?<!\$)\{[A-Z][A-Z0-9_]{2,}\}/);
});

// ═══════════════════════════════════════════════════════════════════
// 3. A MENSAGEM DE COMPARTILHAMENTO (o texto final)
// ═══════════════════════════════════════════════════════════════════

test('COMPARTILHAMENTO: a mensagem diz o número REAL de fotos', () => {
  assert.equal(
    mensagemDeCompartilhamento({
      maquina: 'Escavadeira CAT 320D',
      fotos: 3,
      url: 'https://www.euquero.app.br/produto/escavadeira',
      vendedor: 'Nardinei Zanardi',
    }),
    'Veja minha Escavadeira CAT 320D com 3 fotos e vídeo no EuQuero: ' +
      'https://www.euquero.app.br/produto/escavadeira - Nardinei Zanardi'
  );
});

test('COMPARTILHAMENTO: uma foto só vai no singular', () => {
  assert.match(
    mensagemDeCompartilhamento({ maquina: 'Trator', fotos: 1, url: 'u' }),
    /com 1 foto e vídeo/
  );
  assert.doesNotMatch(
    mensagemDeCompartilhamento({ maquina: 'Trator', fotos: 1, url: 'u' }),
    /com 1 fotos/
  );
});

test('COMPARTILHAMENTO: sem número conhecido, cai no limite do plano', () => {
  assert.match(
    mensagemDeCompartilhamento({ maquina: 'Trator', url: 'u' }),
    /com 4 fotos e vídeo/
  );
  assert.match(
    mensagemDeCompartilhamento({ maquina: 'Trator', fotos: 0, url: 'u' }),
    /com 4 fotos e vídeo/
  );
});

test('COMPARTILHAMENTO: com "vendendo em", a mensagem sai completa', () => {
  assert.equal(
    mensagemDeCompartilhamento({
      maquina: 'Escavadeira CAT 320D',
      fotos: 4,
      url: 'https://u',
      vendendoEm: 'Joinville/SC',
      vendedor: 'Nardinei Zanardi',
    }),
    'Veja minha Escavadeira CAT 320D com 4 fotos e vídeo no EuQuero: https://u' +
      ' - VENDENDO EM: Joinville/SC - Nardinei Zanardi'
  );
});

test('COMPARTILHAMENTO: as DUAS telas de compartilhamento usam a função', () => {
  // O texto que a tela monta tem que vir da função — senão uma delas
  // volta a escrever o número à mão.
  assert.match(wizard, /mensagemDeCompartilhamento\(\{/);
  assert.match(antiBloqueio, /mensagemDeCompartilhamento\(\{/);
  assert.match(wizard, /fotos: sellerPhotos\.length/);
  assert.match(antiBloqueio, /fotos: currentMachine\.images\?\.length/);
  // E nenhuma delas escreve "com 4 fotos" à mão.
  assert.doesNotMatch(semComentarios(wizard), /com 4 fotos/);
  assert.doesNotMatch(semComentarios(antiBloqueio), /com 4 fotos/);
});

// ═══════════════════════════════════════════════════════════════════
// 4. A VALIDADE — DERIVADA DA DATA PERSISTIDA
// ═══════════════════════════════════════════════════════════════════

test('VALIDADE: a expiração é a data de criação + 30 dias', () => {
  // created_at é o que o BANCO devolve.
  const criadoEm = '2026-11-01T12:00:00.000Z';
  const exp = expiracaoDoAnuncio(criadoEm);
  assert.ok(exp, 'deveria ter expiração');
  assert.equal(formatarDataBr(exp!), '01/12/2026');
  assert.equal(DIAS_PLAN_GRATIS, 30);
});

test('VALIDADE: a data de criação do banco é lida como ISO', () => {
  assert.equal(
    formatarDataBr(dataCriacaoConfiavel('2026-11-01T12:00:00.000Z')!),
    '01/11/2026'
  );
});

test('VALIDADE: 1970 NÃO é uma data de criação confiável', () => {
  // O mapeamento do banco usa `new Date(0)` quando created_at não vem.
  // Se isso contasse, todo anúncio pareceria vencido desde 1970.
  assert.equal(dataCriacaoConfiavel('1970-01-01T00:00:00.000Z'), null);
  assert.equal(dataCriacaoConfiavel(new Date(0).toISOString()), null);
  assert.equal(expiracaoDoAnuncio('1970-01-01T00:00:00.000Z'), null);
});

test('VALIDADE: sem data confiável, o rótulo diz que NÃO sabe', () => {
  const rotulo = rotuloDeExpiracao({ hoje: new Date(2026, 10, 19) });
  assert.equal(rotulo, TEXTO_VALIDADE_DESCONHECIDA);
  // E — o ponto principal — ele NÃO inventa "expira em 30 dias".
  assert.doesNotMatch(rotulo, /Expira em/);
  assert.doesNotMatch(rotulo, /30 dias/);
});

test('VALIDADE: a RECARGA do anúncio não muda a data', () => {
  // Mesmo anúncio, lido em dias diferentes. A DATA é a mesma — o prazo
  // não pode recomeçar a cada recarga.
  const criadoEm = '2026-11-19T12:00:00.000Z';
  const primeiro = rotuloDeExpiracao({ criadoEm, hoje: new Date(2026, 10, 19) });
  const depois = rotuloDeExpiracao({ criadoEm, hoje: new Date(2026, 10, 25) });

  const dataDe = (texto: string) => texto.slice(texto.lastIndexOf(' ') + 1);
  assert.equal(dataDe(primeiro), dataDe(depois));
  assert.equal(dataDe(primeiro), '19/12/2026');
  // O que muda é só a contagem de dias que faltam — e ela diminui.
  assert.match(primeiro, /Expira em 30 dias - 19\/12\/2026/);
  assert.match(depois, /Expira em 24 dias - 19\/12\/2026/);
});

test('VALIDADE: anúncio ANTIGO, sem expiresAt, diz que EXPIROU', () => {
  // Anúncio de 40 dias atrás, relido do banco: não tem `expiresAt`
  // (nunca foi persistido). A validade vem da data de criação.
  const criadoEm = '2026-10-10T12:00:00.000Z';
  const rotulo = rotuloDeExpiracao({ criadoEm, hoje: new Date(2026, 10, 19) });
  assert.equal(rotulo, 'Expirou em 09/11/2026');
  assert.doesNotMatch(rotulo, /Expira em/);
});

test('VALIDADE: anúncio já expirado continua dizendo "Expirou em..."', () => {
  // Em dois dias diferentes, o anúncio velho mostra a MESMA data.
  const criadoEm = '2026-10-10T12:00:00.000Z';
  const hoje = rotuloDeExpiracao({ criadoEm, hoje: new Date(2026, 10, 19) });
  const depois = rotuloDeExpiracao({ criadoEm, hoje: new Date(2026, 11, 30) });
  assert.equal(hoje, depois);
  assert.equal(hoje, 'Expirou em 09/11/2026');
});

test('VALIDADE: a PASSAGEM da data de expiração é respeitada', () => {
  // Quem tem a data na mão passa por ela — quando não há data de criação.
  assert.equal(
    rotuloDeExpiracao({
      expiracao: '19/12/2026',
      hoje: new Date(2026, 10, 19),
    }),
    'Expira em 30 dias - 19/12/2026'
  );
  assert.equal(
    rotuloDeExpiracao({
      expiracao: '26/10/2026',
      hoje: new Date(2026, 10, 19),
    }),
    'Expirou em 26/10/2026'
  );
});

test('VALIDADE: a data de criação tem prioridade sobre a data solta', () => {
  // A data PERSISTIDA manda. A data solta só entra quando não há
  // data de criação.
  const rotulo = rotuloDeExpiracao({
    criadoEm: '2026-11-19T12:00:00.000Z',
    expiracao: '01/01/2030',
    hoje: new Date(2026, 10, 19),
  });
  assert.match(rotulo, /19\/12\/2026/);
  assert.doesNotMatch(rotulo, /2030/);
});

test('VALIDADE: lerDataDeExpiracao aceita DD/MM/AAAA e ISO', () => {
  assert.equal(formatarDataBr(lerDataDeExpiracao('19/12/2026')!), '19/12/2026');
  assert.equal(
    formatarDataBr(lerDataDeExpiracao('2026-12-19T12:00:00.000Z')!),
    '19/12/2026'
  );
  assert.equal(lerDataDeExpiracao(''), null);
  assert.equal(lerDataDeExpiracao(null), null);
  assert.equal(lerDataDeExpiracao('1970-01-01T00:00:00.000Z'), null);
});

test('VALIDADE: lerDataBr rejeita data impossível', () => {
  assert.equal(lerDataBr('31/02/2026'), null);
  assert.equal(lerDataBr('19/13/2026'), null);
  assert.equal(lerDataBr('qualquer coisa'), null);
  assert.equal(lerDataBr(''), null);
  assert.equal(lerDataBr(null), null);
});

test('VALIDADE: o texto do momento da publicação sai no formato DD/MM/AAAA', () => {
  assert.equal(
    textoDeExpiracao(new Date(2026, 10, 19)),
    'Expira em 30 dias - 19/12/2026'
  );
  assert.equal(dataDeExpiracaoBr(new Date(2026, 10, 19)), '19/12/2026');
  assert.equal(dataDeExpiracaoBr(new Date(2026, 11, 20)), '19/01/2027');
  assert.equal(dataDeExpiracaoBr(new Date(2026, 0, 1)), '31/01/2026');
  assert.notEqual(
    dataDeExpiracaoBr(new Date(2026, 10, 19)),
    dataDeExpiracaoBr(new Date(2026, 10, 20))
  );
});

test('VALIDADE: a data chumbada saiu do código da tela', () => {
  assert.doesNotMatch(semComentarios(wizard), /26\/10\/2026/);
  assert.doesNotMatch(semComentarios(adCard), /26\/10\/2026/);
});

test('VALIDADE: a TELA usa a data persistida, não a data de hoje', () => {
  // O card passa o `created_at` que veio do banco.
  assert.match(adCard, /criadoEm: item\.createdAt/);
  assert.match(adCard, /rotuloDeExpiracao\(\{/);
  // E o formulário NÃO grava expiresAt no anúncio (o banco não tem a
  // coluna) — a validade é derivada.
  assert.doesNotMatch(wizard, /expiresAt: dataDeExpiracaoBr\(\),\s*\n\s*geoPreference/);
  assert.match(wizard, /A validade NÃO vai para o banco/);
  // A ProcuraPublica também deriva da data de criação.
  assert.match(productService, /expiracaoDoAnuncio\(item\.createdAt\)/);
  assert.doesNotMatch(productService, /item\.expiresAt \|\|/);
});

// ═══════════════════════════════════════════════════════════════════
// 5. O CPF DE TESTE
// ═══════════════════════════════════════════════════════════════════

test('CPF: NÃO existe validação de dígito verificador no projeto', () => {
  // Uma validação de CPF calcula os dois dígitos verificadores: soma
  // ponderada por pesos e módulo 11. Nenhum arquivo do projeto faz
  // isso — o CPF é só uma chave de contagem e de comparação.
  const comValidacao: string[] = [];
  for (const arquivo of arquivosDeCodigo(join(raiz, 'src'))) {
    const texto = readFileSync(arquivo, 'utf-8');
    if (!/cpf/i.test(texto)) continue;
    const calculaDigito =
      /%\s*11/.test(texto) ||
      /\b(dv1|dv2|digitoVerificador|dvCpf)\b/i.test(texto) ||
      /\[\s*[2-3,\s]+\]\s*\.reduce/.test(texto);
    if (calculaDigito) comValidacao.push(arquivo.replace(raiz, ''));
  }
  assert.deepEqual(
    comValidacao,
    [],
    'o projeto ganhou uma validação de dígito verificador de CPF'
  );
});

test('CPF: o formulário aceita o CPF de teste do Dono', () => {
  // O campo guarda o texto como veio — não há trava, nem máscara que
  // rejeite, nem validação no onChange.
  assert.match(wizard, /setSellerCpf\(e\.target\.value\)/);
  assert.doesNotMatch(wizard, /setSellerCpf\([^)]*validate|validarCpf\(/);
});

test('CPF: a trava do "Publicar" é o contador de 5, não o CPF', () => {
  // Um CPF desconhecido conta 0 produtos — o botão fica habilitado.
  // A REGEX foi afrouxada (a expectativa NÃO mudou): o botão
  // carregando também desabilita, então a expressão agora é
  // "loading OU (sem vídeo E contador em 5)". O que este teste
  // garante é o que importa: a trava é o CONTADOR DE 5, e não o CPF.
  assert.match(
    wizard,
    /disabled=\{[^}]*!sellerVideoUrl\.trim\(\) && cpfProductsCount >= 5[^}]*\}/
  );
  assert.match(wizard, /return clean === '12345678900' \? 2 : 0;/);
});

test('CPF: o CPF de teste do Dono (999.999.999-99) NÃO é barrado', () => {
  // A regra de contagem é extraída do próprio código do formulário e
  // executada com o CPF de teste. O resultado tem que ser 0 — o que
  // deixa o botão "Publicar" habilitado.
  const achado = wizard.match(/return clean === '(\d+)' \? (\d+) : (\d+);/);
  assert.ok(achado, 'a regra de contagem do CPF mudou de forma');
  const [, cpfConhecido, quandoTem, quandoNaoTem] = achado;
  const conta = (cpf: string): number =>
    cpf === cpfConhecido ? Number(quandoTem) : Number(quandoNaoTem);

  // 999.999.999-99 → só os dígitos → não é o CPF conhecido → 0.
  assert.equal(conta('99999999999'), 0);
  assert.equal(conta('999.999.999-99'.replace(/\D/g, '')), 0);
  // O único CPF com contagem > 0 é o de demonstração do próprio app.
  assert.equal(conta('12345678900'), 2);
});
