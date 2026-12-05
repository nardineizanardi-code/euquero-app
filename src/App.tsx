import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CategoryCarousel } from './components/CategoryCarousel';
import { AdCard } from './components/AdCard';
import { ItemDetailModal } from './components/ItemDetailModal';
import { WizardModal } from './components/WizardModal';
import { PushNotificationBanner, PushAlert } from './components/PushNotificationBanner';
import { NotificationDrawer } from './components/NotificationDrawer';
import { NegotiationChatModal } from './components/NegotiationChatModal';
import { ConversationsView } from './components/ConversationsView';
import { MensagensRecebidas } from './components/MensagensRecebidas';
import { Footer } from './components/Footer';
import { PretendentesTinderPanel, PretendenteLead } from './components/PretendentesTinderPanel';
import { VideoUnlockModal } from './components/VideoUnlockModal';
import { AntiBloqueioWhatsAppModal } from './components/AntiBloqueioWhatsAppModal';
import { MeusAnunciosView } from './components/MeusAnunciosView';
import { EditListingView } from './components/EditListingView';
import { ActiveBuyersStats, calculateTotalShownBuyers } from './components/ActiveBuyersBanner';
import { 
  FeedAdMobBanner, 
  FixedFooterAdMob, 
  AdMobAdminBadge, 
  AdMobMetricsModal, 
  checkIsUserAdFree, 
  registerAdMobClick 
} from './components/GoogleAdMobBanner';
import { generateDisplayProductLink } from './utils/productLinks';
import { sanitizePublicProduct } from './services/productService';
import { TelaAuth } from './components/TelaAuth';
import { TelaRedefinirSenha } from './components/TelaRedefinirSenha';
import { lerSessaoAtual, aoMudarSessao, sair as sairSessao, type Sessao } from './services/sessao';
import {
  decidirRota,
  ehRotaDeRedefinicao,
  destinoDoLogin as urlDeBloqueio,
  destinoAposEntrar,
  podeRenderizar as podeVerViewPrivada,
  aoPedirNavegar,
  resolverPendente,
  aplicarGuarda,
  rotaDaIntencao,
  buscaDaIntencao,
  destinoDaIntencao,
  type IntencaoNavegar,
} from './services/rotas';
import { updateProductMetaTags } from './utils/openGraphMeta';
import { getPrimaryProductImage } from './utils/productImages';
import {
  useAnunciosBackend,
  juntarAnuncios,
} from './services/useAnunciosBackend';
import {
  Flame, ChevronDown, ChevronUp, Sparkles, MessageSquare,
  Heart, ArrowRight, Eye, RefreshCw, Layers, SearchX, X,
  AlertCircle, MapPin
} from 'lucide-react';

import { ListingItem, MatchResult, ChatMessage, IntentType } from './types';
import { INITIAL_LISTINGS, INITIAL_CHATS } from './data/initialData';
import { CATEGORIES, CATEGORY_CHIPS, isItemInCategory } from './data/categories';
import { findMatches } from './utils/matchingEngine';
import { termoCasaNoAnuncio } from './services/fichaBusca';
import {
  anunciosDoTermo,
  decidirEscopoRegional,
  avisoDoEscopo,
  ordenarPorProximidade,
  passaNoEscopoRegional,
  anunciosDaVitrine,
  resolverUfDoComprador,
  resolverCidadeDoComprador,
  estaAtivo,
  type EscopoRegional,
} from './services/buscaConversacional';
import {
  prepararBusca,
  aplicarFiltrosNaTela,
  precoDoCard,
  calcularAfrouxamento,
  aplicarFiltro,
  dicaDoEmptyState,
  TEXTO_SEM_RESULTADO,
  // TASK 2: a contagem dos resultados é uma função do serviço, para
  // que a busca COM e SEM sessão deem o mesmo número.
  contarResultadosDaBusca,
  type FiltrosAplicados,
} from './services/filtrosBusca';
import {
  pendenciaDeChat,
  pendenciaDeWhatsApp,
  retomarPendenciaDeContato,
  urlDoWhatsApp,
  type PendenciaDeContato,
  anuncioDoPedidoDoComprador,
} from './services/pendenciaContato';
import {
  estadoDaVitrineVazia,
  limparCacheAntigoDaVitrine,
  TEXTO_NENHUM_ANUNCIO,
  TEXTO_ERRO_AO_CARREGAR,
  TEXTO_ERRO_AO_CARREGAR_DETALHE,
} from './services/estadoDaVitrine';
import {
  avisoRegionalMostra,
  tituloDoAvisoRegional,
  detalheDoAvisoRegional,
  rotuloDoBotaoRegional,
  termoDoBotaoRegional,
} from './services/avisoRegional';
import {
  demandaDoAviso,
  buscaJaRegistrada,
} from './services/aviseMe';

// Base de pretendentes qualificados por categoria (Estilo Tinder / App de Encontro)
const ALL_PRETENDENTES_DATA: PretendenteLead[] = [
  // Linha Amarela (4 pretendentes)
  {
    id: 'lead-la-1',
    buyerCity: 'Campinas',
    buyerState: 'SP',
    buyerBudget: 500000,
    compatibilityScore: 95,
    urgency: 'imediata',
    desiredSubtype: 'Quer CAT 320D (Escavadeira)',
    realBuyerName: 'Eng. Rodrigo Silva',
    realBuyerPhone: '(19) 99844-3210',
    isUnlocked: false,
    videoRecordedDate: '26/09/2026',
    isVideoVerified: true,
    isExampleVideo: false
  },
  {
    id: 'lead-la-2',
    buyerCity: 'Belo Horizonte',
    buyerState: 'MG',
    buyerBudget: 390000,
    compatibilityScore: 88,
    urgency: 'imediata',
    desiredSubtype: 'Quer Retro JCB 3CX',
    realBuyerName: 'Carlos Mendes',
    realBuyerPhone: '(31) 98765-3319',
    isUnlocked: false,
    videoRecordedDate: '25/09/2026',
    isVideoVerified: true,
    isExampleVideo: false
  },
  {
    id: 'lead-la-3',
    buyerCity: 'Ribeirão Preto',
    buyerState: 'SP',
    buyerBudget: 500000,
    compatibilityScore: 93,
    urgency: '30_dias',
    desiredSubtype: 'Pá Carregadeira 2.0m³',
    realBuyerName: 'Gustavo Paiva',
    realBuyerPhone: '(16) 99188-3400',
    isUnlocked: false,
    videoRecordedDate: '27/09/2026',
    isVideoVerified: true,
    isExampleVideo: false
  },
  {
    id: 'lead-la-4',
    buyerCity: 'Sorocaba',
    buyerState: 'SP',
    buyerBudget: 620000,
    compatibilityScore: 91,
    urgency: 'imediata',
    desiredSubtype: 'Trator de Esteira D6N',
    realBuyerName: 'Marcos Silveira',
    realBuyerPhone: '(15) 99788-1020',
    isUnlocked: false,
    videoRecordedDate: '24/09/2026',
    isVideoVerified: false,
    isExampleVideo: true // Exemplo detectado para demonstrar o bloqueio e pedido de regravação
  },
  // Agrícola (5 pretendentes)
  {
    id: 'lead-ag-1',
    buyerCity: 'Sorriso',
    buyerState: 'MT',
    buyerBudget: 480000,
    compatibilityScore: 97,
    urgency: 'imediata',
    desiredSubtype: 'Trator Agrícola John Deere 7200J',
    realBuyerName: 'Marcos Vinicius Prado',
    realBuyerPhone: '(66) 98455-9011',
    isUnlocked: false
  },
  {
    id: 'lead-ag-2',
    buyerCity: 'Rio Verde',
    buyerState: 'GO',
    buyerBudget: 1850000,
    compatibilityScore: 95,
    urgency: '30_dias',
    desiredSubtype: 'Colheitadeira de Grãos S680',
    realBuyerName: 'Renato Siqueira',
    realBuyerPhone: '(64) 99233-1100',
    isUnlocked: false
  },
  {
    id: 'lead-ag-3',
    buyerCity: 'Cascavel',
    buyerState: 'PR',
    buyerBudget: 900000,
    compatibilityScore: 94,
    urgency: 'imediata',
    desiredSubtype: 'Pulverizador Autopropelido 32m',
    realBuyerName: 'Rodrigo Zancanaro',
    realBuyerPhone: '(45) 99811-2099',
    isUnlocked: false
  },
  {
    id: 'lead-ag-4',
    buyerCity: 'Rondonópolis',
    buyerState: 'MT',
    buyerBudget: 510000,
    compatibilityScore: 92,
    urgency: '30_dias',
    desiredSubtype: 'Plantadeira 18 Linhas',
    realBuyerName: 'Luciana Fontes',
    realBuyerPhone: '(66) 99778-5522',
    isUnlocked: false
  },
  {
    id: 'lead-ag-5',
    buyerCity: 'Dourados',
    buyerState: 'MS',
    buyerBudget: 450000,
    compatibilityScore: 90,
    urgency: 'pesquisando',
    desiredSubtype: 'Grade Aradora Pesada',
    realBuyerName: 'Eduardo Gouveia',
    realBuyerPhone: '(67) 99650-1122',
    isUnlocked: false
  },
  // Caminhão (7 pretendentes)
  {
    id: 'lead-cam-1',
    buyerCity: 'Rondonópolis',
    buyerState: 'MT',
    buyerBudget: 680000,
    compatibilityScore: 99,
    urgency: 'imediata',
    desiredSubtype: 'Cavalo Mecânico Volvo FH 540 6x4',
    realBuyerName: 'Leandro Vasconcelos',
    realBuyerPhone: '(65) 99650-8822',
    isUnlocked: false
  },
  {
    id: 'lead-cam-2',
    buyerCity: 'Campinas',
    buyerState: 'SP',
    buyerBudget: 620000,
    compatibilityScore: 96,
    urgency: 'imediata',
    desiredSubtype: 'Cavalo Mecânico Scania R450 6x2',
    realBuyerName: 'Wagner Silvano',
    realBuyerPhone: '(19) 98450-3321',
    isUnlocked: false
  },
  {
    id: 'lead-cam-3',
    buyerCity: 'Curitiba',
    buyerState: 'PR',
    buyerBudget: 420000,
    compatibilityScore: 95,
    urgency: 'imediata',
    desiredSubtype: 'Caminhão Truck 6x2 Caçamba',
    realBuyerName: 'Eduardo Gouveia',
    realBuyerPhone: '(41) 98845-6677',
    isUnlocked: false
  },
  {
    id: 'lead-cam-4',
    buyerCity: 'Belo Horizonte',
    buyerState: 'MG',
    buyerBudget: 710000,
    compatibilityScore: 94,
    urgency: '30_dias',
    desiredSubtype: 'Cavalo Mecânico 6x4 Traçado',
    realBuyerName: 'Carlos Rezende',
    realBuyerPhone: '(31) 99344-1234',
    isUnlocked: false
  },
  {
    id: 'lead-cam-5',
    buyerCity: 'São Paulo',
    buyerState: 'SP',
    buyerBudget: 450000,
    compatibilityScore: 93,
    urgency: 'imediata',
    desiredSubtype: 'Truck 8x2 Caçamba ou Baú',
    realBuyerName: 'Antônio Ferreira',
    realBuyerPhone: '(11) 99120-7788',
    isUnlocked: false
  },
  {
    id: 'lead-cam-6',
    buyerCity: 'Maringá',
    buyerState: 'PR',
    buyerBudget: 590000,
    compatibilityScore: 92,
    urgency: '30_dias',
    desiredSubtype: 'Cavalo Scania Highline 6x2',
    realBuyerName: 'Roberto Albuquerque',
    realBuyerPhone: '(44) 99821-4402',
    isUnlocked: false
  },
  {
    id: 'lead-cam-7',
    buyerCity: 'Goiânia',
    buyerState: 'GO',
    buyerBudget: 650000,
    compatibilityScore: 91,
    urgency: 'imediata',
    desiredSubtype: 'Volvo FH 460 / 540',
    realBuyerName: 'Renato Siqueira',
    realBuyerPhone: '(62) 99233-1100',
    isUnlocked: false
  },
  // Implementos Rodoviários (4 pretendentes)
  {
    id: 'lead-imp-1',
    buyerCity: 'Cascavel',
    buyerState: 'PR',
    buyerBudget: 240000,
    compatibilityScore: 97,
    urgency: 'imediata',
    desiredSubtype: 'Carreta Graneleiro 3 Eixos',
    realBuyerName: 'Dra. Vanessa Silveira',
    realBuyerPhone: '(41) 99112-8877',
    isUnlocked: false
  },
  {
    id: 'lead-imp-2',
    buyerCity: 'Sorocaba',
    buyerState: 'SP',
    buyerBudget: 220000,
    compatibilityScore: 96,
    urgency: 'imediata',
    desiredSubtype: 'Carreta Basculante 40m³ Pastre',
    realBuyerName: 'Marcos Silveira',
    realBuyerPhone: '(15) 99788-1020',
    isUnlocked: false
  },
  {
    id: 'lead-imp-3',
    buyerCity: 'Rondonópolis',
    buyerState: 'MT',
    buyerBudget: 280000,
    compatibilityScore: 94,
    urgency: '30_dias',
    desiredSubtype: 'Bitrem Graneleiro 9 Eixos',
    realBuyerName: 'Leandro Vasconcelos',
    realBuyerPhone: '(65) 99650-8822',
    isUnlocked: false
  },
  {
    id: 'lead-imp-4',
    buyerCity: 'Paulínia',
    buyerState: 'SP',
    buyerBudget: 260000,
    compatibilityScore: 92,
    urgency: 'pesquisando',
    desiredSubtype: 'Carreta Prancha 3 Eixos Rebaixada',
    realBuyerName: 'Wagner Silvano',
    realBuyerPhone: '(19) 98450-3321',
    isUnlocked: false
  }
];

/**
 * `/redefinir-senha` é uma página inteira, não um modal.
 *
 * O motivo é prático: quem clica no link de redefinição chega num
 * carregamento novo do navegador, sem o app já montado e sem sessão. Se
 * essa tela fosse um modal dentro do App, ela dependeria de todo o
 * restante da interface estar pronto para aparecer — e o caminho mais
 * importante da recuperação de senha ficaria refém do feed, do header e
 * da vitrine. Separada, ela carrega sozinha.
 */
const EhPaginaDeRedefinicao = (): boolean => {
  if (typeof window === 'undefined' || !window.location) return false;
  return ehRotaDeRedefinicao(window.location.pathname);
};

