import React, { useState } from 'react';
import {
  MapPin, Heart, MessageSquare, Crown, ShieldCheck, Video, Link2
} from 'lucide-react';
import { ListingItem } from '../types';
import { CardImageWithFallback } from './CardImageWithFallback';
import { BuyerMachineSearchIcon } from './BuyerMachineSearchIcon';
import { precoDoCard } from '../services/filtrosBusca';
import { ehDestaque, TEXTO_DESTAQUE } from '../services/destaqueAnuncio';
import {
  rotuloDeExpiracao,
  FOTOS_PLAN_GRATIS,
  DIAS_PLAN_GRATIS,
} from '../services/planoAnuncios';

interface AdCardProps {
  item: ListingItem;
  onClick: (item: ListingItem) => void;
  onConnectChat?: (item: ListingItem) => void;
  onQuickWhatsApp?: (item: ListingItem) => void;
  isVideoUnlocked?: boolean;
  onUnlockVideo?: (item: ListingItem) => void;
  onShareAntiBloqueio?: (item: ListingItem) => void;
  /**
   * O card sabe se este anuncio esta nos favoritos da TELA.
   *
   * Antes o coracao vivia so no estado local do card: ele marcava a
   * favoravel e se perdia no recarregamento. Agora a tela passa o
   * estado real e o comando de alternar. Sem o comando, o card
   * continua funcionando sozinho (estado local).
   */
  isFavorite?: boolean;
  onToggleFavorite?: (item: ListingItem) => void;
}

/**
 * AdCard — o card COMPACTO da grade da Home.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE MUDOU (Tarefa 1.4 — Home como marketplace)
 *
 * Antes este card era uma coluna vertical de altura variavel, com
 * foto 4:3, player de video, faixa do plano gratis, barra do
 * "VENDENDO EM", ficha tecnica e botao de rodape. Na tela, isso
 * ocupava a altura inteira do celular - e o feed mostrava UM card por
 * vez, estilo perfil de rede social.
 *
 * Agora o card e um card de VITRINE:
 *   - foto com ALTURA FIXA (150px), sempre igual;
 *   - texto embaixo: TITULO, PRECO, LOCALIZACAO;
 *   - botao de contato compacto;
 *   - selo DESTAQUE (dourado) quando o anuncio tem a flag.
 *
 * ─────────────────────────────────────────────────────────────────────
 * O QUE NAO FOI PERDIDO NO ENXUGAMENTO
 *
 * O botao de VIDEO (R$ 19,90) e o de LINK (anti-bloqueio) continuam
 * aqui, so que pequenos: sao a monetizacao do produto, e o modal de
 * detalhe NAO os tem (ele recebe o onUnlockVideo e nunca o usa).
 * Perder o botao do card seria perder a receita.
 *
 * Regra de ouro do card: o WhatsApp coletado NUNCA aparece no card
 * publico.
 */
