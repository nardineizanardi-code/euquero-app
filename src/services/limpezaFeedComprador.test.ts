/**
 * LIMPEZA DO FEED DO COMPRADOR — O QUE O DONO VIU.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE O DONO RELATOU
 *
 *  1. A maquina real (Sinomach, intent 'sell') nao aparecia, embora o
 *     banco entregasse os dados (o contador de Maquinas subiu para 3).
 *  2. No lugar da maquina, aparecia o banner do "Carlos Mendes", cards
 *     de "Comprador em Curitiba/BH" e o aviso de "Nao achamos em SC".
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE ESTE ARQUIVO TRAVA
 *
 *  - O BANNER do comprador ficticio nao volta.
 *  - O COMPRADOR FICTICIO nao volta (nem como valor padrao).
 *  - O PAINEL de compradores ficticios so existe como modal (nunca
 *    no meio do feed, com o botao "Desbloquear por R$ 19,90").
 *  - O AVISO de escopo so aparece quando NAO ha resultado real.
 *  - A ESCOLHA de geografia ("Brasil todo") manda na vitrine: e o
 *    contador e o card contam a MESMA coisa.
 *  - A UF do vendedor nunca e 'SP' chutada: vem da cidade escrita
 *    como "Cidade/UF", e sem UF nao publica.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE ESTE ARQUIVO NAO PROVA
 *
 * Que o banco entrega a linha, que a RLS libera a vitrine e que a
 * maquina aparece na tela. Isso se prova no Preview, com o app
 * rodando. Aqui a garantia e sobre o CODIGO.
 *
 * Roda com o que ja vem no projeto:
 *   node --import ./test-helpers/register.mjs --test src/services/limpezaFeedComprador.test.ts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '..', '..');
const app = readFileSync(join(raiz, 'src', 'App.tsx'), 'utf-8');
const wizard = readFileSync(join(raiz, 'src', 'components', 'WizardModal.tsx'), 'utf-8');

// ═══════════════════════════════════════════════════════════════════
// 1. O LIXO VISUAL SAIU DA TELA
// ═══════════════════════════════════════════════════════════════════

test('LIXO: o banner do "Carlos Mendes" nao e mais renderizado', () => {
  assert.doesNotMatch(
    app,
    /\{compradorSalvo && \(/,
    'o banner do EloMatch voltou a ser renderizado'
  );
  assert.doesNotMatch(
    app,
    /Ol[aá], \{compradorSalvo\.nome\}/,
    'o banner do comprador ficticio voltou'
  );
});

test('LIXO: o app nao inventa mais um comprador quando nao ha pedido salvo', () => {
  assert.doesNotMatch(
    app,
    /nome: 'Carlos Mendes'/,
    'o comprador ficticio voltou como valor padrao'
  );
  assert.doesNotMatch(
    app,
    /cidade: 'Joinville\/SC'/,
    'a cidade ficticia voltou como valor padrao'
  );
  // E o valor padrao passa a ser NENHUM comprador.
  const bloco = trecho(
    app,
    'const [compradorSalvo, setCompradorSalvo]',
    '// CONTADOR DE COMPRADORES ATIVOS'
  );
  assert.match(
    bloco,
    /return null;/,
    'sem pedido salvo, nao ha comprador'
  );
});

test('LIXO: o painel de compradores ficticios so existe como MODAL', () => {
  // O componente devolvia a versao INLINE antes do if (isOpenAsModal):
  // os cards de comprador ficavam no fim da tela de todo mundo.
  const iPainel = app.indexOf('<PretendentesTinderPanel');
  assert.ok(iPainel > -1, 'nao achei o painel');

  // O painel esta dentro de um condicional que so abre quando a
  // pessoa pede — e o modo e o de MODAL.
  const iAbertura = app.slice(0, iPainel).lastIndexOf('{isPretendentesOpen && (');
  assert.ok(iAbertura > -1, 'o painel precisa ficar dentro do condicional que o abre');
  assert.ok(
    iPainel - iAbertura < 1200,
    'o painel nao esta dentro do condicional que o abre'
  );
  assert.match(
    app.slice(iPainel, iPainel + 200),
    /isOpenAsModal/,
    'o painel tem que abrir como modal'
  );
  // E o texto de desbloqueio nao vaza para a tela renderizada.
  const jsx = app.slice(app.indexOf('\n  return (\n'));
  assert.doesNotMatch(
    jsx,
    /Desbloquear por R\$ 19,90/,
    'o botao de desbloquear vazou para a tela'
  );
});

test('AVISO: o "Nao achamos anuncios suficientes..." so aparece SEM resultado real', () => {
  assert.match(
    app,
    /avisoDoEscopo\(escopoRegional\) && filteredListings\.length === 0/,
    'o aviso de escopo precisa estar preso a "nao ha resultado"'
  );
});

// ═══════════════════════════════════════════════════════════════════
// 2. OS CARDS: O CONTADOR E A TELA CONTAM A MESMA COISA
// ═══════════════════════════════════════════════════════════════════

test('CARDS: a escolha de geografia ("Brasil todo") manda na vitrine', () => {
  assert.match(
    app,
    /geoScopeFilter !== 'brasil_todo' &&\s*!passaNoEscopoRegional\(item, escopoRegional\)/,
    'a escolha explicita de geografia precisa vencer o escopo automatico'
  );
});

test('CARDS: o feed renderiza o AdCard com o item real do filtro', () => {
  // O mapa da tela recebe o item do filtro que o contador usa.
  assert.match(
    app,
    /const filtrados = categoryListings/,
    'a vitrine precisa nascer da lista que o contador conta'
  );
  assert.match(
    app,
    /<AdCard\s+item=\{item\}/,
    'o AdCard tem que receber o anuncio real'
  );
  // E o contador dos chips conta a MESMA base.
  assert.match(
    app,
    /À Venda \(\{categoryListings\.filter\(\(i\) => i\.intent === 'sell'\)\.length\}\)/,
    'o contador de "A Venda" tem que contar a base do feed'
  );
});

test('CARDS: o contador conta o MESMO conjunto que a tela renderiza', () => {
  // A contagem usava [...locais, ...publicos]: o espelho local
  // (localStorage) e a linha do banco contavam como DOIS anuncios,
  // enquanto a tela renderiza a uniao DEDUPLICADA. A pessoa via
  // "3 maquinas" e 2 cards.
  assert.match(
    app,
    /contarResultadosDaBusca\(\{[\s\S]{0,600}?locais: listingsCombinados,[\s\S]{0,80}?publicos: \[\],/,
    'a contagem tem que usar a uniao que a tela renderiza'
  );
  assert.doesNotMatch(
    app,
    /contarResultadosDaBusca\(\{[\s\S]{0,600}?locais: listings,/,
    'a contagem ainda concatena as duas listas'
  );
});

// ═══════════════════════════════════════════════════════════════════
// 3. A UF DO VENDEDOR NUNCA E CHUTADA
// ═══════════════════════════════════════════════════════════════════

test('UF: o vendedor nao pode gravar "SP" quando a cidade nao tem "/"', () => {
  assert.doesNotMatch(
    wizard,
    /locationState: sellerCity/,
    'a UF ainda e derivada com o "SP" como padrao'
  );
  assert.doesNotMatch(
    wizard,
    /\? 'SP',/,
    'o "SP" chutado ainda existe no formulario do vendedor'
  );
  assert.match(
    wizard,
    /parsearCidadeUf\(sellerCity\)/,
    'a UF tem que vir do parser de "Cidade/UF"'
  );
  assert.match(
    wizard,
    /locationState: locationStateDaCidade/,
    'o payload tem que gravar a UF da cidade'
  );
});

test('UF: sem UF, o anuncio nao e publicado', () => {
  assert.match(
    wizard,
    /if \(!locationCity \|\| !locationState\) \{[\s\S]{0,600}?setSellerCityError\([\s\S]{0,400}?return;/,
    'a publicacao tem que ser barrada quando falta a UF'
  );
  // E a pessoa ve o motivo.
  assert.match(
    wizard,
    /\{sellerCityError && \(/,
    'o erro da cidade tem que aparecer no formulario'
  );
});

// ═══════════════════════════════════════════════════════════════════
// AJUDA
// ═══════════════════════════════════════════════════════════════════

/** Recorta um trecho do fonte entre duas ancoras. */
function trecho(fonte: string, inicio: string, fim: string): string {
  const i = fonte.indexOf(inicio);
  assert.ok(i > -1, 'nao achei o inicio: ' + inicio);
  const j = fonte.indexOf(fim, i + inicio.length);
  assert.ok(j > -1, 'nao achei o fim: ' + fim);
  return fonte.slice(i, j);
}
