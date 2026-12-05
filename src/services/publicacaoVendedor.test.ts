/**
 * PUBLICAÇÃO DO VENDEDOR — O FLUXO QUE ABRI A TELA ERRADA.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE O DONO PEDIU
 *
 *  1. Um anúncio `sell` NUNCA abre a tela "Nenhuma máquina compatível
 *     agora" — essa tela é do COMPRADOR.
 *  2. O formulário do vendedor só aparece DEPOIS do login.
 *  3. A tela de sucesso só aparece depois que o BANCO confirma.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE ACONTECEU NO PREVIEW
 *
 * "Publicar Anúncio Grátis" sem sessão mostrava a tela de busca vazia
 * do COMPRADOR. Duas coisas réservationadas ao mesmo tempo: o anúncio
 * não foi gravado (não havia sessão, e o erro era engolido) e, mesmo
 * assim, o app mostrou "sucesso" e abriu a tela errada por cima.
 *
 * ─────────────────────────────────────────────────────────────────────
 * POR QUE ESTES TESTES EXISTEM
 *
 * A tela errada é sintoma, não causa. A causa são as três garantias
 * acima: o caminho do vendedor é COM SESSÃO, a gravação é ESPERADA,
 * e o estado vazio da busca é do comprador. Se alguém mexer em uma
 * dessas três, este arquivo avisa — sem navegador e sem backend.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE ESTES TESTES NÃO PROVA
 *
 * Que o Supabase grava de verdade, que a RLS libera o insert do
 * vendedor, que o bucket aceita as fotos, que o modal aparece na
 * tela e que a pessoa consegue publicar pelo celular. Isso se prova
 * no Preview, com o app rodando e com a sessão de verdade.
 *
 * Roda com o que já vem no projeto:
 *   node --import ./test-helpers/register.mjs --test src/services/publicacaoVendedor.test.ts
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const raiz = join(import.meta.dirname, '..', '..');
const app = readFileSync(join(raiz, 'src', 'App.tsx'), 'utf-8');
const wizard = readFileSync(join(raiz, 'src', 'components', 'WizardModal.tsx'), 'utf-8');

// ═══════════════════════════════════════════════════════════════════
// AS DUAS REGRAS, EM FORMA EXECUTÁVEL
// ═══════════════════════════════════════════════════════════════════

/**
 * O estado vazio ("Nenhuma máquina compatível agora") é do COMPRADOR.
 * Quem publica é o VENDEDOR: essa tela nunca é a resposta dele.
 */
function abreEstadoVazioDaBusca(intent: 'buy' | 'sell', houveMatch: boolean): boolean {
  return !houveMatch && intent === 'buy';
}

/** O formulário do vendedor é um caminho com conta. O do comprador, não. */
function exigeLoginParaPublicar(intent: 'buy' | 'sell', temSessao: boolean): boolean {
  return intent === 'sell' && !temSessao;
}

test('REGRA: o estado vazio da busca é do COMPRADOR, nunca do vendedor', () => {
  assert.equal(abreEstadoVazioDaBusca('sell', false), false);
  assert.equal(abreEstadoVazioDaBusca('sell', true), false);
  assert.equal(abreEstadoVazioDaBusca('buy', false), true);
  assert.equal(abreEstadoVazioDaBusca('buy', true), false);
});

test('REGRA: só o caminho do vendedor exige login', () => {
  assert.equal(exigeLoginParaPublicar('sell', false), true);
  assert.equal(exigeLoginParaPublicar('sell', true), false);
  assert.equal(exigeLoginParaPublicar('buy', false), false);
  assert.equal(exigeLoginParaPublicar('buy', true), false);
});

// ═══════════════════════════════════════════════════════════════════
// 1. O FORMULÁRIO DO VENDEDOR SÓ ABRE DEPOIS DO LOGIN
// ═══════════════════════════════════════════════════════════════════

test('LOGIN: o vendedor sem sessão abre o login, com a mensagem pedida', () => {
  const bloco = semComentarios(
    trecho(app, 'const handleOpenWizard', 'const handleTenhoEssaMaquina')
  );
  const guarda = bloco.indexOf("if (intent === 'sell' && !sessao) {");
  assert.ok(guarda > -1, 'não achei a trava de sessão do vendedor');

  const dentroDaGuarda = bloco.slice(guarda, bloco.indexOf('setWizardIntent(intent)'));
  assert.match(
    dentroDaGuarda,
    /setMotivoDoAuth\('Faça login para anunciar sua máquina'\)/,
    'a tela de login tem que dizer por que ela apareceu'
  );
  assert.match(dentroDaGuarda, /setAuthAberto\(true\)/);
  assert.match(dentroDaGuarda, /return;/);
});

