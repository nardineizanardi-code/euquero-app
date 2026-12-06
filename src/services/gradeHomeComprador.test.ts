/**
 * A HOME COMO MARKETPLACE (Tarefa 1.4) — o que este arquivo trava.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE O DONO PEDIU
 *
 *  1. A Home vira GRADE: 2 cards por linha no celular, 3 ou 4 no
 *     computador. O card gigante (uma coluna, foto enorme, um card
 *     por vez) sai.
 *  2. A Home mostra SÓ o que está À VENDA. As procuras vão para uma
 *     aba separada ("Procuras").
 *  3. O anúncio com flag de destaque/premium aparece NO TOPO da grade,
 *     com selo dourado/laranja.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE ESTE ARQUIVO NÃO PROVA
 *
 * Que a grade fica bonita na tela, que o card cabe em 150px de foto,
 * nem que a vitrine do banco entrega anúncio. Isso se prova no
 * Preview, com o app rodando. Aqui a garantia é sobre o CÓDIGO: a
 * regra de destaque é testada por COMPORTAMENTO, e a montagem da
 * grade é testada por âncora no fonte.
 *
 * Roda com o que já vem no projeto:
 *   node --import ./test-helpers/register.mjs --test src/services/gradeHomeComprador.test.ts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ehDestaque,
  ordenarComDestaquePrimeiro,
  TEXTO_DESTAQUE,
} from './destaqueAnuncio';

const raiz = join(import.meta.dirname, '..', '..');
const app = readFileSync(join(raiz, 'src', 'App.tsx'), 'utf-8');
const adCard = readFileSync(join(raiz, 'src', 'components', 'AdCard.tsx'), 'utf-8');

// ═══════════════════════════════════════════════════════════════════
// 1. A GRIDE
// ═══════════════════════════════════════════════════════════════════

test('GRADE: a vitrine e uma grade (2 no celular, 3 e 4 no computador)', () => {
  assert.match(
    app,
    /grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4/,
    'a vitrine precisa ser uma grade com 2 colunas no celular'
  );
  assert.doesNotMatch(
    app,
    /max-w-xl mx-auto space-y-10/,
    'a coluna unica do feed estilo Tinder ainda esta no lugar'
  );
  assert.doesNotMatch(
    app,
    /BARRA SUPERIOR ESTILO STORY/,
    'a barra de stories do feed Tinder ainda esta no lugar'
  );
});

test('GRADE: o card tem foto com ALTURA FIXA', () => {
  assert.match(
    adCard,
    /h-\[150px\]/,
    'a foto do card precisa ter altura fixa'
  );
  assert.doesNotMatch(
    adCard,
    /aspect-\[4\/3\]/,
    'a foto do card ainda usa proporcao em vez de altura fixa'
  );
});

test('GRADE: o card mostra TITULO, PRECO e LOCALIZACAO', () => {
  assert.match(adCard, /\{item\.title\}/, 'o card precisa mostrar o titulo');
  assert.match(
    adCard,
    /precoDoCard\(item\.price, \{ sufixo: 'R\$ ' \}\)/,
    'o card precisa mostrar o preco'
  );
  assert.match(
    adCard,
    /\{item\.locationCity\}/,
    'o card precisa mostrar a localizacao'
  );
});

test('GRADE: o botao de contato e COMPACTO', () => {
  assert.match(
    adCard,
    /py-2 px-2 rounded-lg bg-slate-900/,
    'o botao de contato precisa ser compacto'
  );
  assert.doesNotMatch(
    adCard,
    /flex-1 py-3 px-4 rounded-xl bg-slate-900/,
    'o botao gigante do card antigo continua no lugar'
  );
});

// ═══════════════════════════════════════════════════════════════════
// 2. A HOME E DE VENDA
// ═══════════════════════════════════════════════════════════════════

test('HOME: a Home abre nas VENDAS (nao em "todos")', () => {
  assert.match(
    app,
    /useState<'all' \| 'buy' \| 'sell'>\('sell'\)/,
    'a Home precisa abrir mostrando o que esta a venda'
  );
});

test('HOME: as procuras foram para a aba "Procuras" e o "Todos" saiu', () => {
  assert.match(
    app,
    /Procuras \(\{categoryListings\.filter\(\(i\) => i\.intent === 'buy'\)\.length\}\)/,
    'a aba de procuras precisa existir'
  );
  assert.doesNotMatch(
    app,
    /Todos \(\{categoryListings\.length\}\)/,
    'a aba "Todos" ainda existe na Home'
  );
  assert.doesNotMatch(
    app,
    /setIntentFilter\('all'\)/,
    'ninguem pode devolver a Home para "todos"'
  );
});

// ═══════════════════════════════════════════════════════════════════
// 3. DESTAQUE
// ═══════════════════════════════════════════════════════════════════

test('DESTAQUE: a regra reconhece as flags do anuncio', () => {
  assert.equal(ehDestaque({ isFeatured: true }), true, 'a flag booleana manda');
  assert.equal(ehDestaque({ badge: 'premium' }), true, 'o badge premium e destaque');
  assert.equal(ehDestaque({ tier: 'premium_25' }), true, 'o tier premium e destaque');
  assert.equal(ehDestaque({ highlightDays: 7 }), true, 'dias de destaque sao destaque');
});

test('DESTAQUE: o plano gratis, o dealer e o badge verificado NAO sao destaque', () => {
  assert.equal(ehDestaque({ tier: 'free' }), false, 'o plano gratis nao e destaque');
  assert.equal(ehDestaque({ badge: 'none' }), false, 'sem badge nao ha destaque');
  assert.equal(ehDestaque({ tier: 'dealer_30' }), false, 'dealer e VERIFICADO, nao destaque');
  assert.equal(ehDestaque({ badge: 'verified' }), false, 'verificado nao e destaque');
  assert.equal(ehDestaque({ highlightDays: 0 }), false, 'destaque vencido nao e destaque');
  assert.equal(ehDestaque(null), false, 'anuncio nenhum nao e destaque');
  assert.equal(ehDestaque({}), false, 'anuncio sem sinal nao e destaque');
});

test('DESTAQUE: os destaques vao para o topo e a ordem de cada grupo se mantem', () => {
  const lista = [
    { id: 'a' },
    { id: 'b', tier: 'premium_25' },
    { id: 'c' },
    { id: 'd', isFeatured: true },
    { id: 'e' },
  ];
  const saida = ordenarComDestaquePrimeiro(lista);
  assert.deepEqual(
    saida.map((i) => i.id),
    ['b', 'd', 'a', 'c', 'e'],
    'os destaques devem subir, e os demais devem manter a ordem'
  );
});

test('DESTAQUE: a ordem da grade NAO mexe na lista de entrada', () => {
  const lista = [{ id: 'a' }, { id: 'b', tier: 'premium_25' }];
  const copia = lista.map((i) => ({ ...i }));
  ordenarComDestaquePrimeiro(lista);
  assert.deepEqual(lista, copia, 'a lista original foi mutada');
});

test('DESTAQUE: o card pinta o selo e a grade usa a MESMA regra', () => {
  assert.match(adCard, /ehDestaque\(item\)/, 'o card precisa usar a regra de destaque');
  assert.match(adCard, /TEXTO_DESTAQUE/, 'o card precisa mostrar o selo');
  assert.equal(TEXTO_DESTAQUE, 'DESTAQUE', 'o texto do selo mudou');
  assert.match(
    app,
    /ordenarComDestaquePrimeiro\(filteredListings\)/,
    'a grade precisa usar a mesma regra para colocar os destaques no topo'
  );
});

// ═══════════════════════════════════════════════════════════════════
// 4. O QUE A GRADE NÃO QUEBROU
// ═══════════════════════════════════════════════════════════════════

test('GRADE: a propaganda continua a cada 4 anuncios, ocupando a linha inteira', () => {
  assert.match(app, /\(index \+ 1\) % 4 === 0/, 'a propaganda de 4 em 4 sumiu');
  assert.match(app, /col-span-full/, 'a propaganda precisa ocupar a linha inteira da grade');
});

test('GRADE: o card continua passando pela trava de login', () => {
  assert.match(
    app,
    /onConnectChat=\{\(it\) => handleStartChatForItem\(it\)\}/,
    'o card nao passa mais pela trava de login'
  );
});