export const AdCard: React.FC<AdCardProps> = ({
  item,
  onClick,
  onConnectChat,
  isVideoUnlocked = false,
  onUnlockVideo,
  onShareAntiBloqueio,
  isFavorite,
  onToggleFavorite,
}) => {
  const [favoritoLocal, setFavoritoLocal] = useState(false);

  const ehFavorito = onToggleFavorite ? !!isFavorite : favoritoLocal;

  const alternarFavorito = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(item);
    } else {
      setFavoritoLocal((v) => !v);
    }
  };

  const handleActionClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onConnectChat) {
      onConnectChat(item);
    } else {
      onClick(item);
    }
  };

  const local = (item.locationState ? ', ' + item.locationState : '');

  // =========================================================================
  // CARD "QUERO COMPRAR" (PROCURA) — versao compacta, para a aba Procuras
  // =========================================================================
  if (item.intent === 'buy') {
    return (
      <article
        onClick={() => onClick(item)}
        className="group relative flex flex-col h-full overflow-hidden rounded-2xl border border-slate-200 border-l-[5px] border-l-[#00A86B] bg-white shadow-xs transition-all duration-200 hover:shadow-xl hover:border-emerald-400 cursor-pointer"
      >
        <div className="relative h-[150px] w-full shrink-0 overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50/60 to-slate-100 flex items-center justify-center border-b border-emerald-100/70">
          <div className="absolute inset-0 opacity-30 bg-[radial-gradient(#00A86B_1px,transparent_1px)] [background-size:16px_16px]" />

          <div className="relative z-10 py-2 transform group-hover:scale-105 transition-transform duration-300">
            <BuyerMachineSearchIcon category={item.category} />
          </div>

          <div className="absolute top-2 left-2 z-20">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-xs bg-[#00A86B] text-white">
              COMPRO
            </span>
          </div>

          <button
            type="button"
            onClick={alternarFavorito}
            className="absolute top-2 right-2 z-20 w-7 h-7 rounded-full bg-white/90 backdrop-blur-md hover:bg-white flex items-center justify-center transition-all shadow-xs active:scale-90"
            title="Salvar nos favoritos"
            aria-label="Salvar nos favoritos"
          >
            <Heart
              className={`w-3.5 h-3.5 transition-colors ${
                ehFavorito ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
              }`}
            />
          </button>
        </div>

        <div className="flex flex-col gap-1 p-2.5 sm:p-3 flex-1">
          <h3 className="text-xs sm:text-sm font-black text-slate-900 leading-snug line-clamp-2 group-hover:text-[#00A86B] transition-colors">
            {item.title}
          </h3>

          <div className="flex items-baseline justify-between gap-1.5">
            <span className="text-sm sm:text-base font-black text-[#00A86B] font-mono tabular-nums tracking-tight truncate">
              {precoDoCard(item.price, { sufixo: 'Até R$ ' })}
            </span>
            {item.yearMin && item.yearMax && (
              <span className="text-[9px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded font-mono shrink-0">
                {item.yearMin}–{item.yearMax}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-slate-500">
            <MapPin className="w-3 h-3 shrink-0 text-[#00A86B]" />
            <span className="truncate">
              {item.locationCity}
              {local}
            </span>
          </div>
        </div>

        <div className="px-2.5 sm:px-3 pb-2.5 sm:pb-3">
          <button
            type="button"
            onClick={handleActionClick}
            className="w-full py-2 px-2 rounded-lg bg-[#00A86B] hover:bg-emerald-600 active:scale-[0.98] text-white text-[11px] sm:text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Conectar no Chat</span>
          </button>
        </div>
      </article>
    );
  }

  // =========================================================================
  // CARD "A VENDA" — o card da grade da Home
  // =========================================================================
  const realProductImage = item.images && item.images.length > 0
    ? item.images[0]
    : undefined;

  const ehVerificado = item.badge === 'verified' || (item.tier ?? '').startsWith('dealer');

  // O anuncio tem video (verificado ou nao)? A regra e a mesma de
  // antes: quando tem video, o card NAO mostra a faixa do plano
  // gratis - quem tem video nao esta no plano sem video.
  const temVideo = !!(item.videoUrl || item.id === 'sell-1' || isVideoUnlocked);

  return (
    <article
      onClick={() => onClick(item)}
      className="group relative flex flex-col h-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all duration-200 hover:shadow-xl hover:border-orange-400 cursor-pointer"
    >
      {/* FOTO — ALTURA FIXA. E sempre igual, em qualquer anuncio. */}
      <div className="relative h-[150px] w-full shrink-0 overflow-hidden bg-slate-100">
        <CardImageWithFallback
          src={realProductImage}
          alt={item.title}
          category={item.category}
          aspectRatioClass="h-full"
          width={480}
          imageClassName="group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/25 pointer-events-none" />

        {/* SELOS: VENDO + DESTAQUE + VERIFICADO */}
        <div className="absolute top-2 left-2 z-20 flex items-center gap-1 flex-wrap max-w-[80%]">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-xs bg-[#FF6B00] text-white">
            VENDO
          </span>

          {ehDestaque(item) && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-xs bg-amber-400 text-amber-950 border border-amber-300 flex items-center gap-1">
              <Crown className="w-2.5 h-2.5 fill-amber-950 text-amber-950" />
              <span>
                {TEXTO_DESTAQUE}
              </span>
            </span>
          )}

          {ehVerificado && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase shadow-xs bg-blue-600 text-white flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              <span>VERIFICADO</span>
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={alternarFavorito}
          className="absolute top-2 right-2 z-20 w-7 h-7 rounded-full bg-white/90 backdrop-blur-md hover:bg-white flex items-center justify-center transition-all shadow-xs active:scale-90"
          title="Salvar nos favoritos"
          aria-label="Salvar nos favoritos"
        >
          <Heart
            className={`w-3.5 h-3.5 transition-colors ${
              ehFavorito ? 'fill-rose-500 text-rose-500' : 'text-slate-700'
            }`}
          />
        </button>

        {/* O ANO fica sobre a foto; a LOCALIZACAO fica no texto, logo abaixo. */}
        {item.year && (
          <span className="absolute bottom-2 left-2 z-20 bg-slate-900/75 backdrop-blur-xs px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold text-white">
            Ano {item.year}
          </span>
        )}

        {/* O VIDEO (R$ 19,90) — o modal de detalhe nao tem esta porta. */}
        {temVideo && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUnlockVideo?.(item);
            }}
            title={isVideoUnlocked ? 'Ver o video verificado' : 'Adicionar Video Verificado (R$ 19,90)'}
            aria-label={isVideoUnlocked ? 'Ver o video verificado' : 'Adicionar Video Verificado (R$ 19,90)'}
            className="absolute bottom-2 right-2 z-20 w-7 h-7 rounded-full bg-slate-900/80 backdrop-blur-xs border border-amber-400/60 flex items-center justify-center text-amber-300 hover:bg-[#FF6B00] hover:text-white transition-colors active:scale-90"
          >
            <Video className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* TEXTO: TITULO, PRECO, LOCALIZACAO */}
      <div className="flex flex-col gap-1 p-2.5 sm:p-3 flex-1">
        <h3 className="text-xs sm:text-sm font-black text-slate-900 leading-snug line-clamp-2 group-hover:text-[#FF6B00] transition-colors">
          {item.title}
        </h3>

        <div className="flex items-baseline justify-between gap-1.5">
          <span className="text-sm sm:text-base font-black text-slate-900 font-mono tabular-nums tracking-tight truncate">
            {precoDoCard(item.price, { sufixo: 'R$ ' })}
          </span>
          {item.priceNegotiable && (
            <span className="text-[9px] font-bold text-orange-800 bg-orange-100 px-1.5 py-0.5 rounded border border-orange-200 shrink-0">
              Negocia
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-slate-500">
          <MapPin className="w-3 h-3 shrink-0 text-[#FF6B00]" />
          <span className="truncate">
            {item.locationCity}
            {local}
          </span>
        </div>

        {/* A META DO ANUNCIO: o plano e a validade.
            O numero vem da CONSTANTE e a data vem do que o banco
            gravou (created_at) - nunca de uma data escrita a mao. */}
        <div className="flex flex-col gap-0.5">
          {!temVideo && (
            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-black uppercase self-start">
              Plano Grátis ({DIAS_PLAN_GRATIS} Dias)
            </span>
          )}

          <span className="text-[9px] font-mono text-slate-500 truncate">
            {rotuloDeExpiracao({
              criadoEm: item.createdAt,
              expiracao: item.expiresAt,
            })}
          </span>

          {!temVideo && (
            <span className="text-[9px] text-slate-500 leading-tight">
              Até {FOTOS_PLAN_GRATIS} fotos leves · Sem vídeo verificado ativo.
            </span>
          )}
        </div>
      </div>

      {/* ACAO COMPACTA */}
      <div className="px-2.5 sm:px-3 pb-2.5 sm:pb-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={handleActionClick}
          className="flex-1 min-w-0 py-2 px-2 rounded-lg bg-slate-900 hover:bg-[#FF6B00] active:scale-[0.98] text-white text-[11px] sm:text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5 text-orange-300 shrink-0" />
          <span className="truncate">Falar com Vendedor</span>
        </button>

        {onShareAntiBloqueio && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShareAntiBloqueio(item);
            }}
            title="Mandar link da maquina com 4 fotos e video (Anti-Bloqueio)"
            aria-label="Mandar link da maquina com 4 fotos e video (Anti-Bloqueio)"
            className="w-9 h-9 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 transition-all cursor-pointer flex items-center justify-center shrink-0 active:scale-95"
          >
            <Link2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </article>
  );
};
