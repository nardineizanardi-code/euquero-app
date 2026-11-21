/**
 * AS REGRAS DO PLANO DO ANÚNCIO — FOTOS, VALIDADE E COMPARTILHAMENTO.
 *
 * ─────────────────────────────────────────────────────────────────────
 * POR QUE ESTE ARQUIVO EXISTE
 *
 * Duas coisas apareceram na tela do vendedor:
 *
 *  1. O aviso falava um número de fotos e a validação falava outro.
 *     Quem escrevia cada um lembrava de um número diferente — e a
 *     tela acabava contradizendo o que o código fazia.
 *
 *  2. A data de expiração era uma CONSTANTE escrita à mão
 *     ("26/10/2026"). Passou do dia em que alguém digitou aquilo, e o
 *     anúncio passou a anunciar uma expiração no passado.
 *
 * A REGRA
 *
 * O número de fotos e a data de validade saem daqui. O texto da tela
 * e a validação do código leem o MESMO lugar. Assim eles não podem
 * discordar: se o plano mudar, muda nos dois.
 *
 * ─────────────────────────────────────────────────────────────────────
 * A VALIDADE VEM DE DÁ ONDE?
 *
 * A COLUNA QUE EXISTE no banco é `listings.created_at`. NÃO existe
 * coluna de expiração — `listings` não tem `expires_at`, e a tabela
 * `public_listings` também não.
 *
 * Então a validade do plano grátis é:
 *
 *     created_at (persistido) + 30 dias
 *
 * Derivar de `created_at` — e não de "hoje" — é o que faz a data
 * parar de andar. Se a expiração fosse calculada a partir da hora
 * que a tela é aberta, o prazo de 30 dias recomeçaria a cada
 * recarga: o anúncio nunca venceria.
 *
 * Quando o anúncio não tem data de criação confiável, a tela diz
 * "Validade desconhecida" — que é a verdade. Inventar "expira em 30
 * dias" a partir de hoje seria inventar um prazo que ninguém assinou.
 *
 * ─────────────────────────────────────────────────────────────────────
 * POR QUE UMA FUNÇÃO PURA
 *
 * Porque a data de expiração é uma regra, e regra se testa sem DOM:
 * o teste diz "em 19/11/2026, o anúncio expira em 19/12/2026" sem
 * precisar de navegador.
 */

/* ═══════════════════════════════════════════════════════════════════
   FOTOS
   ═══════════════════════════════════════════════════════════════════ */

/** Quantas fotos o plano grátis permite. */
export const FOTOS_PLAN_GRATIS = 4;

/** Quantas fotos o plano verificado permite. */
export const FOTOS_PLAN_VERIFICADO = 12;

/** Os planos que o formulário de vendedor oferece. */
export type PlanoDeAnuncio = 'gratis' | 'verificado';

/**
 * O limite de fotos do plano.
 *
 * É daqui que sai o número que a TELA mostra e o número que o CÓDIGO
 * valida. Um só lugar, uma verdade só.
 */
export const limiteDeFotos = (plano: PlanoDeAnuncio | string): number =>
  plano === 'verificado' ? FOTOS_PLAN_VERIFICADO : FOTOS_PLAN_GRATIS;

/* ═══════════════════════════════════════════════════════════════════
   VALIDADE
   ═══════════════════════════════════════════════════════════════════ */

/** Quantos dias o plano grátis dura. */
export const DIAS_PLAN_GRATIS = 30;

/**
 * O que a tela mostra quando não há como saber a validade.
 *
 * Preferimos isso a "Expira em 30 dias": um prazo inventado na hora
 * da leitura é um prazo que anda sozinho.
 */
export const TEXTO_VALIDADE_DESCONHECIDA = 'Validade desconhecida';

/**
 * A data em que o anúncio expira, contada a partir de HOJE.
 *
 * Use para o texto do momento da publicação. Para o rótulo de um
 * anúncio que já existe, use `rotuloDeExpiracao` — ela é a que não
 * deixa a data andar.
 *
 * @param hoje o dia de hoje (o `new Date()` do navegador, por padrão)
 * @param dias quantos dias o plano dura
 */
