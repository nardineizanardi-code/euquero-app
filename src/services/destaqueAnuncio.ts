/**
 * DESTAQUE - a regra que decide quem fica no topo da grade.
 *
 * ─────────────────────────────────────────────────────────────────────
 * POR QUE ESTE ARQUIVO EXISTE
 *
 * O Dono pediu que um anuncio 'com a flag de destaque/premium' apareca
 * no TOPO da grade, com selo dourado/laranja. Para isso, duas coisas
 * precisam concordar no mesmo lugar:
 *
 *   1. QUEM tem a flag   -> este arquivo.
 *   2. ONDE ela aparece  -> o AdCard (o selo) e o App.tsx (a ordem
 *                           da grade).
 *
 * Se as duas respostas forem escritas separadas, elas divergem: um dia
 * o card pinta o selo e a grade nao coloca em cima (ou o contrario).
 * Por isso a regra mora aqui, num modulo puro - sem React, sem
 * navegador, sem DOM - e e testada por comportamento.
 *
 * ─────────────────────────────────────────────────────────────────────
 * A HONESTIDADE DOS DADOS (importante)
 *
 * As flags de destaque existem no MODELO (badge, tier, highlightDays).
 * Mas a vitrine publica as ZERA de proposito: publicRowToItem devolve
 * 'tier: free', 'highlightDays: 0' e 'badge: none', e a coluna nem
 * entra na selecao publica.
 *
 * Ou seja: para os anuncios que vem do banco, este modulo responde
 * 'nao' - e esta CORRETO. Ligar o selo no banco e mudar a view, e isso
 * esta fora do escopo de frontend.
 *
 * Este modulo nao inventa destaque. Ele pergunta, de forma unica e
 * explicita, se o anuncio tem a flag. Quando a view passar a expor a
 * coluna, o selo acende sozinho, sem novo patch.
 * ─────────────────────────────────────────────────────────────────────
 */

/**
 * Os sinais que podem dizer 'este anuncio e destaque'.
 *
 * Todos sao opcionais: um anuncio novo, sem nenhum destes campos,
 * simplesmente nao e destaque. Nenhum campo e inventado aqui.
 */
export interface SinaisDeDestaque {
  /** O selo do anuncio: 'premium' | 'verified' | 'none'. */
  badge?: string | null;
  /** A faixa do plano: 'free' | 'premium_15' | 'premium_25' | ... */
  tier?: string | null;
  /** Quantos dias de destaque ainda restam. Zero = nao e destaque. */
  highlightDays?: number | null;
  /**
   * A flag booleana de destaque. NAO existe na view publica atual -
   * mas o Dono a nomeou (is_featured) e ela e aceita aqui para que o
   * dia em que a coluna aparecer nao exija outro patch.
   */
  isFeatured?: boolean | null;
}

/** O texto do selo. Uma constante so, para card e teste falarem igual. */
export const TEXTO_DESTAQUE = 'DESTAQUE';

/**
 * Este anuncio e destaque?
 *
 * A regra e ORDEM de confianca: a flag booleana explicita manda;
 * depois o badge 'premium'; depois o tier de plano premium; depois
 * os dias de destaque restantes.
 *
 * O que NAO e destaque:
 *   - 'tier: free' (o plano gratis) - e o padrao, nao uma banda.
 *   - 'tier: dealer*' - o selo e VERIFICADO, nao DESTAQUE. Sao
 *     coisas diferentes na tela, e misturar as duas seria mentir
 *     sobre o plano que a pessoa pagou.
 *   - 'highlightDays: 0' - o destaque ja acabou.
 */
export const ehDestaque = (anuncio: SinaisDeDestaque | null | undefined): boolean => {
  if (!anuncio) return false;

  if (anuncio.isFeatured === true) return true;
  if (anuncio.badge === 'premium') return true;

  const tier = (anuncio.tier ?? '').toString().trim().toLowerCase();
  if (tier.startsWith('premium')) return true;

  const dias = Number(anuncio.highlightDays ?? 0);
  if (Number.isFinite(dias) && dias > 0) return true;

  return false;
};

/**
 * A ordem da grade: os destaques primeiro, o resto na ordem que veio.
 *
 * A ordem dentro de cada grupo e PRESERVADA (a lista de entrada nao e
 * reordenada dentro do grupo). A lista de entrada e a do filtro da
 * tela - que ja vem por proximidade (regiao, vizinhos, o resto) - e essa
 * ordem continua valendo entre os anuncios de um mesmo grupo.
 *
 * A implementacao NAO e sort com comparador: a garantia explicita de
 * 'estavel' aqui e o que o teste vai travar. Duas-passadas, sem mutar
 * a lista de entrada.
 */
export const ordenarComDestaquePrimeiro = <T extends SinaisDeDestaque>(
  lista: readonly T[]
): T[] => {
  const destaques: T[] = [];
  const comuns: T[] = [];

  for (const item of lista) {
    if (ehDestaque(item)) destaques.push(item);
    else comuns.push(item);
  }

  return [...destaques, ...comuns];
};