test('LOGIN: o COMPRADOR continua abrindo a ficha de busca sem login', () => {
  const bloco = semComentarios(
    trecho(app, 'const handleOpenWizard', 'const handleTenhoEssaMaquina')
  );
  const guarda = bloco.indexOf("if (intent === 'sell' && !sessao) {");
  assert.ok(guarda > -1, 'não achei a trava de sessão do vendedor');

  // A trava tem que ser SÓ do caminho do vendedor. Se um dia ela
  // virar "if (!sessao)", o COMPRADOR volta a pedir login — e este
  // teste tem que gritar.
  const linhaDaGuarda = bloco.slice(guarda, bloco.indexOf('\n', guarda));
  assert.match(
    linhaDaGuarda,
    /intent === 'sell'/,
    'a trava de sessão tem que ser SÓ do caminho do vendedor'
  );

  const antesDaGuarda = bloco.slice(0, guarda);
  assert.doesNotMatch(
    antesDaGuarda,
    /sessao|sessão|logado|auth/i,
    'o COMPRADOR não pode ser barrado por sessão'
  );

  const depoisDaGuarda = bloco.slice(guarda);
  assert.match(depoisDaGuarda, /setWizardIntent\(intent\)/);
  assert.match(depoisDaGuarda, /setIsWizardOpen\(true\)/);
});

test('LOGIN: a porta "Tenho essa máquina" passa pelo MESMO portão', () => {
  const bloco = semComentarios(
    trecho(app, 'const handleTenhoEssaMaquina', '// Create Listing')
  );
  assert.match(bloco, /handleOpenWizard\('sell'\)/);
  assert.doesNotMatch(
    bloco,
    /setIsWizardOpen\(true\)/,
    'essa porta não pode abrir o formulário do vendedor direto'
  );
});

// ═══════════════════════════════════════════════════════════════════
// 2. A TELA DE SUCESSO SÓ ABRE DEPOIS QUE O BANCO CONFIRMA
// ═══════════════════════════════════════════════════════════════════

const blocoCreate = () =>
  semComentarios(
    trecho(app, 'const handleCreateListing', '// mini-1.1: caminho ASSÍNCRONO do COMPRADOR')
  );

test('BANCO: a publicação do vendedor ESPERA a gravação', () => {
  const bloco = blocoCreate();
  assert.match(bloco, /const handleCreateListing = async/);
  assert.match(bloco, /await backend\.salvar\(newItem\)/);

  const iAwait = bloco.indexOf('await backend.salvar(newItem)');
  const iOk = bloco.indexOf('return { ok: true }');
  assert.ok(iAwait > -1, 'não achei o await do banco');
  assert.ok(iOk > iAwait, 'o sucesso tem que vir DEPOIS do await do banco');
});