export const dataDeExpiracao = (hoje?: Date, dias: number = DIAS_PLAN_GRATIS): Date => {
  const base = hoje ?? new Date();
  const expiracao = new Date(base.getTime());
  expiracao.setDate(expiracao.getDate() + dias);
  return expiracao;
};

/**
 * A data no formato do Brasil: DD/MM/AAAA.
 *
 * O fuso é o do navegador — a data que a pessoa vê é a data no calendário
 * dela, não no do servidor.
 */
export const formatarDataBr = (data: Date): string => {
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = data.getFullYear();
  return `${dia}/${mes}/${ano}`;
};

/** A data de expiração já no formato do Brasil. */
export const dataDeExpiracaoBr = (hoje?: Date, dias: number = DIAS_PLAN_GRATIS): string =>
  formatarDataBr(dataDeExpiracao(hoje, dias));

/**
 * O texto do aviso de validade.
 *
 * "Expira em 30 dias - 19/12/2026" — com a data REAL, calculada agora.
 */
export const textoDeExpiracao = (hoje?: Date, dias: number = DIAS_PLAN_GRATIS): string =>
  `Expira em ${dias} dias - ${dataDeExpiracaoBr(hoje, dias)}`;

/**
 * Lê uma data no formato DD/MM/AAAA.
 *
 * @returns o `Date`, ou `null` se o texto não for uma data válida.
 */