export default function App() {
  // Navigation: 'home' (Feed principal), 'chat' (Negociações diretas), 'meus_anuncios' (/meus-anuncios ou /painel-vendedor) ou 'editar_anuncio' (/editar-anuncio)
  const [currentView, setCurrentView] = useState<'home' | 'chat' | 'meus_anuncios' | 'editar_anuncio'>(() => {
    if (typeof window !== 'undefined' && window.location) {
      const path = window.location.pathname;
      const search = window.location.search;
      if (
        path === '/meus-anuncios' || 
        path === '/painel-vendedor' || 
        search.includes('meus-anuncios') || 
        search.includes('painel-vendedor')
      ) {
        return 'meus_anuncios';
      }
      if (path === '/editar-anuncio' || search.includes('editar-anuncio')) {
        return 'editar_anuncio';
      }
    }
    return 'home';
  });

  const [editingListingId, setEditingListingId] = useState<string>(() => {
    if (typeof window !== 'undefined' && window.location) {
      const params = new URLSearchParams(window.location.search);
      return params.get('id') || '';
    }
    return '';
  });

  // Search & Category Filters - Default para 'linha_amarela' conforme especificação
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('linha_amarela');
  const [intentFilter, setIntentFilter] = useState<'all' | 'buy' | 'sell'>('all');

  // O ALCANCE REGIONAL DA BUSCA (regra de negócio da Tarefa 1.3)
  //
  // A busca da Home começa na região da pessoa. Se a região não tem
  // anúncio suficiente, ela sobe para os estados vizinhos e, por
  // último, para o Brasil todo — sempre avisando. enquanto este valor
  // existe, ele manda na geografia da vitrine (o controle "Só SC" do
  // topo é do dono do app, não da pessoa que busca).
  const [escopoRegional, setEscopoRegional] = useState<EscopoRegional | null>(null);

  // Favorite items tracking
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  // Listings state with LocalStorage e versionamento limpo
  const [listings, setListings] = useState<ListingItem[]>(() => {
    // ⚠ CORREÇÃO DO ZAPIA — O CACHE ANTIGO SAI FORA
    //
    // Tirar a injeção do `INITIAL_LISTINGS` não bastou: o
    // `localStorage` guardava a vitrine inteira, e as peças de
    // demonstração já estavam salvas ali dentro, com o "Carlos
    // Mendes" e companhia. Quem abria o app num navegador que já
    // tinha usado o app antes via um feed com anúncios que não
    // existiam no banco.
    //
    // A limpeza é FORÇADA: o cache é apagado aqui, no carregamento,
    // e a vitrine recomeça vazia — com o que o banco trouxer.
    limparCacheAntigoDaVitrine();

    // CHECKPOINT 2: a vitrine NÃO começa com os dados de demonstração.
    //
    // Antes, quando não havia nada no localStorage, o app mostrava o
    // `INITIAL_LISTINGS` — as peças de vitrine com o "Carlos
    // Mendes" e companhia. A pessoa via um feed com anúncios que não
    // existiam, e não tinha como saber que eram falsos.
    //
    // A vitrine começa VAZIA. O que ela mostra vem do banco
    // (`public_listings`), e o estado "vazio" é mostrado como "Nenhum
    // anúncio" — honesto.
    return [];
  });


  /**
   * DETALHE PÚBLICO POR ID — fecha o buraco do link direto.
   *
   * Sem este efeito, abrir `/produto/ID` de um anúncio que está no banco
   * mas não no localStorage caía direto em "produto não encontrado". A
   * vitrine é assíncrona e o deep link é síncrono: na hora em que a URL é
   * lida, a resposta do Supabase ainda não chegou.
   *
   * Aqui a espera vira estado, não erro:
   *   - carregando         → nada de "não encontrado" ainda
   *   - veio o anúncio     → abre o modal
   *   - veio null          → aí sim "não encontrado"
   *   - sem config no .env → também "não encontrado", porque sem
   *                           Supabase configurado o link por id
   *                           realmente não tem de onde resolver
   */

  // Chat Messages state
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('euquero_messages_v7');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_CHATS;
  });

  // Modals & Drawers
  /* ══════════════════════════════════════════════════════════════════
     SESSÃO REAL — entrega 1

     Substitui a identidade que vinha de `localStorage` por uma pergunta
     ao servidor. A diferença que importa: mexer no `localStorage` não
     muda mais quem a pessoa é, porque o id vem assinado do Supabase e o
     RLS decide o que ela vê.

     `ownerAuth.ts` segue existindo e intocado, ainda lendo o
     `localStorage`. Ele não é mais o que decide quem está logado — só
     o menu do vendedor ainda usa, e isso será corrigido na entrega em
     que os anúncios passarem a ser gravados.
     ══════════════════════════════════════════════════════════════════ */
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [sessaoCarregando, setSessaoCarregando] = useState(true);
  const [authAberto, setAuthAberto] = useState(false);
  // TASK 2 (FRICÇÃO ZERO): por que a tela de login apareceu. Vazio =
  // login pedido pelo cabeçalho (não é o contato).
  const [motivoDoAuth, setMotivoDoAuth] = useState<string | undefined>(undefined);
  /**
   * CHECKPOINT 1 — o que a pessoa pediu ANTES de entrar.
   *
   * Fica num ref, e não em estado: é uma anotação para a retomada,
   * não uma tela. Nada precisa ser renderizado por causa dela.
   */
  const pendenciaDeContatoRef = useRef<PendenciaDeContato | null>(null);
  /**
   * CHECKPOINT 4 — a gravação do "Avise-me" está no ar?
   *
   * Barra o segundo toque enquanto o primeiro está em curso. É a
   * primeira das duas camadas da proteção contra duplicata; a
   * segunda é a comparação com as demandas que já existem.
   */
  const avisoEmCursoRef = useRef(false);
  /**
   * CHECKPOINT 4 — o aviso do "Avise-me" para a pessoa.
   */
  const [avisoDoAviseMe, setAvisoDoAviseMe] = useState<string | null>(null);
  /**
   * CHECKPOINT 4 — a pessoa pediu o aviso ANTES de entrar?
   *
   * Sem sessão, o RLS não deixa gravar a demanda. Então o app pede o
   * login e retoma o aviso depois — em vez de fingir que salvou.
   */
  const pendenciaDeAvisoRef = useRef<boolean>(false);
  /**
   * CHECKPOINT 4 — o aviso está em curso? (para o botão)
   *
   * O ref acima é a TRAVA de verdade: um ref muda na hora, sem
   * esperar re-renderização, e por isso barra o segundo toque no
   * mesmo instante. O estado aqui é só para o botão mostrar
   * "Avissando…" — um ref, sozinho, não redesenha a tela.
   */
  const [avisoEmCurso, setAvisoEmCurso] = useState(false);

  /* ══════════════════════════════════════════════════════════════════
     ANÚNCIOS REAIS — o backend

     `listings` é a lista LOCAL (localStorage): ela não depende de
     rede, de configuração ou de login, e é o que sustenta o app
     quando o banco não está disponível.

     `backend.publicos` é o que o banco entregou: a vitrine pública
     (`public_listings`, sem sessão) e os anúncios do dono (sob RLS,
     com sessão). A tela usa a UNIÃO das duas — o banco manda no
     conflito de id, porque o id de verdade é o do banco.

     Nada aqui apaga a lista local por falha: se o banco não
     responder, o que já estava na tela continua na tela.
     ══════════════════════════════════════════════════════════════════ */
  const backend = useAnunciosBackend(sessao);

  /* ══════════════════════════════════════════════════════════════════
     MENSAGENS RECEBIDAS

     O painel do vendedor. A contagem no menu do perfil é o que dá o
     aviso de que alguém escreveu.

     A carga é feita quando o painel ABRE, e não o tempo todo: são uma
     consulta por abertura, e ninguem precisa de uma notificacao
     piscando. O que o Supabase nao entrega vira lista
     vazia — a tela diz "nenhuma mensagem", que e a verdade do que o
     banco respondeu.
     ══════════════════════════════════════════════════════════════════ */
  const [painelMensagensAberto, setPainelMensagensAberto] = useState(false);
  const [contadorMensagens, setContadorMensagens] = useState(0);

  const carregarMensagensRecebidas = useCallback(async () => {
    const lista = await backend.mensagensRecebidas();
    setContadorMensagens(lista.length);
    return lista;
  }, [backend]);

  // A contagem no menu do perfil é atualizada quando a sessão muda.
  useEffect(() => {
    if (!sessao) {
      setContadorMensagens(0);
      return;
    }
    let vivo = true;
    backend
      .mensagensRecebidas()
      .then((lista) => {
        if (vivo) setContadorMensagens(lista.length);
      })
      .catch(() => {
        if (vivo) setContadorMensagens(0);
      });
    return () => {
      vivo = false;
    };
  }, [sessao, backend]);

    /* ══════════════════════════════════════════════════════════════════
       GUARDA DE ROTAS

       `currentView` nasce do `pathname`. Sem esta guarda, digitar
       `/meus-anuncios` na barra de endereços abria o painel sem
       consultar a sessão — o login do menu protegia só um caminho.

       A guarda cobre os três jeitos de chegar numa rota: acesso direto,
       navegação por histórico (voltar/avançar) e logout. Nos três, a
       decisão é a mesma função, `decidirRota`.

       Ela NÃO é segurança. Esconde a tela; quem pede dados ao banco
       esbarra no RLS, e é lá que a proteção real está.
       ══════════════════════════════════════════════════════════════════ */
    const [caminhoAtual, setCaminhoAtual] = useState<string>(() =>
      typeof window !== 'undefined' && window.location ? window.location.pathname : '/'
    );

    useEffect(() => {
      const aoMudarRota = () => setCaminhoAtual(window.location.pathname);
      window.addEventListener('popstate', aoMudarRota);
      return () => window.removeEventListener('popstate', aoMudarRota);
    }, []);

    // Toda troca de `currentView` vem de um pushState; o caminho
    // precisa acompanhar, senão a guarda decide sobre a rota anterior.
    useEffect(() => {
      if (typeof window !== 'undefined' && window.location) {
        setCaminhoAtual(window.location.pathname);
      }
    }, [currentView]);

    const decisaoRota = decidirRota(caminhoAtual, sessaoCarregando, sessao !== null);

    // A tela privada é decidida pelo VISUALIZADO, não pela URL. A URL
    // pode ainda não ter acompanhado o `setCurrentView` — e decidir por
    // ela deixaria a tela privada renderizar sem sessão.
    const podeVerTelaPrivada = podeVerViewPrivada(
      currentView, sessaoCarregando, sessao !== null
    );

    useEffect(() => {
      // Rota privada sem sessão: o conteúdo privado não chega a
      // renderizar, a URL volta para a raiz guardando o destino, e o
      // login ABRE — para a pessoa entrar e voltar para onde foi.
      //
      // A ordem é URL → tela → login, e o destino vai na URL porque é
      // de lá que o `onEntrou` lê, quando o login fechar.
      aplicarGuarda(
        decisaoRota,
        typeof window !== 'undefined' ? window.location.pathname : '/',
        typeof window !== 'undefined' ? window.location.search : '',
        {
          trocarUrl: (destino) => {
            window.history.replaceState({}, '', destino);
          },
          voltarParaInicio: () => {
            setCurrentView('home');
            setCaminhoAtual('/');
          },
          abrirLogin: () => setAuthAberto(true),
        }
      );
    }, [decisaoRota]);

  useEffect(() => {
    let vivo = true;
    void (async () => {
      const atual = await lerSessaoAtual();
      if (!vivo) return;
      setSessao(atual);
      setSessaoCarregando(false);
    })();
    // A troca de conta (login em um navegador, outro em outro) chega
    // por aqui, sem recarregar a página.
    const parar = aoMudarSessao((s) => { if (vivo) setSessao(s); });
    return () => { vivo = false; parar(); };
  }, []);

  const handleSair = useCallback(async () => {
    await sairSessao();
    setSessao(null);
  }, []);

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardIntent, setWizardIntent] = useState<IntentType>('buy');
  const [selectedItemForDetail, setSelectedItemForDetail] = useState<ListingItem | null>(null);
  const [productNotFound, setProductNotFound] = useState<boolean>(false);

  /**
   * ID vindo da URL (`/produto/ID` ou `?produto=ID`), guardado separado do
   * modal.
   *
   * Ele precisa existir como estado porque a busca pública do detalhe é
   * ASSÍNCRONA, e o efeito de deep link roda uma vez só, no mount. Na
   * época em que ele roda, a vitrine do Supabase ainda não voltou — o
   * `listings` ainda é o do localStorage. Sem este estado, a única saída é
   * "não encontrado", e um link direto para um anúncio que existe no banco
   * mostrava erro para quem clicou num link válido.
   */

  const [buscaSemResultado, setBuscaSemResultado] = useState<boolean>(false);
  const [activeChatMatch, setActiveChatMatch] = useState<MatchResult | null>(null);
  const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
  const [isPretendentesOpen, setIsPretendentesOpen] = useState(false);

  /* ══════════════════════════════════════════════════════════════════
     DEEP LINK DE ANÚNCIO — `?produto=ID`

     O link que o vendedor compartilha pelo WhatsApp carrega o id do
     anúncio: `?produto=<id>`. Quando o anúncio é do BANCO, esse id
     não está no localStorage de quem recebeu o link — está no Supabase.

     A busca é ASSÍNCRONA e o efeito de deep link roda uma vez só, no
     mount. Se ele decidisse "não encontrado" ali, um link válido
     mostraria erro para quem acabou de clicar nele.

     Por isso o id fica guardado em estado, e a resolução acontece
     quando a lista chega:

       - o anúncio apareceu → abre o modal, e o id é consumido;
       - a lista chegou e o anúncio não está nela → "não encontrado";
       - ainda está carregando → não se decide nada.

     E o id é CONSUMIDO uma vez. Sem isso, qualquer re-render com o
     anúncio ainda na lista reabriria o modal — e um clique em "salvar"
     no editor reabriria a página do anúncio por baixo.
     ══════════════════════════════════════════════════════════════════ */
  const [idDoAnuncioNaUrl, setIdDoAnuncioNaUrl] = useState<string | null>(null);

  // Pretendentes Leads
  const [pretendentes, setPretendentes] = useState<PretendenteLead[]>(ALL_PRETENDENTES_DATA);

  const handleUnlockLead = (leadId: string) => {
    setPretendentes((prev) =>
      prev.map((lead) => (lead.id === leadId ? { ...lead, isUnlocked: true } : lead))
    );
  };

  // Estado de vídeos desbloqueados por R$ 19,90 (CAT 320D Paulínia etc)
  const [unlockedVideos, setUnlockedVideos] = useState<Record<string, boolean>>(() => {
    try {
      const isCatPaid = localStorage.getItem('video_pago_cat320d') === 'true';
      const saved = localStorage.getItem('euquero_unlocked_videos_v1');
      const initial = saved ? JSON.parse(saved) : {};
      if (isCatPaid) {
        initial['item-1'] = true;
      }
      return initial;
    } catch (e) {
      return {};
    }
  });
  const [videoToUnlockModal, setVideoToUnlockModal] = useState<ListingItem | null>(null);

  const handleUnlockVideo = (itemId: string) => {
    setUnlockedVideos((prev) => {
      const updated = { ...prev, [itemId]: true };
      try {
        localStorage.setItem('euquero_unlocked_videos_v1', JSON.stringify(updated));
        if (itemId === 'item-1') {
          localStorage.setItem('video_pago_cat320d', 'true');
        }
      } catch (e) {}
      return updated;
    });
  };

  // Filtro de Geografia do Topo (Ponto 5 do Prompt): [ 📍 Só SC | 🇧🇷 Brasil todo | 📍 Perto de mim ]
  const [geoScopeFilter, setGeoScopeFilter] = useState<'so_sc' | 'brasil_todo' | 'perto_de_mim'>('so_sc');
  // mini-1.2c: os filtros que a ficha de busca trouxe. É null quando a
  // pessoa não veio de uma ficha — aí a Home usa os filtros dela
  // (selectedCategory, geoScopeFilter, searchQuery) como sempre. Quando
  // a ficha preencheu, estes prevalencecem sobre os antigos.
  const [filtrosDaFicha, setFiltrosDaFicha] = useState<FiltrosAplicados | null>(null);

  // Comprador salvo para EloMatch direto (Carlos Mendes por padrão)
  const [compradorSalvo, setCompradorSalvo] = useState<{
    nome: string;
    whatsapp: string;
    cidade: string;
    maquina: string;
    valor: number | string;
    formaPagamento?: string;
  } | null>(() => {
    try {
      const data = localStorage.getItem('comprador_dados');
      if (data) return JSON.parse(data);
      return {
        nome: 'Carlos Mendes',
        whatsapp: '(47) 99620-5669',
        cidade: 'Joinville/SC',
        maquina: 'Escavadeira CAT 320D',
        valor: 520000,
        formaPagamento: 'À vista'
      };
    } catch (e) {
      return null;
    }
  });

  // =========================================================================
  // CONTADOR DE COMPRADORES ATIVOS - ESTRATÉGIA DAS CAIXAS 101-110:
  // - base = 500 (fixo, escondido)
  // - real = contar pedidos reais cadastrados no QUERO COMPRAR (Grátis) do EloMatch
  // - totalMostrado = base + real
  // Exemplo:
  //   real = 1 (você: Carlos Mendes) -> mostrar 501
  //   real = 2 -> mostrar 502
  //   real = 3 -> mostrar 503
  // - No código: let totalMostrado = 500 + pedidosReais.length
  // - Quando pedidosReais chegar em 500 (total 1000), remover base e mostrar só real: "HOJE: 500 COMPRADORES ATIVOS" reais.
  // =========================================================================
  const [pedidosReais, setPedidosReais] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('euquero_pedidos_reais_comprador');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {}
    return [];
  });

  // Banco Vendedores cadastrados via QUERO VENDER
  const [vendedoresCadastrados, setVendedoresCadastrados] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('euquero_banco_vendedores');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  });

  // Convidados que entraram via Link de Convite do Vendedor (viram compradores ativos)
  const [convidadosCadastrados, setConvidadosCadastrados] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('euquero_convidados_ativos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  });

  // Estado do Modal Anti-Bloqueio WhatsApp
  const [isAntiBloqueioOpen, setIsAntiBloqueioOpen] = useState<boolean>(false);
  const [antiBloqueioItem, setAntiBloqueioItem] = useState<ListingItem | null>(null);

  // Estado do Painel de Monetização AdMob e checagem de usuário sem anúncios (isAdFree)
  const [isAdMobMetricsOpen, setIsAdMobMetricsOpen] = useState<boolean>(false);
  const [isUserAdFreeState, setIsUserAdFreeState] = useState<boolean>(() => checkIsUserAdFree());

  // Atualiza status de anúncios se o usuário desbloquear vídeo ou assinar
  useEffect(() => {
    setIsUserAdFreeState(checkIsUserAdFree());
  }, [unlockedVideos]);

  // Salva pedidosReais no localStorage
  useEffect(() => {
    try {
      localStorage.setItem('euquero_pedidos_reais_comprador', JSON.stringify(pedidosReais));
    } catch (e) {}
  }, [pedidosReais]);

  useEffect(() => {
    try {
      localStorage.setItem('euquero_banco_vendedores', JSON.stringify(vendedoresCadastrados));
    } catch (e) {}
  }, [vendedoresCadastrados]);

  useEffect(() => {
    try {
      localStorage.setItem('euquero_convidados_ativos', JSON.stringify(convidadosCadastrados));
    } catch (e) {}
  }, [convidadosCadastrados]);

  // CÁLCULO INTELIGENTE - ESTRATÉGIA CAIXAS 101-110:
  // Base fixa escondida = 500
  // Real = número de cadastros em QUERO COMPRAR (Grátis) + QUERO VENDER + CONVITES
  // Total mostrado = 500 + real (quando real >= 500, remover base e mostrar só real)
  const totalCompradoresMostrado = useMemo(() => {
    const realTotal = pedidosReais.length + vendedoresCadastrados.length + convidadosCadastrados.length;
    return calculateTotalShownBuyers(realTotal);
  }, [pedidosReais.length, vendedoresCadastrados.length, convidadosCadastrados.length]);

  // Estado de banner de compradores ativos
  const activeBuyersStats: ActiveBuyersStats = useMemo(() => ({
    totalBuyers: totalCompradoresMostrado,
    linhaAmarela: 5,
    agricola: 4,
    youtubeVideos: 312,
  }), [totalCompradoresMostrado]);

  // Background Push Notifications State
  const [activePushAlert, setActivePushAlert] = useState<PushAlert | null>(null);
  const [alertsHistory, setAlertsHistory] = useState<PushAlert[]>([
    {
      id: 'alert-initial-1',
      title: 'Encontramos a Escavadeira que você procura!',
      body: 'Caterpillar 320D 2019 com 4.200h por R$ 510.000 em Paulínia/SP.',
      targetItem: INITIAL_LISTINGS[0],
      timestamp: 'Há 10 min'
    },
    {
      id: 'alert-initial-2',
      title: 'Comprador interessado no seu Caminhão!',
      body: 'Transportadora busca Volvo FH 540 com urgência. Ver proposta.',
      targetItem: INITIAL_LISTINGS[4],
      timestamp: 'Há 1 hora'
    }
  ]);

  // Persist to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('euquero_listings_v8', JSON.stringify(listings));
    } catch (e) {
      console.error(e);
    }
  }, [listings]);

  useEffect(() => {
    try {
      localStorage.setItem('euquero_messages_v7', JSON.stringify(messages));
    } catch (e) {
      console.error(e);
    }
  }, [messages]);

  // Deep linking para ?produto=ID, ?convite=NOME, /meus-anuncios, /painel-vendedor e /editar-anuncio
  useEffect(() => {
    try {
      const initialPath = window.location.pathname;
      if (initialPath === '/meus-anuncios' || initialPath === '/painel-vendedor') {
        setCurrentView('meus_anuncios');
      } else if (initialPath === '/editar-anuncio') {
        const params = new URLSearchParams(window.location.search);
        setEditingListingId(params.get('id') || '');
        setCurrentView('editar_anuncio');
      }

      // O id do anúncio vem na query. Ele NÃO é resolvido aqui: a
      // lista pode ainda não ter chegado. A resolução é o efeito
      // abaixo, que espera a lista.
      const paramsIniciais = new URLSearchParams(window.location.search);
      const produto = paramsIniciais.get('produto');
      if (produto) setIdDoAnuncioNaUrl(produto);

      const handlePopState = () => {
        const path = window.location.pathname;
        if (path === '/meus-anuncios' || path === '/painel-vendedor') {
          setCurrentView('meus_anuncios');
        } else if (path === '/editar-anuncio') {
          const params = new URLSearchParams(window.location.search);
          setEditingListingId(params.get('id') || '');
          setCurrentView('editar_anuncio');
        } else {
          setCurrentView('home');
        }
      };
      window.addEventListener('popstate', handlePopState);

    } catch (e) {}
  }, []);

  /* ══════════════════════════════════════════════════════════════════
     NAVEGAÇÃO PRIVADA COM INTENÇÃO PENDENTE

     O clique pode chegar antes de a sessão responder. Nesses casos:
     guardar a intenção, sem mexer na URL, na tela ou no modal. Quando
     o servidor responde, a intenção é consumida — uma única vez.

     Consumir uma vez não é detalhe. Se a intenção sobrevivesse depois
     de executada, um re-render ou uma troca de conta dispararia a
     mesma navegação de novo, e a pessoa iria para o painel sem ter
     clicado em nada.
     ══════════════════════════════════════════════════════════════════ */
  const [navegacaoPendente, setNavegacaoPendente] =
    useState<IntencaoNavegar | null>(null);

  // Um ref, e não só o estado, porque o efeito pode rodar duas vezes no
  // mesmo ciclo: o StrictMode do React monta, desmonta e remonta em
  // desenvolvimento. O estado já estaria `null` na segunda vez, mas o
  // ref é o que garante que a navegação não seja executada de novo.
  const pedidoExecutadoRef = useRef<IntencaoNavegar | null>(null);

  /** A navegação em si. Um ponto só, para as duas entradas. */
  const executarNavegacao = useCallback((intencao: IntencaoNavegar) => {
    try {
      window.history.pushState({}, '', destinoDaIntencao(intencao));
    } catch (e) {}
    setCaminhoAtual(rotaDaIntencao(intencao));
    if (intencao.tipo === 'editar-anuncio') {
      setEditingListingId(intencao.id);
      setSelectedItemForDetail(null);
      setCurrentView('editar_anuncio');
    } else {
      setCurrentView('meus_anuncios');
    }
  }, []);

  /** Abre o login guardando o destino, para a pessoa voltar depois. */
  const abrirLoginGuardandoDestino = useCallback((intencao: IntencaoNavegar) => {
    setAuthAberto(true);
    // O destino vai para a URL porque é de lá que `destinoAposEntrar`
    // lê, no `onEntrou`. Sem esta linha, quem caísse no login voltaria
    // para o feed depois de entrar.
    try {
      window.history.replaceState(
        {},
        '',
        urlDeBloqueio(rotaDaIntencao(intencao), buscaDaIntencao(intencao))
      );
    } catch (e) {}
  }, []);

  /** Ponto de entrada dos cliques. */
  const pedirNavegacao = useCallback(
    (intencao: IntencaoNavegar) => {
      const acao = aoPedirNavegar(intencao, sessaoCarregando, sessao !== null);
      if (acao.tipo === 'guardar') {
        // Carregando: a intenção fica, e NADA mais muda. Nem a URL, nem
        // a tela, nem o modal.
        setNavegacaoPendente(acao.intencao);
        return;
      }
      if (acao.tipo === 'executar') {
        executarNavegacao(acao.intencao);
        return;
      }
      abrirLoginGuardandoDestino(acao.intencao);
    },
    [sessaoCarregando, sessao, executarNavegacao, abrirLoginGuardandoDestino]
  );

  // A retomada. Dispara quando a verificação TERMINA, não quando o
  // clique acontece.
  useEffect(() => {
    if (sessaoCarregando) return;
    if (navegacaoPendente === null) return;
    if (pedidoExecutadoRef.current === navegacaoPendente) return;

    // Consome ANTES de qualquer efeito colateral: a partir daqui a
    // intenção não existe mais, mesmo que o resto da linha lance.
    pedidoExecutadoRef.current = navegacaoPendente;
    setNavegacaoPendente(null);

    const r = resolverPendente(navegacaoPendente, false, sessao !== null);
    if (r.tipo === 'executar') executarNavegacao(r.intencao);
    else if (r.tipo === 'abrir-login') abrirLoginGuardandoDestino(r.intencao);
  }, [sessaoCarregando, sessao, navegacaoPendente, executarNavegacao, abrirLoginGuardandoDestino]);

  const navigateToMeusAnuncios = () => {
    // O painel é do dono. Sem sessão, ele mostraria dados de exemplo
    // como se fossem da pessoa — por isso a sessão vem antes.
    pedirNavegacao({ tipo: 'meus-anuncios' });
  };

  const navigateToEditListing = (item: ListingItem) => {
    // Esta função mudava a URL e a tela sem olhar a sessão. Quem
    // tocasse num anúncio recebia o formulário de edição inteiro
    // deslogado — e a URL ficava numa rota privada, com o histórico
    // do navegador apontando para lá.
    pedirNavegacao({ tipo: 'editar-anuncio', id: item.id });
  };

  const handleDeleteListing = (itemOrId: ListingItem | string) => {
    const id = typeof itemOrId === 'string' ? itemOrId : itemOrId.id;

    // ══════════════════════════════════════════════════════════════
    // ANÚNCIO DO DONO, NO BANCO
    //
    // A exclusão no banco só acontece para quem é o DONO — e o
    // "dono" aqui vem da leitura sob RLS (`backend.meus`), não de
    // qualquer campo que veio do cliente. Sem essa checagem, o botão
    // de excluir apareceria para o anúncio de outra pessoa.
    //
    // A remoção local acontece nos DOIS casos: no do anúncio do banco
    // (para ele sumir da tela) e no do anúncio local (o caminho
    // antigo). A falha do banco não desfaz a remoção local — a
    // pessoa já pediu para apagar, e o anúncio sumiu da tela dela.
    // ══════════════════════════════════════════════════════════════
    if (backend.ehMeu(id)) {
      void backend.excluir(id).catch(() => {
        /* já removido da tela; o erro fica visível em `backend.erro` */
      });
    }

    setListings((prev) => {
      const filtered = prev.filter((it) => it.id !== id && it.id.slice(-8) !== id.slice(-8));
      try {
        localStorage.setItem('euquero_listings_v8', JSON.stringify(filtered));
      } catch (e) {}
      return filtered;
    });

    try {
      const bancoStr = localStorage.getItem('euquero_banco_vendedores');
      if (bancoStr) {
        const list = JSON.parse(bancoStr);
        const filteredBanco = list.filter((v: any) => v.id !== id && (v.id ? v.id.slice(-8) !== id.slice(-8) : true));
        localStorage.setItem('euquero_banco_vendedores', JSON.stringify(filteredBanco));
      }
    } catch (e) {}

    if (selectedItemForDetail?.id === id || (selectedItemForDetail && selectedItemForDetail.id.slice(-8) === id.slice(-8))) {
      setSelectedItemForDetail(null);
    }

    setActivePushAlert({
      id: `alert-delete-${Date.now()}`,
      title: '🗑️ Anúncio Excluído',
      body: 'O anúncio foi removido permanentemente da sua conta e do feed.',
      targetItem: listings[0],
      timestamp: 'Agora'
    });

    if (currentView === 'editar_anuncio') {
      navigateToMeusAnuncios();
    }
  };

  const handleSaveEditedListing = (updatedItem: ListingItem) => {
    // ══════════════════════════════════════════════════════════════
    // EDIÇÃO NO BANCO — SÓ DO DONO
    //
    // `ehMeu` pergunta ao conjunto que veio da leitura sob RLS. Se o
    // anúncio não está nele, a edição é só local: o app não tem como
    // saber que a pessoa é a dona, e a RLS recusaria a escrita de
    // qualquer jeito.
    //
    // A escrita local acontece sempre, nos dois casos. O `catch` é
    // deliberado: se o banco recusar, o anúncio continua como estava
    // na tela — o erro fica visível em `backend.erro`, e a edição
    // local não se perde.
    // ══════════════════════════════════════════════════════════════
    if (backend.ehMeu(updatedItem.id)) {
      void backend.editar(updatedItem.id, updatedItem).catch(() => {
        /* o erro fica visível em `backend.erro` */
      });
    }

    setListings((prev) => {
      const updated = prev.map((it) => (it.id === updatedItem.id || it.id.slice(-8) === updatedItem.id.slice(-8)) ? updatedItem : it);
      if (!updated.some((it) => it.id === updatedItem.id || it.id.slice(-8) === updatedItem.id.slice(-8))) {
        updated.unshift(updatedItem);
      }
      try {
        localStorage.setItem('euquero_listings_v8', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    try {
      const bancoStr = localStorage.getItem('euquero_banco_vendedores');
      if (bancoStr) {
        const list = JSON.parse(bancoStr);
        const updatedBanco = list.map((v: any) => (v.id === updatedItem.id || (v.id && v.id.slice(-8) === updatedItem.id.slice(-8))) ? { ...v, ...updatedItem } : v);
        localStorage.setItem('euquero_banco_vendedores', JSON.stringify(updatedBanco));
      }
    } catch (e) {}

    setActivePushAlert({
      id: `alert-save-${Date.now()}`,
      title: '✅ Anúncio Atualizado',
      body: `"${updatedItem.title}" foi salvo com sucesso.`,
      targetItem: updatedItem,
      timestamp: 'Agora'
    });
  };

  const handleTogglePauseListing = (item: ListingItem) => {
    handleSaveEditedListing(item);
  };

  const navigateToHome = () => {
    try {
      window.history.pushState({}, '', '/');
    } catch (e) {}
    setCurrentView('home');
  };

  const handleSimulateInviteBuyer = () => {
    const newGuestId = `convidado-${Date.now()}`;
    setConvidadosCadastrados((prev) => [newGuestId, ...prev]);
  };

  // ══════════════════════════════════════════════════════════════════
  // AS DUAS LISTAS QUE A TELA USA
  // ══════════════════════════════════════════════════════════════════
  // O FEED mostra a união da lista local com a vitrine pública do banco.
  // O PAINEL "MEUS ANÚNCIOS" mostra a união da lista local com os
  // anúncios do DONO — nunca com a vitrine pública, senão o painel do
  // vendedor passaria a listar os anúncios dos outros.
  //
  // O id do banco manda no conflito: é o id que a view devolve e o que
  // a RLS reconhece como pertencendo a alguém.
  const listingsCombinados = useMemo(
    () => juntarAnuncios(listings, backend.publicos),
    [listings, backend.publicos]
  );

  const listingsMeus = useMemo(
    () => juntarAnuncios(listings, backend.meus),
    [listings, backend.meus]
  );

  /* ══════════════════════════════════════════════════════════════════
     RESOLVER O ANÚNCIO QUE VEIO DA URL

     A lista muda várias vezes: a local carrega no mount, a do banco
     chega depois. O efeito abaixo roda a cada mudança, e decide só
     quando tem o que decidir:

       - o anúncio está na lista → abre o modal e consome o id;
       - a lista chegou inteira e o anúncio não está → "não encontrado".

     "A lista chegou inteira" é `!backend.carregando`. Enquanto o banco
     responde, o efeito não diz nada — é a diferença entre um link
     inválido e um link válido cujo anúncio ainda não chegou.
     ══════════════════════════════════════════════════════════════════ */
  useEffect(() => {
    if (!idDoAnuncioNaUrl) return;

    const encontrado = listingsCombinados.find(
      (it) => it.id === idDoAnuncioNaUrl
    );
    if (encontrado) {
      setSelectedItemForDetail(sanitizePublicProduct(encontrado));
      setIdDoAnuncioNaUrl(null);
      return;
    }

    if (!backend.carregando) {
      setProductNotFound(true);
      setIdDoAnuncioNaUrl(null);
    }
  }, [idDoAnuncioNaUrl, listingsCombinados, backend.carregando]);

  // Background match calculation
  //
  // Continua sobre a lista LOCAL, de propósito. O matching está fora do
  // escopo desta entrega: o anúncio que vem do banco entra no FEED, mas
  // ainda não participa do cruzamento de compatibilidade.
  const backgroundMatches = useMemo(() => {
    return findMatches(listings);
  }, [listings]);

  // Open Wizard
  const handleOpenWizard = (intent: 'buy' | 'sell') => {
    // ─────────────────────────────────────────────────────────────
    // O VENDEDOR entra com conta.
    //
    // O anúncio vai para o banco e o DONO dele sai do token — sem
    // sessão, a gravação não acontece. Pedir o login DEPOIS (quando
    // o formulário já está cheio) é tarde: a pessoa descobre que não
    // salvou depois de fazer tudo.
    //
    // O COMPRADOR continua sem login: a ficha de busca abre, a
    // pessoa vê os anúncios. O login dela é pedido no contato.
    // ─────────────────────────────────────────────────────────────
    if (intent === 'sell' && !sessao) {
      setMotivoDoAuth('Faça login para anunciar sua máquina');
      setAuthAberto(true);
      return;
    }
    setWizardIntent(intent);
    setIsWizardOpen(true);
  };

  const handleTenhoEssaMaquina = (_buyerItem: ListingItem) => {
    setSelectedItemForDetail(null);
    // Passa pelo MESMO portão de login do resto da venda: o
    // formulário do vendedor só aparece depois do login.
    handleOpenWizard('sell');
  };

  // Create Listing
  //
  // O caminho do VENDEDOR é ASSÍNCRONO e ESPERA o banco: a tela de
  // sucesso só aparece depois que o registro foi confirmado. Antes
  // isto, o app mostrava "publicado" para um anúncio que às vezes
  // nem tinha sido gravado — e abria, por cima, a tela de busca
  // vazia do COMPRADOR, que não tem nada a ver com quem acabou de
  // publicar.
  const handleCreateListing = async (
    newListingData: Omit<ListingItem, 'id' | 'createdAt' | 'status'>
  ): Promise<{ ok: boolean; mensagem?: string }> => {
    const rawId = (newListingData as any).id;
    const finalPhotos = (newListingData.images && newListingData.images.length > 0)
      ? newListingData.images
      : [
          '/cat_320d_excavator.jpg',
          'https://images.unsplash.com/photo-1581094288338-2314dddb7ece?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1584467541268-b040f83be3fd?w=800&auto=format&fit=crop&q=80'
        ];

    const newItem: ListingItem = {
      ...newListingData,
      id: rawId || `${newListingData.intent}-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'active',
      images: finalPhotos
    };

    const newMatches = findMatches([...listings, newItem], newItem);
    setListings((prev) => {
      const updated = [newItem, ...prev];
      try {
        localStorage.setItem('euquero_listings_v8', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    /**
     * Desfaz o espelho local: some com o anúncio e reescreve o
     * localStorage. É o que acontece quando o banco recusa — um
     * anúncio que não foi gravado não pode ficar pela metade na
     * lista.
     */
    const desfazerEspelho = () => {
      setListings((prev) => {
        const semEsse = prev.filter((it) => it.id !== newItem.id);
        try {
          localStorage.setItem('euquero_listings_v8', JSON.stringify(semEsse));
        } catch (e) {}
        return semEsse;
      });
    };

    // ══════════════════════════════════════════════════════════════
    // SALVAR NO BANCO — E ESPERAR A CONFIRMAÇÃO
    // ══════════════════════════════════════════════════════════════
    //
    // A gravação local acima acontece SEMPRE e primeiro: é o que dá
    // retorno visual enquanto o banco responde.
    //
    // Sem sessão, o anúncio não tem dono — o owner_id sai do token —
    // então nem é tentado. Sem backend, não há onde gravar. Nos dois
    // casos o app DIZ isso e devolve ok:false: quem chama não abre a
    // tela de sucesso.
    if (!sessao) {
      desfazerEspelho();
      return { ok: false, mensagem: 'Faça login para anunciar sua máquina' };
    }
    if (!backend.configurado) {
      desfazerEspelho();
      return {
        ok: false,
        mensagem: 'não há backend configurado; contate o suporte',
      };
    }

    try {
      // O banco devolve o anúncio com o ID DELE (o do servidor).
      const salvo = await backend.salvar(newItem);
      setListings((prev) => {
        const trocado = prev.map((it) => (it.id === newItem.id ? salvo : it));
        try {
          localStorage.setItem('euquero_listings_v8', JSON.stringify(trocado));
        } catch (e) {}
        return trocado;
      });


      // Se for novo pedido de compra no QUERO COMPRAR (Grátis), atualiza pedidosReais para o contador 501+
      if (newListingData.intent === 'buy') {
        const novoPedidoReal = {
          id: `pedido-${Date.now()}`,
          nome: newListingData.userName,
          whatsapp: newListingData.userPhone,
          cidade: `${newListingData.locationCity}/${newListingData.locationState}`,
          maquina: newListingData.title,
          orcamento: newListingData.price,
          createdAt: new Date().toISOString()
        };
        setPedidosReais((prev) => [novoPedidoReal, ...prev]);
      }

      // Se for novo anúncio de vendedor em QUERO VENDER, atualiza vendedoresCadastrados (+1 no contador)
      if (newListingData.intent === 'sell') {
        const novoVendedor = {
          id: newItem.id,
          nome: newListingData.userName,
          cidade: `${newListingData.locationCity}/${newListingData.locationState}`,
          maquina: newListingData.title,
          preco: newListingData.price,
          createdAt: new Date().toISOString()
        };
        setVendedoresCadastrados((prev) => [novoVendedor, ...prev]);
      }

      // Atualiza estado reativo do comprador para exibir o EloMatch
      try {
        const data = localStorage.getItem('comprador_dados');
        if (data) {
          setCompradorSalvo(JSON.parse(data));
        }
      } catch (e) {}

      // SISTEMA ELO - NOTIFICAÇÕES OFICIAIS AUTOMÁTICAS:
      if (newMatches.length > 0) {
        const topMatch = newMatches[0];
        const isBuyerCreating = newItem.intent === 'buy';
        const sellerItem = isBuyerCreating ? topMatch.sellerListing : newItem;
        const buyerItem = isBuyerCreating ? newItem : topMatch.buyerDemand;
        const targetCounterpart = isBuyerCreating ? topMatch.sellerListing : topMatch.buyerDemand;

        const productLink = generateDisplayProductLink(sellerItem);

        const newAlert: PushAlert = {
          id: `alert-${Date.now()}`,
          title: isBuyerCreating ? '🔥 Achamos!' : '💰 Tem Comprador!',
          body: isBuyerCreating
            ? `${sellerItem.title} em ${sellerItem.locationCity} por ${precoDoCard(sellerItem.price, { sufixo: 'R$ ' })} - Ver 4 fotos e vídeo: ${productLink}`
            : `Nardinei, tem comprador para sua ${sellerItem.title}! ${buyerItem.userName} quer em ${buyerItem.locationCity} - Chamar no chat`,
          targetItem: targetCounterpart,
          timestamp: 'Agora'
        };

        setTimeout(() => {
          setActivePushAlert(newAlert);
          setAlertsHistory((prev) => [newAlert, ...prev]);
        }, 1000);
      } else if (newListingData.intent === 'buy') {
        // ─────────────────────────────────────────────────────────
        // O ESTADO VAZIO DA BUSCA É DO COMPRADOR.
        //
        // Quem não achou compatível é a pessoa que PROCURA. Um
        // anúncio à venda NUNCA abre essa tela: quem acabou de
        // publicar é o vendedor, e a tela de "nenhuma máquina
        // compatível" é de quem está procurando.
        //
        // A condição é explícita (e fecha o caminho): se um dia um
        // anúncio de compra entrar por aqui, o estado vazio ainda
        // é o certo — e só ele.
        // ─────────────────────────────────────────────────────────
        setBuscaSemResultado(true);
      }

      return { ok: true };
    } catch (e) {
      // Falhou. O espelho local é desfeito e o motivo REAL vai para a
      // tela — nada de sucesso de mentira.
      desfazerEspelho();
      const mensagem =
        e instanceof Error ? e.message : 'Erro ao salvar o anúncio. Tente de novo.';
      return { ok: false, mensagem };
    }
  };

  // mini-1.1: caminho ASSÍNCRONO do COMPRADOR — espera o Supabase
  // confirmar antes de devolver { ok: true }. O WizardModal
  // await-a esta Promise e só fecha a ficha em cima do ok=true.
  // Falha devolve { ok: false, mensagem } e a ficha permanece
  // aberta para a pessoa tentar de novo.
  //
  // Diferente do `handleCreateListing` (síncrono, usado pelo
  // vendedor), este caminho:
  //  1. espelha a demanda no feed local (feedback visual);
  //  2. AWAIT-a o `backend.salvar` (Supabase);
  //  3. só devolve ok=true quando o banco confirma.
  // Se o backend não está configurado, ou se não há sessão,
  // a Zapia pediu: "Não considere gravação apenas local como
  // sucesso". Devolvemos erro claro.
  /**
   * mini-1.2c: distância aproximada até a pessoa, pelo nome da cidade.
   *
   * Antes isto era um `.map()` colado no meio da vitrine. O caminho dos
   * filtros da ficha precisa da mesma distância, e copiar o bloco faria
   * as duas começarem a divergir — o mesmo defeito que a mini-1.2
   * corrigiu com `termoCasaNoAnuncio`. Uma função só.
   */
  const distanciaDaCidade = (locationCity: string | undefined): number | undefined => {
    const cityNorm = (locationCity || '').toLowerCase();
    if (cityNorm.includes('joinville')) return 30; // 30km de Araquari/SC
    if (cityNorm.includes('jaragua')) return 38;
    if (cityNorm.includes('blumenau')) return 95;
    if (cityNorm.includes('paulinia')) return 18;
    return undefined;
  };

  const handleCreateBuyerListing = async (
    newListingData: Omit<ListingItem, 'id' | 'createdAt' | 'status'>
  ): Promise<{ ok: boolean; mensagem?: string; quantidade?: number }> => {
    const rawId = (newListingData as any).id;
    const newItem: ListingItem = {
      ...newListingData,
      id: rawId || `${newListingData.intent}-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'active',
      images: newListingData.images ?? []
    };

    // mini-1.2: o termo que leva à tela de resultados é o que a
    // pessoa digitou em Marca/Modelo. Se ela escreveu só a marca
    // ("Sinomach"), é isso que vai para a busca — sem modelo
    // inventado.
    const termoDaBusca =
      [newListingData.brand, newListingData.model]
        .map((x) => (x ?? '').trim())
        .filter(Boolean)
        .join(' ') ||
      newListingData.title ||
      '';

    // mini-1.2: a demanda é espelhada no feed local para dar retorno
    // visual enquanto o banco responde, e TIRADA de lá se o banco
    // recusar. Sem isso, uma tentativa que falhasse deixava a demanda
    // órfã na lista — e a tentativa seguinte criava uma segunda
    // cópia, duplicando a procura da mesma pessoa.
    setListings((prev) => {
      const updated = [newItem, ...prev];
      try {
        localStorage.setItem('euquero_listings_v8', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    /** Desfaz a espelhagem: some com a demanda e reescreve o localStorage. */
    const desfazerEspelho = () => {
      setListings((prev) => {
        const semEssa = prev.filter((it) => it.id !== newItem.id);
        try {
          localStorage.setItem('euquero_listings_v8', JSON.stringify(semEssa));
        } catch (e) {}
        return semEssa;
      });
    };

    // ─────────────────────────────────────────────────────────────────
    // TASK 2 (FRICÇÃO ZERO) — A BUSCA NÃO EXIGE LOGIN
    // ─────────────────────────────────────────────────────────────────
    //
    // A pessoa entra na Home, toca em "Quero Comprar", preenche a
    // ficha e clica em "Buscar Máquinas" — SEM estar logada. Ela tem
    // que ver os anúncios. O banco já tem a `public_listings` para
    // leitura pública, então não há motivo técnico para travar.
    //
    // O que muda aqui é SÓ a gravação da demanda:
    //
    //  - COM sessão: a demanda é gravada no banco (como antes).
    //  - SEM sessão: a demanda NÃO é gravada — mas a busca acontece
    //    do mesmo jeito, e a pessoa vê os cards.
    //
    // O login passa a ser pedido no CONTATO, e só lá.
    const podeGravar = Boolean(sessao && backend.configurado);

    if (podeGravar) {
      try {
        const salvo = await backend.salvar(newItem);
        setListings((prev) => {
          const trocado = prev.map((it) => (it.id === newItem.id ? salvo : it));
          try {
            localStorage.setItem('euquero_listings_v8', JSON.stringify(trocado));
          } catch (e) {}
          return trocado;
        });
        // mini-1.2: leva o termo para a tela de resultados. É a
        // marca/modelo que a pessoa digitou, que é o que casa com
        // os anúncios à venda.
        setSearchQuery(termoDaBusca);
        setIntentFilter('sell');
        // mini-1.2c: a ficha passa a ASSUMIR o controle dos filtros.
        // Antes a pessoa chegava na vitrine com a categoria que estivesse
        // na Home e o geográfico no default 'so_sc' — quem pedia "Brasil
        // todo" pela ficha via só Santa Catarina.
        // mini-1.2d: a preparação dos filtros mora no serviço, para
        // que o teste do fluxo real possa verificar o comportamento sem
        // montar React. Aqui só aplicamos o que ela devolveu.
        const preparacao = prepararBusca({
          category: newListingData.category,
          brand: newListingData.brand,
          model: newListingData.model,
          title: newListingData.title,
          geoPreference: newListingData.geoPreference,
          locationState: newListingData.locationState,
          minYear: newListingData.minYear ?? null,
          maxHoursUsed: newListingData.maxHoursUsed ?? null,
          condition: newListingData.condition ?? null,
          orcamentoMax: newListingData.orcamentoMax ?? null,
        });
        // mini-1.2d: a aplicação dos filtros é UMA FUNÇÃO do serviço.
        // O App e o teste chamam a mesma — assim o teste verifica o
        // comportamento de verdade, e não só que a linha existe.
        aplicarFiltrosNaTela(preparacao, {
          setFiltrosDaFicha,
          setSelectedCategory,
          setGeoScopeFilter,
          setSearchQuery,
          setIntentFilter,
        });
        // mini-1.2f: conta quantos anúncios casam AGORA, com a mesma
        // função que a vitrine vai usar. Não dá para confiar na prop
        // `filteredListings.length`: ela é um useMemo que ainda não
        // recalculou neste tick, e o `setState` do filtro não é
        // atômico com este return.
        const quantidade = contarResultadosDaBusca({
          preparacao,
          locais: listings,
          publicos: backend.publicos,
          casarCategoria: (item, categoria) =>
            isItemInCategory(item as unknown as ListingItem, categoria),
          casarTermo: (termo, item) => termoCasaNoAnuncio(termo, item),
        });
        return { ok: true, quantidade };
      } catch (e) {
        desfazerEspelho();
        const mensagem =
          e instanceof Error ? e.message : 'Erro ao salvar busca. Tente novamente.';
        return { ok: false, mensagem };
      }
    }
    // ─────────────────────────────────────────────────────────────────
    // TASK 2 — A BUSCA SEM LOGIN
    // ─────────────────────────────────────────────────────────────────
    //
    // Chegou aqui porque a gravação no banco NÃO aconteceu (sem
    // sessão, ou sem backend). Isso NÃO impede a busca: a pessoa
    // pode ver os anúncios da `public_listings` sem conta nenhuma.
    //
    // O que muda em relação ao caminho de cima:
    //
    //  - a demanda espelhada é desfeita (não foi gravada, não pode
    //    ficar pela metade na lista);
    //  - os filtros SÃO aplicados — a pessoa vê os cards;
    //  - a quantidade é calculada do mesmo jeito, para a tela de
    //    sucesso dizer a verdade.
    //
    // A diferença entre "busca sem login" e "busca com login" é
    // apenas isto: a demanda fica registrada ou não.
    desfazerEspelho();

    if (!backend.configurado) {
      // Sem backend não há como nem ler o catálogo público. Isto é
      // uma falha de configuração, não a falta de login.
      const semBackend = 'não há backend configurado; contate o suporte';
      return { ok: false, mensagem: semBackend };
    }

    // Sem sessão: a busca acontece, a demanda não é gravada.
    const preparacaoSemGravar = prepararBusca({
      category: newListingData.category,
      brand: newListingData.brand,
      model: newListingData.model,
      title: newListingData.title,
      geoPreference: newListingData.geoPreference,
      locationState: newListingData.locationState,
      minYear: newListingData.minYear ?? null,
      maxHoursUsed: newListingData.maxHoursUsed ?? null,
      condition: newListingData.condition ?? null,
      orcamentoMax: newListingData.orcamentoMax ?? null,
    });
    aplicarFiltrosNaTela(preparacaoSemGravar, {
      setFiltrosDaFicha,
      setSelectedCategory,
      setGeoScopeFilter,
      setSearchQuery,
      setIntentFilter,
    });
    const quantidadeSemGravar = contarResultadosDaBusca({
      preparacao: preparacaoSemGravar,
      locais: listings,
      publicos: backend.publicos,
      casarCategoria: (item, categoria) =>
        isItemInCategory(item as unknown as ListingItem, categoria),
      casarTermo: (termo, item) => termoCasaNoAnuncio(termo, item),
    });
    return { ok: true, quantidade: quantidadeSemGravar };
  };

  // Open in-app chat for item
  /* ══════════════════════════════════════════════════════════════════
     CONTATO REAL — a mensagem vai para o banco

     O que acontecia antes: o botão "Falar com Vendedor" abria o chat
     LOCAL DE DEMONSTRAÇÃO. A mensagem existia só no navegador de
     quem abriu, e o vendedor nunca recebia nada. O telefone público
     é vazio — e é para ser: a vitrine nao expoe `user_phone`.

     Agora, com sessao e backend configurado, a mensagem vai para a
     tabela `messages`, e o vendedor a ve em "Mensagens Recebidas". O
     telefone continua privado dos dois lados.

     Sem sessao, a mensagem NAO e enviada — e a tela diz isso, em vez
     de fingir que a conversa comecou. A abertura do chat local
     continua, porque ela serve para demonstrar o fluxo.
     ══════════════════════════════════════════════════════════════════ */
  const handleStartChatForItem = (item: ListingItem) => {
    // ─────────────────────────────────────────────────────────────────
    // TASK 2 (FRICÇÃO ZERO) + CHECKPOINT 1 — O LOGIN É EXIGIDO AQUI
    // ─────────────────────────────────────────────────────────────────
    //
    // A pessoa pode BUSCAR sem login. Mas não pode FALAR com o
    // vendedor sem se identificar: é o contato que cria a conversa
    // no banco e que o vendedor responde. Então o login é pedido
    // aqui — e só aqui.
    //
    // O pedido de login acontece ANTES de qualquer efeito: sem
    // mensagem no banco, sem match criado, sem chat local.
    //
    // CHECKPOINT 1: e a ação que a pessoa pediu fica REGISTRADA.
    // Antes, ela entrava, o app voltava para a Home e a pessoa tinha
    // que achar o anúncio de novo e tocar no botão pela segunda
    // vez. Agora, quando ela entrar, a conversa abre sozinha — com
    // a máquina CERTA, porque o ID dela foi guardado.
    //
    // ─────────────────────────────────────────────────────────────────
    // ⚠ CORREÇÃO DO ZAPIA — A DIREÇÃO IMPORTA
    //
    // O COMPRADOR falando com o VENDEDOR (`item.intent === 'sell'`)
    // vai para o WhatsApp daquele vendedor, com o telefone real do
    // banco. É o que o botão "Falar com Vendedor" promete.
    //
    // O VENDEDOR falando com o COMPRADOR (`item.intent === 'buy'`)
    // continua no chat do app. O telefone do comprador é PRIVADO — e
    // isso não muda. As notificações e os pretendentes usam este
    // caminho, e nenhum deles é para virar uma ida ao WhatsApp.
    // ─────────────────────────────────────────────────────────────────
    if (!sessao) {
      const pendencia =
        item.intent === 'sell'
          ? pendenciaDeWhatsApp(item.id, textoDoContato(item))
          : pendenciaDeChat(item.id);
      if (pendencia) {
        pendenciaDeContatoRef.current = pendencia;
      }
      setMotivoDoAuth(
        'Você já está vendo os anúncios. Só precisa entrar para falar com o vendedor.'
      );
      setAuthAberto(true);
      return;
    }

    if (item.intent === 'sell') {
      // O comprador fala com o vendedor: WhatsApp do vendedor real.
      void abrirWhatsAppDoAnuncio(item, textoDoContato(item));
      return;
    }

    abrirChatCom(item);
  };

  /** A mensagem que o app manda ao vendedor quando alguém se interessa. */
  const textoDoContato = (item: ListingItem): string =>
    `Ola! Tenho interesse no anuncio "${item.title}". Podemos conversar?`;

  /**
   * CHECKPOINT 4 — o "Avise-me" do estado vazio.
   *
   * A pessoa fez uma busca, não achou nada e tocou em "Avise-me".
   * Ela quer ser avisada quando chegar uma máquina assim.
   *
   * TRÊS COISAS IMPORTANTES
   *
   * 1. A gravação passa por `handleCreateBuyerListing`, que respeita o
   *    RLS: sem sessão, a demanda NÃO é gravada (a política só deixa
   *    o dono escrever a linha dele). Por isso, sem sessão, o app
   *    PEDE LOGIN — e retoma o aviso depois que a pessoa entrar.
   *    Não finge que gravou.
   *
   * 2. Duplicata: duas camadas. O ref barra o segundo toque enquanto
   *    o primeiro está no ar; a comparação com as demandas que já
   *    existem barra o toque seguinte.
   *
   * 3. O que a pessoa vê é a verdade: "avisado" só quando gravou.
   */
  const handleAviseMe = async () => {
    if (!filtrosDaFicha) return;

    // Camada 1: o toque anterior ainda está no ar.
    if (avisoEmCursoRef.current) return;
    avisoEmCursoRef.current = true;
    setAvisoEmCurso(true);
    setAvisoDoAviseMe(null);

    try {
      const demanda = demandaDoAviso(filtrosDaFicha);

      // Camada 2: esta busca já está registrada?
      const jaExiste = buscaJaRegistrada(demanda, [
        ...listings,
        ...backend.meus,
      ]);
      if (jaExiste) {
        setAvisoDoAviseMe('Você já está avisado para esta busca.');
        return;
      }

      // Sem sessão, o RLS não deixa gravar. O app pede login e
      // retoma o aviso depois — em vez de fingir que salvou.
      if (!sessao) {
        // O RLS não deixa gravar sem dono. O app pede o login e
        // retoma o aviso depois que a pessoa entrar.
        pendenciaDeAvisoRef.current = true;
        setMotivoDoAuth(
          'Entre com sua conta para a gente te avisar quando chegar uma máquina assim.'
        );
        setAuthAberto(true);
        return;
      }

      const resultado = await handleCreateBuyerListing(demanda);
      if (resultado.ok) {
        setAvisoDoAviseMe(
          'Pronto! Te avisamos assim que chegar uma máquina com esses critérios.'
        );
      } else {
        setAvisoDoAviseMe(
          resultado.mensagem ?? 'Não deu para salvar o aviso. Tente de novo.'
        );
      }
    } finally {
      // O ref é liberado SEMPRE — inclusive quando a gravação
      // falhou. Sem isto, a segunda tentativa seria tratada como
      // duplicata e a pessoa ficaria presa.
      avisoEmCursoRef.current = false;
      setAvisoEmCurso(false);
    }
  };

  /**
   * Abre o WhatsApp do vendedor de um anúncio, na MESMA ABA.
   *
   * ─────────────────────────────────────────────────────────────────
   * ⚠ CORREÇÃO DO ZAPIA — O BLOQUEADOR DE POP-UP
   *
   * Antes, isto era `window.open(url, '_blank')`, dentro do effect
   * que retoma a ação depois do login. Duas coisas ruins:
   *
   *  - o navegador bloqueia a aba nova. A pessoa ficava sem WhatsApp
   *    nenhum — e sem aviso, porque o `null` do `window.open` era
   *    engolido;
   *  - a URL era montada longe de um clique de verdade. Um effect não
   *    é um gesto do usuário: para o navegador, não é.
   *
   * Agora é `window.location.href`: o navegador navega na mesma aba, e
   * o bloqueador de pop-up não tem o que bloquear.
   *
   * E o telefone é o REAL, lido do banco. Se o banco não disser, o
   * app avisa e oferece o chat do app — que funciona sem telefone.
   * ─────────────────────────────────────────────────────────────────
   */
  const abrirWhatsAppDoAnuncio = async (anuncio: ListingItem, texto: string) => {
    // 1. O telefone REAL, lido do banco. Se o banco não disser, não há
    //    número — e o app não inventa um.
    const telefone = await backend.telefoneDoVendedor(anuncio.id);

    if (!telefone) {
      // A reserva é o chat do app: ele funciona sem telefone, e é ele
      // que registra o contato no banco.
      backend.setBackendErro(
        'Este vendedor não deixou telefone no anúncio. Fale com ele pelo chat do app.'
      );
      abrirChatCom(anuncio);
      return;
    }

    // 2. A mensagem no banco é o REGISTRO do contato: é o que o
    //    vendedor vê em "Mensagens Recebidas" e o que alimenta o
    //    painel de procuras dele. A navegação ESPERA ela terminar —
    //    senão a ida para o WhatsApp cancelaria o envio.
    if (sessao && backend.configurado && anuncio.intent === 'sell') {
      try {
        await backend.contatar(anuncio, texto);
      } catch (e) {
        // O registro no banco falhou, mas o WhatsApp é o caminho que a
        // pessoa pediu. O aviso do backend mostra o que deu errado.
      }
    }

    // 3. A navegação, na MESMA ABA.
    window.location.href = urlDoWhatsApp(telefone, texto);
  };

  /**
   * CHECKPOINT 1 — o WhatsApp do banner do EloMatch.
   *
   * ─────────────────────────────────────────────────────────────────
   * ⚠ CORREÇÃO DO ZAPIA — O TELEFONE NÃO É MAIS UMA CONSTANTE
   *
   * Este botão era um `<a href="https://wa.me/5547996205669">`: um
   * número FIXO, o mesmo para todo mundo e para todo anúncio, e não
   * o do vendedor que a pessoa está procurando.
   *
   * Agora ele aponta para o ANÚNCIO que atende o pedido do comprador
   * (o banner é o banner do COMPRADOR: "encontramos máquinas
   * compatíveis com o seu pedido de X"). E o telefone é lido do
   * BANCO depois do login — o real daquele vendedor.
   *
   * Se nenhum anúncio atender ao pedido, o app DIZ que ainda não há
   * vendedor para aquela máquina. Não abre o WhatsApp de alguém que
   * não tem nada a ver com o pedido.
   * ─────────────────────────────────────────────────────────────────
   */
  const handleWhatsAppDoBanner = () => {
    const maquina = compradorSalvo?.maquina ?? '';
    const anuncio = anuncioDoPedidoDoComprador(listingsCombinados, maquina);

    if (!anuncio) {
      backend.setBackendErro(
        'Ainda não há um vendedor para essa máquina. Assim que alguém publicar, ela aparece aqui.'
      );
      return;
    }

    const texto = `Olá! Vi o anúncio "${anuncio.title}" no EuQuero. Gostaria de mais informações.`;

    if (!sessao) {
      // O que fica pendente é o ANÚNCIO — o telefone é lido do banco
      // depois do login, e é o real daquele vendedor.
      const pendencia = pendenciaDeWhatsApp(anuncio.id, texto);
      if (pendencia) {
        pendenciaDeContatoRef.current = pendencia;
      }
      setMotivoDoAuth(
        'Você já está vendo os anúncios. Só precisa entrar para falar com o vendedor.'
      );
      setAuthAberto(true);
      return;
    }

    void abrirWhatsAppDoAnuncio(anuncio, texto);
  };

  /**
   * Abre a conversa com o vendedor de um anúncio.
   *
   * É o que `handleStartChatForItem` chama DEPOIS da trava de login.
   * Fica separado porque a retomada (após o login) precisa chamar
   * isto direto — na hora da retomada, o estado da sessão ainda é o
   * velho, e passar pela trava de novo abriria a tela de login
   * outra vez, num laço.
   */
  const abrirChatCom = (item: ListingItem) => {
    const existing = backgroundMatches.find(
      (m) => m.sellerListing.id === item.id || m.buyerDemand.id === item.id
    );

    const matchToOpen: MatchResult = existing || {
      id: `match-direct-${item.id}`,
      buyerDemand: item.intent === 'buy' ? item : listings[0],
      sellerListing: item.intent === 'sell' ? item : listings[1],
      score: 95,
      reasons: ['Negociação direta iniciada pelo anúncio'],
      createdAt: new Date().toISOString(),
      status: 'negotiating'
    };

    const chatMsg = messages.find((m) => m.matchId === matchToOpen.id);
    if (!chatMsg) {
      const initialGreeting: ChatMessage = {
        id: `msg-${Date.now()}`,
        matchId: matchToOpen.id,
        senderName: 'Eu Quero Notificações',
        senderIntent: 'buy',
        text: `🤝 Canal direto aberto para negociação de "${item.title}". Propostas e conversas são protegidas em tempo real.`,
        timestamp: 'Agora'
      };
      setMessages((prev) => [...prev, initialGreeting]);
    }

    setActiveChatMatch(matchToOpen);

    // A mensagem REAL. Ela vai em segundo plano: o chat abre na hora,
    // e o resultado chega logo depois. Se falhar, o aviso aparece — e o
    // chat local continua sendo o chat de sempre.
    if (sessao && backend.configurado && item.intent === 'sell') {
      void backend
        .contatar(
          item,
          `Ola! Tenho interesse no anuncio "${item.title}". Podemos conversar?`
        )
        .then(() => {
          setActivePushAlert({
            id: `alert-contato-${Date.now()}`,
            title: '📨 Mensagem enviada',
            body: 'O vendedor recebeu seu contato. O telefone dele continua privado.',
            targetItem: item,
            timestamp: 'Agora'
          });
        })
        .catch((e) => {
          setActivePushAlert({
            id: `alert-contato-erro-${Date.now()}`,
            title: '⚠️ Contato nao enviado',
            body:
              e instanceof Error
                ? e.message
                : 'Nao foi possivel enviar a mensagem. Verifique sua conta e tente de novo.',
            targetItem: item,
            timestamp: 'Agora'
          });
        });
    }
  };

  /**
   * CHECKPOINT 1 + 4 — A RETOMADA depois do login.
   *
   * ─────────────────────────────────────────────────────────────────
   * POR QUE ISTO AQUI E NÃO DENTRO DO `onEntrou`
   *
   * No `onEntrou`, o `setSessao` ainda não tinha re-renderizado a
   * tela. As funções chamadas ali — como `abrirChatCom` — enxergavam a
   * sessão ANTIGA, que era nula. A conversa abria, mas a mensagem NÃO
   * ia para o banco: `abrirChatCom` só envia quando há sessão.
   *
   * Este effect roda DEPOIS que o estado da sessão mudou, e aí ele vê a
   * sessão nova. O contato acontece de verdade.
   *
   * ─────────────────────────────────────────────────────────────────
   * O QUE É RETOMADO
   *
   *  - CHECKPOINT 1: o contato (conversa ou WhatsApp) que a pessoa
   *    pediu antes de entrar. O ID da máquina foi guardado, então a
   *    conversa abre com o vendedor CERTO. E se a máquina não existe
   *    mais no feed (a pessoa demorou para confirmar o e-mail e o
   *    resultado mudou), não se abre conversa com o anúncio errado —
   *    não se abre nada.
   *
   *  - CHECKPOINT 4: o "Avise-me" que a pessoa pediu antes de entrar.
   */
  useEffect(() => {
    if (!sessao) return;

    // ── CHECKPOINT 1: o contato ──
    const pendencia = pendenciaDeContatoRef.current;
    pendenciaDeContatoRef.current = null;
    if (pendencia) {
      const retomada = retomarPendenciaDeContato(pendencia, listingsCombinados);
      if (retomada?.tipo === 'chat') {
        const item = listingsCombinados.find((it) => it.id === retomada.id);
        if (item) abrirChatCom(item);
      } else if (retomada?.tipo === 'whatsapp') {
        // O telefone é lido do BANCO agora — e é o real daquele
        // vendedor. A navegação é na mesma aba: `window.location.href`
        // não tem o que o bloqueador de pop-up possa barrar.
        const item = listingsCombinados.find((it) => it.id === retomada.id);
        if (item) {
          void abrirWhatsAppDoAnuncio(item, retomada.texto);
        }
      }
    }

    // ── CHECKPOINT 4: o "Avise-me" ──
    if (pendenciaDeAvisoRef.current) {
      pendenciaDeAvisoRef.current = false;
      void handleAviseMe();
    }
  }, [sessao]);

  const handleSendMessage = (matchId: string, text: string, proposalPrice?: number) => {
    const currentMatch = backgroundMatches.find((m) => m.id === matchId) || activeChatMatch;
    if (!currentMatch) return;

    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      matchId,
      senderName: 'Você',
      senderIntent: 'buy',
      text: text || `Proposta formal de R$ ${proposalPrice?.toLocaleString('pt-BR')}`,
      timestamp: 'Agora',
      proposalPrice,
      proposalStatus: proposalPrice ? 'pending' : undefined
    };

    setMessages((prev) => [...prev, newMessage]);
  };

  const handleAcceptProposal = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, proposalStatus: 'accepted' } : m))
    );
  };

  // Contagem por categoria nos chips
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const chip of CATEGORY_CHIPS) {
      counts[chip.id] = listingsCombinados.filter((item) => isItemInCategory(item, chip.id)).length;
    }
    return counts;
  }, [listingsCombinados]);

  // Itens filtrados pela categoria selecionada (Isolamento total por categoria)
  const categoryListings = useMemo(() => {
    if (!selectedCategory || selectedCategory === 'all') {
      return listingsCombinados;
    }
    return listingsCombinados.filter((item) => isItemInCategory(item, selectedCategory));
  }, [listingsCombinados, selectedCategory]);

  // Itens finais para exibição (Categoria + Intenção + Busca + Geografia [📍 Só SC | 🇧🇷 Brasil todo | 📍 Perto de mim])
  /**
   * CHECKPOINT 2 — o estado da vitrine vazia.
   *
   * "Não tem anúncio" e "não deu para carregar" são coisas diferentes.
   * A pessoa precisa saber qual das duas aconteceu: quando o Supabase
   * cai, mostrar "nenhum anúncio" faz ela concluir que o app está
   * vazio — e ela vai embora.
   */
  const estadoVazio = estadoDaVitrineVazia({
    carregando: backend.carregando,
    erroLeitura: backend.erroLeitura,
  });

  const filteredListings = useMemo(() => {
    // mini-1.2c: se a pessoa veio da ficha de busca, os filtros que ela
    // escolheu prevalencecem. A categoria da ficha vence a categoria que
    // estava na Home — o Dono pediu isso explicitamente.
    if (filtrosDaFicha) {
      const filtrados = aplicarFiltro(
        listingsCombinados as unknown as Parameters<typeof aplicarFiltro>[0],
        filtrosDaFicha,
        {
          casarCategoria: (item, categoria) =>
            isItemInCategory(item as unknown as ListingItem, categoria),
          casarTermo: (termo, item) => termoCasaNoAnuncio(termo, item),
        }
      );
      return (filtrados as unknown as ListingItem[]).map((item) => ({
        ...item,
        distanceKm: distanciaDaCidade(item.locationCity),
      }));
    }

    // O TERMO (a busca conversacional).
    // O motor devolve o conjunto de anúncios que casam com a FRASE
    // — ou com os pedaços dela ("Escavadeira 20 toneladas" acha a
    // escavadeira de 20 t). O conjunto é montado sobre o catálogo
    // INTEIRO, igual ao que o motor usou na hora da busca: é assim
    // que a contagem da escada regional e a tela contam as mesmas
    // coisas.
    const idsDoTermo = searchQuery.trim()
      ? new Set(anunciosDoTermo(listingsCombinados, searchQuery).map((item) => item.id))
      : null;

    const filtrados = categoryListings
      .filter((item) => {
        // O ANÚNCIO ATIVO (correção da auditoria): o que está
        // encerrado ou pausado não aparece na vitrine — e a contagem
        // da escada regional também não conta com ele.
        if (!estaAtivo(item)) return false;

        if (intentFilter !== 'all' && item.intent !== intentFilter) return false;

        // A REGIÃO DA PESSOA (regra nova): enquanto a busca está
        // valendo, quem manda é o alcance regional — a região dela
        // primeiro, os vizinhos depois, e o Brasil todo por último.
        // Anúncio sem UF identificável NÃO passa nos degraus
        // restritos: ele não é da região nem dos vizinhos.
        if (!passaNoEscopoRegional(item, escopoRegional)) return false;

        if (!escopoRegional && geoScopeFilter === 'so_sc') {
          // FILTRO DE GEOGRAFIA DO TOPO (PONTO 5):
          const st = (item.locationState || '').trim().toUpperCase();
          if (st !== 'SC' && !item.locationCity.toUpperCase().includes('/SC')) {
            return false;
          }
        }

        // mini-1.2: o filtro da tela de resultados usa a MESMA função
        // que a ficha usa para conferir o que gravou (`termoCasaNoAnuncio`).
        // Antes eram dois `includes` independentes — e este nem olhava
        // `model`, então uma busca por modelo não encontrava nada.
        if (
          searchQuery.trim() &&
          !termoCasaNoAnuncio(searchQuery, item) &&
          !(idsDoTermo && idsDoTermo.has(item.id))
        ) {
          return false;
        }
        return true;
      })
      .map((item) => ({
        ...item,
        distanceKm: distanciaDaCidade(item.locationCity)
      }));

    // A ORDEM: região primeiro, vizinhos depois, o resto por último.
    return ordenarPorProximidade(filtrados, escopoRegional);
  }, [categoryListings, intentFilter, searchQuery, geoScopeFilter, filtrosDaFicha, listingsCombinados, escopoRegional]);

  // Informações do Card Preto "Painel do Vendedor" dinâmicas por categoria
  const activeChipConfig = CATEGORY_CHIPS.find((c) => c.id === selectedCategory) || CATEGORY_CHIPS[0];

  const sellerPanelInfo = useMemo(() => {
    switch (selectedCategory) {
      case 'caminhao':
      case 'caminhoes':
        return {
          title: '🔥 7 compradores se encaixam no que você vende',
          subtitle: 'Compatibilidade de filtro ativo (produto + faixa de valor + região SP/PR/MT). Não é garantia de venda: são procuras cadastradas com critérios compatíveis.',
          count: 7,
          leads: pretendentes.filter((p) => p.id.startsWith('lead-cam'))
        };
      case 'agricola':
      case 'agro':
        return {
          title: '🔥 5 compradores se encaixam no que você vende',
          subtitle: 'Compatibilidade de filtro ativo (produto + faixa de valor + região MT/GO/PR). Não é garantia de venda: são procuras cadastradas com critérios compatíveis.',
          count: 5,
          leads: pretendentes.filter((p) => p.id.startsWith('lead-ag'))
        };
      case 'implementos':
      case 'implementos_rodoviarios':
        return {
          title: '🔥 4 compradores se encaixam no que você vende',
          subtitle: 'Compatibilidade de filtro ativo (tipo de carreta + faixa de valor + região). Não é garantia de venda: são procuras cadastradas com critérios compatíveis.',
          count: 4,
          leads: pretendentes.filter((p) => p.id.startsWith('lead-imp'))
        };
      case 'linha_amarela':
      case 'maquinas':
      default:
        return {
          title: '🔥 4 compradores se encaixam no que você vende',
          subtitle: 'Compatibilidade de filtro ativo (modelo + faixa de valor + região SP/MG). Não é garantia de venda: são procuras cadastradas com critérios compatíveis.',
          count: 4,
          leads: pretendentes.filter((p) => p.id.startsWith('lead-la'))
        };
    }
  }, [selectedCategory, pretendentes]);

  // Função para gerar o label exato estilo Tinder: "1 de X - TRATOR...", "1 de X - SCANIA...", etc.
  const getTinderCardLabel = (item: ListingItem, index: number, total: number) => {
    const title = (item.title || '').toUpperCase();
    const sub = (item.subcategoryType || '').toUpperCase();
    const brand = (item.brand || '').toUpperCase();

    let tag = 'MÁQUINA';
    if (sub.includes('ESCAVADEIRA') || title.includes('ESCAVADEIRA')) {
      tag = 'ESCAVADEIRA';
    } else if (sub.includes('RETROESCAVADEIRA') || title.includes('RETROESCAVADEIRA') || title.includes('3CX')) {
      tag = 'RETROESCAVADEIRA JCB 3CX';
    } else if (sub.includes('PÁ CARREGADEIRA') || sub.includes('PA CARREGADEIRA') || title.includes('CARREGADEIRA')) {
      tag = 'PÁ CARREGADEIRA';
    } else if (sub.includes('TRATOR DE ESTEIRA') || title.includes('TRATOR DE ESTEIRA')) {
      tag = 'TRATOR DE ESTEIRA';
    } else if (sub.includes('TRATOR') || title.includes('TRATOR')) {
      tag = 'TRATOR';
    } else if (sub.includes('COLHEITADEIRA') || title.includes('COLHEITADEIRA')) {
      tag = 'COLHEITADEIRA';
    } else if (sub.includes('PULVERIZADOR') || title.includes('PULVERIZADOR') || sub.includes('IMPLEMENTO')) {
      tag = 'IMPLEMENTOS AGRÍCOLAS';
    } else if (title.includes('SCANIA') || brand.includes('SCANIA')) {
      tag = 'SCANIA';
    } else if (title.includes('VOLVO') || brand.includes('VOLVO')) {
      tag = 'VOLVO FH 540';
    } else if (sub.includes('TRUCK') || title.includes('TRUCK')) {
      tag = 'TRUCK 6X2';
    } else if (sub.includes('CAVALO') || title.includes('CAVALO')) {
      tag = 'CAVALO MECÂNICO';
    } else if (sub.includes('BASCULANTE') || title.includes('BASCULANTE')) {
      tag = 'BASCULANTE';
    } else if (sub.includes('GRANELEIRO') || title.includes('GRANELEIRO')) {
      tag = 'GRANELEIRO';
    } else if (sub.includes('BITREM') || title.includes('BITREM')) {
      tag = 'BITREM';
    } else {
      tag = sub || item.category.toUpperCase();
    }

    return `${index + 1} de ${total} - ${tag}`;
  };

  // Função para navegar até o próximo card estilo Tinder vertical
  const handleScrollToNextCard = (index: number) => {
    const nextIndex = index + 1;
    if (nextIndex < filteredListings.length) {
      const targetElement = document.getElementById(`card-slot-${nextIndex}`);
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  };

  // Alternar favorito
  const toggleFavorite = (itemId: string) => {
    setFavorites((prev) => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  /* ════════════════════════════════════════════════════════════════════
     A BUSCA DA HOME (Fase 1 — Busca Conversacional)

     A pessoa escreve na caixa e confirma com Enter ou no botão de
     enviar. A partir daí a tela rola até o feed, que já está filtrado.

     REGRAS

     1. O termo vai para `searchQuery` — o mesmo estado que a barra do
        topo usa. A vitrine filtra com o motor conversacional
        (`anunciosDoTermo`), que é TEXTUAL: a frase inteira, ou os
        pedaços dela ("Escavadeira 20 toneladas" acha a escavadeira
        de 20 t). Sem IA, sem endpoint novo.

     2. A ficha do comprador (filtrosDaFicha) é DESLIGADA quando uma
        busca nova é digitada: um pedido novo substitui o pedido
        anterior. Sem isso, a busca da pessoa seria ignorada.

     3. A REGIÃO DO COMPRADOR MANDA. A busca começa na UF da pessoa
        (o perfil logado, a procura que ela já registrou, ou o hub
        do EuQuero). Se a região não tem anúncio suficiente, a busca
        sobe para os estados VIZINHOS e, se ainda assim não dá, para
        o BRASIL TODO — sempre avisando a pessoa. A ordem da vitrine
        acompanha: região primeiro, vizinhos depois, o resto por
        último.

     4. A busca NUNCA esconde resultado. Se o termo não casa com nada
        na categoria que está valendo, a categoria abre para todas
        (em vez de devolver uma tela vazia sem explicação).
     ════════════════════════════════════════════════════════════════════ */
  const handleBuscaPrincipal = (termo: string) => {
    const limpo = (termo ?? '').trim();
    setSearchQuery(limpo);

    // Um pedido novo desliga a ficha do comprador — e o filtro de
    // intenção que ela tinha imposto junto (ela nasce em "À Venda").
    if (filtrosDaFicha) {
      setFiltrosDaFicha(null);
      setIntentFilter('all');
    }

    if (!limpo) {
      // Busca vazia: a pessoa limpou a caixa. O alcance regional
      // (que era da busca) sai junto.
      setEscopoRegional(null);
      setGeoScopeFilter('so_sc');
      window.requestAnimationFrame(() => {
        document.getElementById('feed-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return;
    }

    // O que a FRASE acha no catálogo inteiro — sem categoria, sem
    // geografia. É com este conjunto que a região é contada.
    const porTermo = anunciosDoTermo(listingsCombinados, limpo);

    // A categoria não pode esconder o resultado da busca: se nenhum
    // anúncio do termo é da categoria que está valendo, a categoria
    // abre para todas.
    const temNaCategoria = porTermo.some((item) => isItemInCategory(item, selectedCategory));
    const categoriaEfetiva = selectedCategory === 'all' || temNaCategoria ? selectedCategory : 'all';
    if (categoriaEfetiva !== selectedCategory) {
      setSelectedCategory('all');
    }

    // A CONTAGEM DA ESCADA (correção da auditoria).
    //
    // A escada precisa contar SÓ o que vai aparecer na vitrine. Por
    // isso a contagem passa pelo MESMO filtro da tela — ativo,
    // intenção vigente e categoria efetiva — em vez de contar o
    // catálogo cru. Sem isso, três anúncios de "procura" (intent
    // 'buy') ou três anúncios já encerrados (status 'closed') faziam
    // a busca achar que a região tinha resultado suficiente e parar
    // ali, mostrando uma tela vazia para quem queria comprar.
    const candidatos = anunciosDaVitrine(porTermo, {
      categoria: categoriaEfetiva,
      intencao: intentFilter,
    });

    // A REGIÃO DA PESSOA: o perfil logado, a procura que ela já
    // registrou, ou o hub do EuQuero (SC).
    const ufDoComprador = resolverUfDoComprador({
      ufDoPerfil: sessao?.state,
      cidadeDaProcura: compradorSalvo?.cidade,
    });
    const cidadeDoComprador = resolverCidadeDoComprador(compradorSalvo?.cidade);

    // A escada: região → vizinhos → Brasil todo.
    const escopo = decidirEscopoRegional({
      uf: ufDoComprador,
      cidade: cidadeDoComprador,
      anuncios: candidatos,
    });
    setEscopoRegional(escopo);

    // O controle de geografia do topo ("Só SC") é do dono do app. A
    // busca da Home fala com o alcance REGIONAL da pessoa, então o
    // controle antigo sai do caminho enquanto o alcance está valendo.
    if (escopo.nivel === 'brasil') {
      setGeoScopeFilter('brasil_todo');
    }

    // A pessoa pediu uma busca: ela vai para o resultado.
    window.requestAnimationFrame(() => {
      document.getElementById('feed-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  /**
   * Os 4 segmentos da Home aplicam o MESMO filtro do carrossel de
   * chips — `setSelectedCategory` — e levam a pessoa até o feed.
   */
  const handleEscolherCategoria = (categoryId: string) => {
    setSelectedCategory(categoryId);
    window.requestAnimationFrame(() => {
      document.getElementById('feed-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // A página de redefinição sai antes de qualquer interface. Todos os
  // hooks acima já rodaram — o early-return fica aqui, depois deles, e
  // não antes, para não quebrar a ordem de execução.
  if (EhPaginaDeRedefinicao()) {
    return <TelaRedefinirSenha />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-slate-900 selection:bg-orange-100 selection:text-orange-950 font-sans">
      
      {/* NATIVE PUSH NOTIFICATION SIMULATOR (TOP OF THE PHONE) */}
      <PushNotificationBanner
        alert={activePushAlert}
        onDismiss={() => setActivePushAlert(null)}
        onOpenItem={(item) => setSelectedItemForDetail(item)}
      />

      {/* TOP HEADER: Logo "Eu Quero", Search, Bell & Chat + Banner com Contador de Compradores Ativos */}
      <Header
        onOpenNotifications={() => setIsNotificationDrawerOpen(true)}
        unreadAlertsCount={alertsHistory.length}
        onOpenConversations={() => setCurrentView(currentView === 'home' ? 'chat' : 'home')}
        unreadMessagesCount={messages.length}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onOpenPretendentes={() => setIsPretendentesOpen(true)}
        onOpenMeusAnuncios={navigateToMeusAnuncios}
        onOpenMensagens={() => setPainelMensagensAberto(true)}
        mensagensRecebidasCount={contadorMensagens}
        sessao={sessao}
        onAbrirAuth={() => setAuthAberto(true)}
        onSair={handleSair}
        pretendentesCount={sellerPanelInfo.count}
        activeBuyersStats={activeBuyersStats}
        onSelectBuyersTicker={() => {
          setIntentFilter('buy');
          document.getElementById('feed-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        onSelectYoutubeTicker={() => {
          setSelectedCategory('linha_amarela');
          document.getElementById('feed-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        /* Os dois fluxos que saíram do centro da tela continuam vivos —
           agora no menu do topo, que é onde uma ação secundária mora. */
        onOpenComprar={() => handleOpenWizard('buy')}
        onOpenVender={() => handleOpenWizard('sell')}
      />

      {/* NOTIFICATION DRAWER */}
      <NotificationDrawer
        isOpen={isNotificationDrawerOpen}
        onClose={() => setIsNotificationDrawerOpen(false)}
        alerts={alertsHistory}
        onSelectItem={(item) => setSelectedItemForDetail(sanitizePublicProduct(item))}
        onClearAlerts={() => setAlertsHistory([])}
        onStartChat={(item) => handleStartChatForItem(item)}
      />

      {/* ══════════════════════════════════════════════════════════
          AVISO DO BACKEND

          O que deu errado com o banco: a foto que nao subiu, a
          gravacao que nao confirmou, a mensagem que a politica
          barrou. Aparece aqui porque o app nao pode engolir isso e
          fingir que deu tudo certo — a pessoa precisa saber que o
          anuncio dela ficou sem foto.
          ══════════════════════════════════════════════════════════ */}
      {backend.erro && (
        <div className="mx-auto max-w-3xl px-4 pt-3">
          <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 leading-relaxed flex-1">
              {backend.erro}
            </p>
            <button
              type="button"
              onClick={() => backend.setBackendErro(null)}
              className="text-amber-500 hover:text-amber-800 transition-colors shrink-0"
              aria-label="Fechar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MAIN VIEW CONTENT */}
      {currentView === 'home' ? (
        <main className="flex-1 pb-20">
          {/* 1. A ENTRADA DE BUSCA: a pergunta, a caixa grande e os 4 segmentos.
                 Os dois cartões gigantes "Quero Comprar"/"Quero Vender" saíram
                 do centro da tela — viraram ações do menu do topo. */}
          <Hero
            searchQuery={searchQuery}
            onSearch={handleBuscaPrincipal}
            selectedCategory={selectedCategory}
            onSelectCategory={handleEscolherCategoria}
            categoryCounts={categoryCounts}
          />

          {/* 2. OS 4 CHIPS DE FILTRO NO TOPO DA LISTA (SEMPRE VISÍVEIS NO TOPO AO ROLAR) */}
          <section className="sticky top-16 z-30 bg-white/95 backdrop-blur-md border-y border-slate-200 shadow-xs py-2 sm:py-2.5">
            <div className="max-w-7xl mx-auto px-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-orange-500" />
                  <span>Escolha o Segmento (Feed Tinder Isolado):</span>
                </span>
                
                {/* Opção para alternar / ver todos */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory(selectedCategory === 'all' ? 'linha_amarela' : 'all');
                    document.getElementById('feed-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {selectedCategory === 'all' ? '✓ Vendo Todas as Categorias' : 'Ver Todos (14)'}
                </button>
              </div>

              {/* Componente dos 4 Chips */}
              <CategoryCarousel
                selectedCategory={selectedCategory}
                onSelectCategory={(catId) => {
                  setSelectedCategory(catId);
                  const feedElem = document.getElementById('feed-container');
                  if (feedElem) {
                    feedElem.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                categoryCounts={categoryCounts}
              />
            </div>
          </section>

          {/* Âncora de rolagem para o início do feed */}
          <div id="feed-container" className="h-2" />

          {/* 3. FEED DE ANÚNCIOS ESTILO TINDER VERTICAL */}
          <section className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 pb-12">
            {/* Header com Contadores: Todos (14) / À Venda (8) / Compradores (6) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xl sm:text-2xl" role="img" aria-label="ícone da categoria">
                    {selectedCategory === 'all' ? '🌐' : activeChipConfig.emoji}
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black font-display text-slate-900 tracking-tight">
                    {selectedCategory === 'all'
                      ? 'Todas as Categorias Integradas'
                      : `${activeChipConfig.name}`}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {filteredListings.length > 0
                    ? `Mostrando: 1 de ${filteredListings.length} - ${getTinderCardLabel(filteredListings[0], 0, filteredListings.length).split(' - ')[1] || activeChipConfig.name}`
                    : 'Nenhum ativo nesta categoria.'}
                </p>
              </div>

              {/* Segmented control: Todos / À Venda / Compradores */}
              <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl w-fit shrink-0">
                <button
                  type="button"
                  onClick={() => setIntentFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    intentFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todos ({categoryListings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setIntentFilter('sell')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    intentFilter === 'sell'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  À Venda ({categoryListings.filter((i) => i.intent === 'sell').length})
                </button>
                <button
                  type="button"
                  onClick={() => setIntentFilter('buy')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    intentFilter === 'buy'
                      ? 'bg-[#00A86B] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Compradores ({categoryListings.filter((i) => i.intent === 'buy').length})
                </button>
              </div>
            </div>

            {/* FILTROS GEOGRÁFICOS DO TOPO (PONTO 5 DO PROMPT): [ 📍 Só SC | 🇧🇷 Brasil todo | 📍 Perto de mim ] */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">
                  Alcance Geográfico:
                </span>
                <button
                  type="button"
                  onClick={() => setGeoScopeFilter('so_sc')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${
                    geoScopeFilter === 'so_sc'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>📍 Só SC</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGeoScopeFilter('brasil_todo')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${
                    geoScopeFilter === 'brasil_todo'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>🇧🇷 Brasil todo</span>
                </button>

                <button
                  type="button"
                  onClick={() => setGeoScopeFilter('perto_de_mim')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${
                    geoScopeFilter === 'perto_de_mim'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>📍 Perto de mim (SC 30km)</span>
                </button>
              </div>

              {/* Botões: Admin AdMob + Oficial Anti-Bloqueio WhatsApp */}
              <div className="flex items-center gap-2 flex-wrap">
                <AdMobAdminBadge 
                  activeBuyersCount={totalCompradoresMostrado}
                  onOpenDetails={() => setIsAdMobMetricsOpen(true)}
                />

                <button
                  type="button"
                  onClick={() => {
                    setAntiBloqueioItem(listings.find((it) => it.intent === 'sell') || null);
                    setIsAntiBloqueioOpen(true);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-[#FF6B00] text-white text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95"
                >
                  <span>🛡️ Anti-Bloqueio WhatsApp</span>
                </button>
              </div>
            </div>

            {/* AVISO DA EXPANSÃO DA BUSCA (regra de negócio da Tarefa 1.3)
                A busca começa na região da pessoa. Quando ela sobe um
                degrau (vizinhos) ou dois (Brasil todo), a vitrine avisa
                — e o motivo fica visível, não escondido. */}
            {avisoDoEscopo(escopoRegional) && (
              <div className="mb-4 flex items-start gap-3 rounded-2xl bg-orange-50 border border-orange-200 px-4 py-3 shadow-2xs">
                <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-black text-orange-950 leading-snug">
                    {avisoDoEscopo(escopoRegional)}
                  </p>
                  <p className="text-[11px] text-orange-800/90 mt-0.5 leading-relaxed">
                    A busca começa na sua região. Se há poucos anúncios, ela abre para os estados vizinhos
                    e, por último, para o Brasil todo.
                  </p>
                </div>
              </div>
            )}

            {/* CHECKPOINT 3 — o aviso regional é DINÂMICO.
                Antes, este texto era chumbado: "Não achamos em
                Araquari/SC, mas achamos 3 em Joinville/SC (30km de
                você)". O número, a cidade e a distância eram fixos —
                e a pessoa via um aviso sobre uma região que não era a
                dela.

                Agora ele sai do motor: o número é o que a busca
                achou, a cidade é a da pessoa, e a distância someu
                (30km de quem?).

                O motor (buscaConversacional.ts) NÃO foi tocado — a
                formatação do texto mora em avisoRegional.ts, ao lado. */}
            {avisoRegionalMostra(escopoRegional) && (
              <div className="mb-5 p-3.5 bg-emerald-50 border-2 border-emerald-400 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-emerald-950 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#00875A] text-white flex items-center justify-center font-bold text-sm shrink-0">
                    📍
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-emerald-950">
                      {tituloDoAvisoRegional(escopoRegional)}
                    </h4>
                    <p className="text-[11px] text-emerald-800">
                      {detalheDoAvisoRegional(escopoRegional)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGeoScopeFilter('so_sc');
                    // Sem cidade, o botão só restringe a geografia:
                    // escrever a UF como termo transformaria o
                    // filtro de estado em busca textual, e a pessoa
                    // perderia o que digitou.
                    const termo = termoDoBotaoRegional(escopoRegional);
                    if (termo) setSearchQuery(termo);
                    window.requestAnimationFrame(() => {
                      document
                        .getElementById('feed-container')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs shrink-0 cursor-pointer transition-all active:scale-95"
                >
                  {rotuloDoBotaoRegional(escopoRegional)}
                </button>
              </div>
            )}

            {/* CARD PRETO: PAINEL DO VENDEDOR (APARECE FIXO APENAS NA ABA "À VENDA / VENDER", NUNCA NO FEED TINDER GERAL) */}
            {intentFilter === 'sell' && (
              <div 
                onClick={() => setIsPretendentesOpen(true)}
                className="cursor-pointer mb-8 p-5 sm:p-6 rounded-[24px] bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white border-2 border-orange-500/40 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-all hover:border-orange-500 hover:shadow-orange-500/20 active:scale-[0.99]"
              >
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-[#FF6B00]/20 flex items-center justify-center shrink-0 border border-orange-500/40 shadow-inner">
                    <Flame className="w-7 h-7 text-[#FF6B00] fill-[#FF6B00] animate-pulse" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] font-black uppercase text-amber-400 bg-amber-400/20 px-2 py-0.5 rounded-full border border-amber-400/30">
                        Compatibilidade de Filtro
                      </span>
                      <span className="text-xs text-orange-400 font-bold">
                        {sellerPanelInfo.count} Procuras Ativas Compatíveis
                      </span>
                    </div>
                    {/* TÍTULO DINÂMICO HONESTO: Ex: "7 compradores se encaixam no que você vende" */}
                    <h4 className="text-lg sm:text-xl font-black text-white tracking-tight">
                      {sellerPanelInfo.title}
                    </h4>
                    <p className="text-xs text-slate-300 mt-1 max-w-md">
                      {sellerPanelInfo.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleOpenWizard('sell')}
                    className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-black text-xs sm:text-sm shadow-md transition-all cursor-pointer active:scale-95"
                  >
                    Anunciar Meu Ativo
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPretendentesOpen(true)}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FF6B00] to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-black text-xs sm:text-sm shadow-lg shadow-orange-500/25 flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-transform active:scale-95"
                  >
                    <Flame className="w-4 h-4 fill-white" />
                    <span>Ver Procuras Compatíveis</span>
                  </button>
                </div>
              </div>
            )}

            {/* BANNER ELOMATCH ATIVO (QUANDO O COMPRADOR ESTÁ CADASTRADO) */}
            {compradorSalvo && (
              <div className="mb-6 p-4 sm:p-5 rounded-[22px] bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border-2 border-emerald-400 text-slate-900 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in duration-300">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#00875A] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Sparkles className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span className="text-[10px] font-black uppercase text-emerald-900 bg-emerald-200 px-2 py-0.5 rounded-full">
                        Seu Pedido de Compra Registrado (100% Grátis)
                      </span>
                      <span className="text-xs font-bold text-emerald-800">
                        ● EloMatch Ativo
                      </span>
                    </div>
                    <h4 className="text-sm sm:text-base font-black text-emerald-950">
                      Olá, {compradorSalvo.nome}! Encontramos máquinas compatíveis com seu pedido de {compradorSalvo.maquina}.
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Orçamento: <strong>R$ {typeof compradorSalvo.valor === 'number' ? compradorSalvo.valor.toLocaleString('pt-BR') : compradorSalvo.valor}</strong> · Cidade: {compradorSalvo.cidade} · O vídeo da máquina abaixo está liberado direto para você!
                    </p>
                  </div>
                </div>

                {/* CHECKPOINT 1: era um <a href="wa.me/..."> — abria o
                    WhatsApp sem olhar o login. Agora é um botão que
                    passa pela trava e retoma a ação depois do login. */}
                <button
                  type="button"
                  onClick={handleWhatsAppDoBanner}
                  className="px-4 py-3 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white font-black text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 shrink-0 transition-transform active:scale-95 cursor-pointer text-center"
                >
                  <MessageSquare className="w-4 h-4 fill-white" />
                  <span>Falar com Vendedor</span>
                </button>
              </div>
            )}

            {/* FEED VERTICAL ESTILO PERFIL DE NAMORO (TINDER) - UM EM CIMA DO OUTRO DA MESMA CATEGORIA */}
            {filteredListings.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-[24px] border border-slate-200 shadow-xs max-w-xl mx-auto">
                {/* mini-1.2c: quando a pessoa veio da ficha, o texto diz
                    o que aconteceu com a busca dela e o que destrava.
                    Sem a ficha, segue a mensagem geral de sempre. */}
                {/* CHECKPOINT 2: "não tem anúncio" e "não deu para
                    carregar" são coisas diferentes. A pessoa precisa
                    saber qual das duas aconteceu — senão, quando o
                    Supabase cai, ela conclui que o app está vazio. */}
                {estadoVazio.tipo === 'carregando' ? (
                  <p className="font-bold text-slate-800 text-base">
                    Carregando anúncios…
                  </p>
                ) : estadoVazio.tipo === 'erro' ? (
                  <>
                    <p className="font-bold text-slate-800 text-base">
                      {TEXTO_ERRO_AO_CARREGAR}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {TEXTO_ERRO_AO_CARREGAR_DETALHE}
                    </p>
                    <div className="mt-4 flex justify-center">
                      <button
                        type="button"
                        onClick={() => backend.recarregar()}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 text-white font-bold text-xs cursor-pointer shadow-sm hover:bg-slate-700"
                      >
                        Tentar de novo
                      </button>
                    </div>
                  </>
                ) : filtrosDaFicha ? (
                  <>
                    <p className="font-bold text-slate-800 text-base">
                      {TEXTO_SEM_RESULTADO}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {dicaDoEmptyState(filtrosDaFicha)}
                    </p>
                    <div className="mt-4 flex justify-center gap-2 flex-wrap">
                      {/* "só do meu estado" travou tudo → oferecer Brasil */}
                      {filtrosDaFicha.escopoGeo === 'so_sc' && (
                        <button
                          onClick={() => {
                            setFiltrosDaFicha({
                              ...filtrosDaFicha,
                              escopoGeo: 'brasil_todo' as const,
                              ufAlvo: null,
                            });
                            setGeoScopeFilter('brasil_todo');
                          }}
                          className="px-4 py-2.5 rounded-xl bg-[#FF6B00] text-white font-bold text-xs cursor-pointer shadow-sm hover:bg-orange-600"
                        >
                          Ver todo o Brasil
                        </button>
                      )}
                      {/* mini-1.2e: o botão de afrouxar aparece
                          quando QUALQUER um dos três filtros está
                          ativo, e o rótulo diz exatamente quais vão
                          sair. A lógica mora no serviço
                          (calcularAfrouxamento) para poder ser
                          testada — cada combinação de filtros ativos
                          precisa produzir o rótulo certo e remover
                          SÓ aquilo.

                          O bug anterior: a condição exigia
                          `orcamentoMax` E outro filtro, então "só
                          ano" e "só horas" não mostravam o botão. */}
                      {calcularAfrouxamento(filtrosDaFicha) && (
                        <button
                          onClick={() => {
                            const r = calcularAfrouxamento(filtrosDaFicha);
                            if (r) setFiltrosDaFicha(r.filtros);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-slate-700 text-white font-bold text-xs cursor-pointer shadow-sm hover:bg-slate-800"
                        >
                          {calcularAfrouxamento(filtrosDaFicha)!.rotulo}
                        </button>
                      )}
                      {/* CHECKPOINT 4 — o "Avise-me".
                          Antes este botão não existia: a pessoa fazia a
                          busca, não achava nada, e a procura dela não
                          ficava registrada em lugar nenhum.

                          Ele grava pelo `handleCreateBuyerListing`, que
                          respeita o RLS. E não grava duas vezes: o ref
                          barra o toque enquanto o primeiro está no ar, e
                          a comparação com as demandas existentes barra
                          o toque seguinte. */}
                      <button
                        type="button"
                        onClick={handleAviseMe}
                        disabled={avisoEmCurso}
                        className="px-4 py-2.5 rounded-xl bg-[#FF6B00] text-white font-bold text-xs cursor-pointer shadow-sm hover:bg-orange-600 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {avisoEmCurso ? 'Avissando…' : 'Avise-me quando chegar'}
                      </button>
                      <button
                        onClick={() => {
                          setFiltrosDaFicha(null);
                          setSearchQuery('');
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#00A86B] text-white font-bold text-xs cursor-pointer shadow-sm hover:bg-emerald-600"
                      >
                        Ver todas as máquinas
                      </button>
                    </div>
                    {avisoDoAviseMe && (
                      <p className="mt-3 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                        {avisoDoAviseMe}
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="font-bold text-slate-800 text-base">
                      {TEXTO_NENHUM_ANUNCIO}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      Seja o primeiro a publicar sua procura ou colocar seu ativo para vender!
                    </p>
                  </>
                )}
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    onClick={() => handleOpenWizard('buy')}
                    className="px-4 py-2.5 rounded-xl bg-[#00A86B] text-white font-bold text-xs cursor-pointer shadow-sm hover:bg-emerald-600"
                  >
                    Quero Comprar
                  </button>
                  <button
                    onClick={() => handleOpenWizard('sell')}
                    className="px-4 py-2.5 rounded-xl bg-[#0F172A] text-white font-bold text-xs cursor-pointer shadow-sm hover:bg-slate-800"
                  >
                    Quero Vender
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-xl mx-auto space-y-10">
                {filteredListings.map((item, index) => {
                  const isFavorited = !!favorites[item.id];
                  const hasNext = index + 1 < filteredListings.length;

                  return (
                    <article
                      key={item.id}
                      id={`card-slot-${index}`}
                      className="relative scroll-mt-36 transition-all"
                    >
                      {/* BARRA SUPERIOR ESTILO STORY / PERFIL DE NAMORO (TINDER) */}
                      <div className="bg-slate-900 text-white px-4 py-3 rounded-t-[24px] flex items-center justify-between border-b border-slate-800">
                        {/* Barras de progresso estilo Tinder / Stories */}
                        <div className="flex items-center gap-1.5 flex-1 max-w-[120px] sm:max-w-[180px]">
                          {filteredListings.slice(0, 10).map((_, barIdx) => (
                            <div
                              key={barIdx}
                              className={`h-1.5 rounded-full flex-1 transition-all ${
                                barIdx === index
                                  ? item.intent === 'buy'
                                    ? 'bg-[#00A86B]'
                                    : 'bg-[#FF6B00]'
                                  : barIdx < index
                                  ? 'bg-slate-500'
                                  : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>

                        {/* Indicador Numérico Exato: "1 de X - TRATOR...", "1 de X - SCANIA...", etc. */}
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-black tracking-wide text-amber-400 font-mono bg-amber-400/10 px-2.5 py-1 rounded-lg border border-amber-400/25 shadow-xs">
                            {getTinderCardLabel(item, index, filteredListings.length)}
                          </span>
                        </div>
                      </div>

                      {/* CARD OFICIAL DO ATIVO (COM BORDA 24PX, SEM FOTO FALSA NO COMPRO, COM FOTO REAL NO VENDO) */}
                      <div className="shadow-lg rounded-b-[24px] overflow-hidden">
                        <AdCard
                          item={item}
                          onClick={(it) => setSelectedItemForDetail(sanitizePublicProduct(it))}
                          onConnectChat={(it) => handleStartChatForItem(it)}
                          isVideoUnlocked={!!unlockedVideos[item.id]}
                          onUnlockVideo={(it) => setVideoToUnlockModal(it)}
                          onShareAntiBloqueio={(it) => {
                            setAntiBloqueioItem(it);
                            setIsAntiBloqueioOpen(true);
                          }}
                        />
                      </div>

                      {/* BARRA DE AÇÃO ESTILO TINDER (PULAR, PROPOSTA, FAVORITAR) */}
                      <div className="mt-3 flex items-center justify-between gap-3 px-2">
                        <button
                          type="button"
                          onClick={() => toggleFavorite(item.id)}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                            isFavorited
                              ? 'bg-rose-50 border-rose-300 text-rose-600'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isFavorited ? 'fill-rose-500 text-rose-500' : ''}`} />
                          <span>{isFavorited ? 'Salvo' : 'Salvar'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedItemForDetail(sanitizePublicProduct(item))}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer"
                        >
                          <Eye className="w-4 h-4 text-slate-500" />
                          <span>Ver Ficha Técnica</span>
                        </button>

                        {hasNext && (
                          <button
                            type="button"
                            onClick={() => handleScrollToNextCard(index)}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer shadow-xs transition-transform active:scale-95"
                          >
                            <span>Próximo Ativo</span>
                            <ChevronDown className="w-4 h-4 text-orange-400" />
                          </button>
                        )}
                      </div>

                      {/* GUIA VISUAL DE ROLAGEM VERTICAL INFINITA */}
                      {hasNext ? (
                        <div className="py-6 flex flex-col items-center justify-center text-slate-400 select-none">
                          <div className="w-px h-6 bg-gradient-to-b from-slate-300 to-transparent" />
                          <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-slate-400 mt-2 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                            <ChevronDown className="w-3.5 h-3.5 text-orange-500 animate-bounce" />
                            <span>Arraste para cima para ver o próximo da mesma categoria</span>
                          </div>
                        </div>
                      ) : (
                        <div className="py-8 text-center text-slate-400 text-xs font-semibold">
                          <span>✨ Você viu todos os {filteredListings.length} ativos desta categoria.</span>
                        </div>
                      )}

                      {/* BANNER DE PROPAGANDA GOOGLE ADMOB ENTRE OS CARDS (A CADA 4 MÁQUINAS) - APENAS USUÁRIO GRÁTIS */}
                      {!isUserAdFreeState && (index + 1) % 4 === 0 && (
                        <FeedAdMobBanner 
                          bannerIndex={Math.floor(index / 4)}
                          onAdClick={() => {
                            // Registra métricas e atualiza estado
                          }}
                        />
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </main>
      ) : !podeVerTelaPrivada ? (
        /* ───────────────────────────────────────────────────────────────
           CARREGANDO OU SEM SESSÃO — nada privado é renderizado aqui.

           A verificação acontece durante o render, não depois dele: um
           efeito roda tarde demais, porque o quadro em que a tela
           privada já apareceu já foi pintado na tela do navegador.

           Enquanto a sessão não chega, espera. Se não vier, o efeito da
           guarda leva a URL para a raiz. Nos dois casos, o painel — o
           de exemplo ou o de outra pessoa — não aparece.
           ─────────────────────────────────────────────────────────────── */
        <div className="flex-1 flex items-center justify-center py-24">
          <p className="text-sm text-slate-500">Conferindo sua sessão…</p>
        </div>
      ) : currentView === 'editar_anuncio' ? (
        /* TELA /editar-anuncio */
        <main className="flex-1 w-full pb-16">
          <EditListingView
            listingId={editingListingId}
            allListings={listingsMeus}
            onSave={handleSaveEditedListing}
            onDelete={handleDeleteListing}
            onBack={navigateToMeusAnuncios}
            onViewProduct={(it) => {
              setSelectedItemForDetail(it);
              navigateToHome();
            }}
          />
        </main>
      ) : currentView === 'meus_anuncios' ? (
        /* TELA /meus-anuncios ou /painel-vendedor */
        <main className="flex-1 w-full pb-16">
          <MeusAnunciosView
            onBack={navigateToHome}
            onOpenWizard={handleOpenWizard}
            onViewProductDetail={(item) => setSelectedItemForDetail(sanitizePublicProduct(item))}
            onEditListing={(item) => navigateToEditListing(item)}
            onDeleteListing={(item) => handleDeleteListing(item)}
            allListings={listingsMeus}
          />
        </main>
      ) : (
        /* TELA DE MENSAGENS E NEGOCIAÇÕES */
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
          <div className="mb-4 flex items-center justify-between">
            <button
              onClick={navigateToHome}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer transition-all"
            >
              ← Voltar para o Feed Principal
            </button>
          </div>
          <ConversationsView
            matches={backgroundMatches}
            messages={messages}
            onOpenChat={(match) => setActiveChatMatch(match)}
            onOpenWizard={handleOpenWizard}
            onViewProduct={(it) => setSelectedItemForDetail(sanitizePublicProduct(it))}
          />
        </main>
      )}

      {/* TELA DE ENTRAR / CRIAR CONTA (entrega 1) */}
      <TelaAuth
        aberto={authAberto}
        motivo={motivoDoAuth}
        onFechar={() => {
          setAuthAberto(false);
          // O motivo é do pedido atual. Limpar aqui evita que a tela
          // seguinte mostre o aviso do contato sem ser o contato.
          setMotivoDoAuth(undefined);
        }}
        onEntrou={async () => {
          setAuthAberto(false);
          // O motivo era do pedido que abriu a tela. Entrando, ele
          // já cumpriu o papel — e a tela seguinte não deve mostrar
          // o aviso do contato.
          setMotivoDoAuth(undefined);
          const entrou = await lerSessaoAtual();
          setSessao(entrou);

          // ─────────────────────────────────────────────────────────────
          // A guarda grava o destino barrado em `?redirect=`. Sem este
          // passo, a pessoa digitava /meus-anuncios de propósito, era
          // mandada para o login, entrava — e voltava para o feed, sem
          // saber por quê.
          //
          // `destinoAposEntrar` só devolve rota de `ROTAS_PRIVADAS`:
          // o `redirect` vem da URL, e URL é entrada de usuário.
          const destino = destinoAposEntrar(window.location.search);
          if (destino && entrou) {
            window.history.replaceState({}, '', destino.rota + destino.busca);
            setCaminhoAtual(destino.rota);
            if (destino.rota === '/editar-anuncio') {
              // Sem isto, o formulário abriria vazio: o id do anúncio
              // viaja na query, e trocar a view não o recupera.
              setEditingListingId(
                new URLSearchParams(destino.busca).get('id') || ''
              );
              setCurrentView('editar_anuncio');
            } else {
              setCurrentView('meus_anuncios');
            }
          }
        }}
      />

      {/* MODAL DETALHE DO ANÚNCIO / PROCURA PÚBLICA */}
      <ItemDetailModal
        item={selectedItemForDetail}
        onClose={() => {
          setSelectedItemForDetail(null);
          updateProductMetaTags();
        }}
        onOpenChat={(it) => handleStartChatForItem(it)}
        isVideoUnlocked={selectedItemForDetail ? !!unlockedVideos[selectedItemForDetail.id] : false}
        onUnlockVideo={(it) => setVideoToUnlockModal(it)}
        onEdit={(it) => navigateToEditListing(it)}
        onDelete={(it) => handleDeleteListing(it)}
        onTogglePause={(it) => handleTogglePauseListing(it)}
        allListings={listingsCombinados}
        onTenhoEssaMaquina={handleTenhoEssaMaquina}
        onSelectProcura={(it) => setSelectedItemForDetail(sanitizePublicProduct(it))}
      />

      {/* MODAL DE DESBLOQUEIO DE VÍDEO (R$ 19,90) */}
      <VideoUnlockModal
        isOpen={!!videoToUnlockModal}
        onClose={() => setVideoToUnlockModal(null)}
        onUnlockSuccess={() => {
          if (videoToUnlockModal) {
            handleUnlockVideo(videoToUnlockModal.id);
          }
        }}
        itemTitle={videoToUnlockModal?.title}
        itemCity={`${videoToUnlockModal?.locationCity}, ${videoToUnlockModal?.locationState}`}
        videoUrl={videoToUnlockModal?.videoUrl || 'https://youtu.be/Jmsm2SCzn1o'}
        sellerPhone={videoToUnlockModal?.userPhone || '(47) 99620-5669'}
      />

      {/* WIZARD GUIADO PARA QUERO COMPRAR / QUERO VENDER */}
      <WizardModal
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        initialIntent={wizardIntent}
        onSubmitListing={handleCreateListing}
        onSubmitBuyerListing={handleCreateBuyerListing}
        ufPadrao={sessao?.state}
        onVerResultados={() => {
          // mini-1.2f: leva a pessoa até a vitrine. Sem isto, fechar o
          // modal a deixa no TOPO da Home, sem ver os anúncios.
          setTimeout(() => {
            document
              .getElementById('feed-container')
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 60);
        }}
        onViewMatches={() => {}}
      />

      {/* CHAT DIRETO DE NEGOCIAÇÃO */}
      <NegotiationChatModal
        match={activeChatMatch}
        onClose={() => setActiveChatMatch(null)}
        messages={messages}
        onSendMessage={handleSendMessage}
        onAcceptProposal={handleAcceptProposal}
      />

      {/* MENSAGENS RECEBIDAS — o outro lado do contato */}
      <MensagensRecebidas
        aberto={painelMensagensAberto}
        onFechar={() => setPainelMensagensAberto(false)}
        carregar={carregarMensagensRecebidas}
        tituloDoAnuncio={(listingId) => {
          const achado =
            listingsCombinados.find((l) => l.id === listingId) ??
            listingsMeus.find((l) => l.id === listingId);
          return achado?.title ?? 'Anuncio do EuQuero';
        }}
      />

      {/* PAINEL DE PRETENDENTES ESTILO TINDER */}
      <PretendentesTinderPanel
        isOpenAsModal={isPretendentesOpen}
        onCloseModal={() => setIsPretendentesOpen(false)}
        customTitle={`${sellerPanelInfo.count} compradores se encaixam no que você vende`}
        pretendentes={sellerPanelInfo.leads}
        onUnlockLead={handleUnlockLead}
        onOpenChatWithBuyer={(buyerItem) => {
          setIsPretendentesOpen(false);
          if (buyerItem) {
            handleStartChatForItem(buyerItem);
          }
        }}
      />

      {/* MODAL OFICIAL ANTI-BLOQUEIO WHATSAPP (SOLUÇÃO DEFINITIVA) */}
      <AntiBloqueioWhatsAppModal
        isOpen={isAntiBloqueioOpen}
        onClose={() => setIsAntiBloqueioOpen(false)}
        sellerItems={listingsCombinados.filter((it) => it.intent === 'sell')}
        selectedItem={antiBloqueioItem}
        onSimulateInviteBuyer={handleSimulateInviteBuyer}
      />

      {/* MODAL DO PAINEL DO ADMIN MONETIZAÇÃO ADMOB */}
      <AdMobMetricsModal
        isOpen={isAdMobMetricsOpen}
        onClose={() => setIsAdMobMetricsOpen(false)}
        activeBuyersCount={totalCompradoresMostrado}
      />

      {/* AVISO: NENHUMA MÁQUINA COMPATÍVEL AGORA */}
      {buscaSemResultado && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setBuscaSemResultado(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mb-4">
              <SearchX className="w-6 h-6 stroke-[2.2]" />
            </div>

            <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
              Nenhuma máquina compatível agora
            </h3>

            <p className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
              Não encontramos anúncio que combine com essa busca dentro do alcance que você está usando.
            </p>

            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              Máquina usada muda de mão rápido. A maior parte do estoque está em outro estado — vale ampliar o alcance antes de concluir que não tem.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setGeoScopeFilter('brasil_todo');
                  setBuscaSemResultado(false);
                }}
                className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-sm shadow-lg shadow-emerald-700/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Ampliar para o Brasil todo</span>
              </button>

              <button
                type="button"
                onClick={() => setBuscaSemResultado(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <span>Continuar com o alcance atual</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ANÚNCIO DO LINK QUE NÃO EXISTE MAIS */}
      {productNotFound && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setProductNotFound(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
              <SearchX className="w-6 h-6 stroke-[2.2]" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 mb-1.5">Anúncio não encontrado</h3>
            <p className="text-sm text-slate-500 mb-5 leading-relaxed">
              Este anúncio não está disponível. Ele pode ter sido removido pelo
              vendedor ou o link pode estar incompleto.
            </p>

            <button
              type="button"
              onClick={() => {
                setProductNotFound(false);
                navigateToHome();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#00875A] hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              <span>Ver anúncios</span>
            </button>
          </div>
        </div>
      )}

      {/* BANNER FIXO RODAPÉ ESTILO APP DE MÚSICA - APENAS USUÁRIO GRÁTIS */}
      {!isUserAdFreeState && (
        <FixedFooterAdMob
          onUpgradePremium={() => {
            handleOpenWizard('sell');
          }}
        />
      )}

      {/* RODAPÉ */}
      <Footer />

    </div>
  );
}