test('BANCO: sem sessão ou sem backend, a publicação FALHA em vez de fingir sucesso', () => {
  const bloco = blocoCreate();
  assert.match(
    bloco,
    /if \(!sessao\) \{[\s\S]{0,400}?return \{ ok: false, mensagem: 'Faça login para anunciar sua máquina' \}/,
    'sem sessão, o vendedor tem que receber o aviso de login'
  );
  assert.match(
    bloco,
    /if \(!backend\.configurado\) \{[\s\S]{0,400}?return \{[\s\S]{0,200}?ok: false/,
    'sem backend, a publicação tem que falhar'
  );
});

test('BANCO: a falha desfaz o espelho local e devolve o motivo real', () => {
  const bloco = blocoCreate();
  const iCatch = bloco.lastIndexOf('} catch (e) {');
  assert.ok(iCatch > -1, 'não achei o catch do vendedor');

  const noCatch = bloco.slice(iCatch);
  assert.match(noCatch, /desfazerEspelho\(\)/, 'um anúncio não gravado não fica na lista');
  assert.match(noCatch, /return \{ ok: false, mensagem \}/);
  assert.doesNotMatch(noCatch, /return \{ ok: true \}/, 'no catch não pode haver sucesso');
});

test('BANCO: o caminho antigo (gravar em segundo plano e engolir o erro) sumiu', () => {
  const bloco = blocoCreate();
  assert.doesNotMatch(
    bloco,
    /if \(sessao && backend\.configurado\)/,
    'a gravação não pode mais ser condicionada e silenciosa'
  );
  assert.doesNotMatch(
    bloco,
    /\.catch\(\(\) => \{\}\)/,
    'o erro do banco não pode mais ser engolido em silêncio'
  );
});

test('MODAL: a tela de sucesso do vendedor abre em UM lugar só, depois do banco', () => {
  const bloco = semComentarios(trecho(wizard, 'const publicarAnuncio', 'const currentDetails'));
  assert.match(bloco, /const publicado = await finalizeSellerListing\(pago\);/);
  assert.match(bloco, /if \(!publicado\) return false;/);

  const iAwait = bloco.indexOf('await finalizeSellerListing');
  const iSet = bloco.indexOf('setSellerStep(3)');
  assert.ok(iAwait > -1, 'não achei o await da gravação');
  assert.ok(iSet > iAwait, 'a tela de sucesso vem depois do banco');

  assert.equal(
    wizard.split('setSellerStep(3)').length - 1,
    1,
    'a tela de sucesso do vendedor só pode abrir em um lugar do arquivo'
  );
});

test('MODAL: o envio grátis e os DOIS pagamentos esperam o banco', () => {
  const bloco = semComentarios(
    trecho(wizard, 'const handleSellerToCheckout', 'const currentDetails')
  );
  assert.match(bloco, /await publicarAnuncio\(false\)/);
  assert.equal(
    bloco.split('await publicarAnuncio(true)').length - 1,
    2,
    'PIX e cartão têm que esperar o banco'
  );
  assert.equal(
    bloco.split('finalizeSellerListing(pago)').length - 1,
    1,
    'só o publicarAnuncio chama a gravação'
  );
});

test('MODAL: os efeitos locais do vendedor só acontecem DEPOIS que o banco confirmou', () => {
  const bloco = semComentarios(
    trecho(wizard, 'const finalizeSellerListing', 'const publicarAnuncio')
  );
  const iBanco = bloco.indexOf('await onSubmitListing(');
  assert.ok(iBanco > -1, 'a gravação não está sendo esperada');

  const efeitos = [
    "'videosUsadosPorCPF'",
    "'euquero_cpf_videos'",
    "'euquero_cpf_products'",
    "'vendedor_dados'",
    "'euquero_banco_vendedores'",
  ];
  for (const efeito of efeitos) {
    const i = bloco.indexOf(efeito);
    assert.ok(i > iBanco, 'efeito local antes do banco: ' + efeito);
  }
});

test('MODAL: o motivo real da falha aparece para a pessoa', () => {
  assert.equal(
    wizard.split('{submitSellerError && (').length - 1,
    2,
    'o erro precisa aparecer no formulário e no checkout'
  );
  const bloco = semComentarios(
    trecho(wizard, 'const finalizeSellerListing', 'const publicarAnuncio')
  );
  assert.match(bloco, /resultado\.mensagem/, 'a mensagem que vem do banco tem que ser a exibida');
});

// ═══════════════════════════════════════════════════════════════════
// 3. A TELA ERRADA: O ESTADO VAZIO É DO COMPRADOR
// ═══════════════════════════════════════════════════════════════════

test('ESTADO VAZIO: a publicação do vendedor NÃO abre a tela de busca do comprador', () => {
  const bloco = blocoCreate();

  const iGuarda = bloco.indexOf("else if (newListingData.intent === 'buy') {");
  const iVazio = bloco.indexOf('setBuscaSemResultado(true)');
  assert.ok(iGuarda > -1, 'o estado vazio precisa de uma condição explícita');
  assert.ok(iVazio > iGuarda, 'o estado vazio tem que estar dentro da condição do comprador');

  assert.equal(
    bloco.split('setBuscaSemResultado(true)').length - 1,
    1,
    'o caminho do vendedor não pode abrir o estado vazio'
  );
});

test('ESTADO VAZIO: a tela de busca continua existindo para o COMPRADOR', () => {
  // O modal do comprador não foi removido: o que mudou é QUANDO ele
  // abre. Quem procura e não acha continua vendo a tela de busca vazia.
  assert.match(app, /buscaSemResultado/);
  assert.match(app, /setBuscaSemResultado\(false\)/);
});

// ═══════════════════════════════════════════════════════════════════
// AJUDA
// ═══════════════════════════════════════════════════════════════════

/** Recorta um trecho do fonte entre duas âncoras. */
function trecho(fonte: string, inicio: string, fim: string): string {
  const i = fonte.indexOf(inicio);
  assert.ok(i > -1, 'não achei o início: ' + inicio);
  const j = fonte.indexOf(fim, i + inicio.length);
  assert.ok(j > -1, 'não achei o fim: ' + fim);
  return fonte.slice(i, j);
}

/** Tira os comentários de linha (//) de um trecho. */
function semComentarios(texto: string): string {
  return texto
    .split('\n')
    .map((linha) => {
      const i = linha.indexOf('//');
      return i > -1 ? linha.slice(0, i) : linha;
    })
    .join('\n');
}