export const lerDataBr = (texto: string | null | undefined): Date | null => {
  const limpo = (texto ?? '').trim();
  const partes = limpo.split('/');
  if (partes.length !== 3) return null;
  const [dia, mes, ano] = partes.map((p) => Number(p));
  if (![dia, mes, ano].every((n) => Number.isInteger(n))) return null;
  if (ano < 1000 || mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  const data = new Date(ano, mes - 1, dia);
  // Confere se o dia não "estourou" (31/02 viraria 03/03).
  if (data.getDate() !== dia || data.getMonth() !== mes - 1) return null;
  return data;
};

/**
 * A data de criação do anúncio, quando ela é confiável.
 *
 * Vem do BANCO: `listings.created_at` → `public_listings.created_at` →
 * `ListingItem.createdAt` (o mapeamento está em `productService.ts`).
 *
 * Devolve `null` quando não dá para confiar:
 *
 *  - o campo veio vazio ou não veio;
 *  - o texto não é uma data;
 *  - a data é 1970 — que é o FALLBACK do mapeamento para quando
 *    `created_at` não existe no registro. Tratar isso como data real
 *    faria todo anúncio parecer vencido desde o dia zero.
 */
export const dataCriacaoConfiavel = (criadoEm?: string | null): Date | null => {
  const limpo = (criadoEm ?? '').trim();
  if (!limpo) return null;
  const data = new Date(limpo);
  if (Number.isNaN(data.getTime())) return null;
  if (data.getFullYear() <= 1970) return null;
  return data;
};

/**
 * A data de expiração de um anúncio, a partir da data de criação.
 *
 * É `created_at + 30 dias`. Se a data de criação não for confiável,
 * devolve `null` — e a quem chamou cabe dizer "validade
 * desconhecida", em vez de chutar uma data.
 */
export const expiracaoDoAnuncio = (
  criadoEm?: string | null,
  dias: number = DIAS_PLAN_GRATIS
): Date | null => {
  const criacao = dataCriacaoConfiavel(criadoEm);
  if (!criacao) return null;
  const expiracao = new Date(criacao.getTime());
  expiracao.setDate(expiracao.getDate() + dias);
  return expiracao;
};

/**
 * Lê uma data de expiração explícita.
 *
 * Aceita DD/MM/AAAA e ISO. A data zero (1970) não é uma expiração —
 * é a ausência dela.
 */
export const lerDataDeExpiracao = (texto?: string | null): Date | null => {
  const limpo = (texto ?? '').trim();
  if (!limpo) return null;
  const br = lerDataBr(limpo);
  if (br) return br;
  const iso = new Date(limpo);
  if (Number.isNaN(iso.getTime())) return null;
  if (iso.getFullYear() <= 1970) return null;
  return iso;
};

/** Quantos dias de calendário existem entre duas datas. */
const diasEntre = (de: Date, ate: Date): number => {
  const inicioDoDia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((inicioDoDia(ate) - inicioDoDia(de)) / 86400000);
};

/**
 * O rótulo de validade de um anúncio que já existe.
 *
 * A ORDEM DE PRIORIDADE:
 *
 *  1. `criadoEm` — a data de criação PERSISTIDA no banco. A validade
 *     é `criadoEm + 30 dias`. Esta data não muda quando a página é
 *     recarregada — é o que impede o prazo de recomeçar.
 *  2. `expiracao` — uma data explícita, quando alguém tem uma data
 *     de expiração na mão e não há data de criação.
 *  3. Nada confiável → "Validade desconhecida". Nunca "30 dias a
 *     partir de hoje".
 *
 * E um anúncio que JÁ passou da data não pode dizer "expira em 30
 * dias". Ele diz que EXPIROU.
 */
export const rotuloDeExpiracao = (opcoes: {
  /** Data de expiração explícita (DD/MM/AAAA ou ISO). */
  expiracao?: string | null;
  /** `created_at` do anúncio, como veio do banco. */
  criadoEm?: string | null;
  /** O dia de hoje. */
  hoje?: Date;
  /** Quantos dias o plano dura. */
  dias?: number;
} = {}): string => {
  const base = opcoes.hoje ?? new Date();
  const dias = opcoes.dias ?? DIAS_PLAN_GRATIS;

  const data =
    expiracaoDoAnuncio(opcoes.criadoEm, dias) ??
    lerDataDeExpiracao(opcoes.expiracao);

  if (!data) return TEXTO_VALIDADE_DESCONHECIDA;

  const diasRestantes = diasEntre(base, data);
  if (diasRestantes <= 0) {
    return `Expirou em ${formatarDataBr(data)}`;
  }
  return `Expira em ${diasRestantes} dias - ${formatarDataBr(data)}`;
};

/* ═══════════════════════════════════════════════════════════════════
   COMPARTILHAMENTO
   ═══════════════════════════════════════════════════════════════════ */

/**
 * A mensagem que o vendedor manda para o comprador.
 *
 * O número de fotos é o REAL do anúncio — não o limite do plano. Um
 * anúncio com 3 fotos não pode prometer 4. Quando o número não é
 * conhecido, cai no limite do plano grátis (que é o que a tela
 * mostrava antes).
 */
export const mensagemDeCompartilhamento = (opcoes: {
  /** O nome da máquina, como o vendedor escreveu. */
  maquina: string;
  /** Quantas fotos o anúncio tem de verdade. */
  fotos?: number | null;
  /** O link do anúncio. */
  url: string;
  /** O nome do vendedor. */
  vendedor?: string | null;
  /** "Cidade/UF", se o vendedor quiser mostrar onde está. */
  vendendoEm?: string | null;
}): string => {
  const fotos = opcoes.fotos;
  const quantidade =
    typeof fotos === 'number' && Number.isFinite(fotos) && fotos > 0
      ? Math.floor(fotos)
      : FOTOS_PLAN_GRATIS;

  const fotosTexto = quantidade === 1 ? '1 foto' : `${quantidade} fotos`;
  const partes = [
    `Veja minha ${opcoes.maquina} com ${fotosTexto} e vídeo no EuQuero: ${opcoes.url}`,
  ];
  if (opcoes.vendendoEm) partes.push(`VENDENDO EM: ${opcoes.vendendoEm}`);
  if (opcoes.vendedor) partes.push(opcoes.vendedor);
  return partes.join(' - ');
};
