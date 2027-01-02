import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_COLORS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
} from '../data/seedData';
import type {
  CartItem,
  CustomerAccount,
  DeliveryStatus,
  FilamentColor,
  NotificationItem,
  NotifyChannel,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductionStatus,
  QuoteRequest,
  QuoteType,
  Review,
  SavedCreation,
  WorkshopSettings,
} from '../types/jeemko';
import type { Lang } from '../i18n/lang';
import { trData } from '../i18n/dynamic';
import { formatFcfa, normalizePhone, nowShortFr } from '../utils/format';
import { COLLECTION, findAnyProduct } from '../data/collection';
import { notificationsCommandes, useCommandes } from './useCommandes';

const STORAGE_KEY = 'jeemko_lab_v2';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface PersistedState {
  /** Commandes sur le serveur : les données d’essai des versions d’avant sont écartées. */
  serveur: 1;
  products: Product[];
  colors: FilamentColor[];
  /** Commandes de ce client, passées ou retrouvées sur cet appareil. Celles de l’atelier ne sont jamais gardées ici. */
  orders: Order[];
  quotes: QuoteRequest[];
  reviews: Review[];
  notifications: NotificationItem[];
  /** Notifications de commandes déjà lues */
  lues: string[];
  settings: WorkshopSettings;
  cart: CartItem[];
  favorites: string[];
  savedCreations: SavedCreation[];
  accounts: CustomerAccount[];
  currentAccountId: string | null;
  darkMode: boolean;
  lang: Lang;
  deliveryDraft: {
    zoneId: string;
    name: string;
    phone: string;
    address: string;
    landmark: string;
    channel: NotifyChannel;
    gift: boolean;
    giftNote: string;
    /** Date souhaitée, AAAA-MM-JJ. Vide : dès que possible. */
    wishDate: string;
  };
  /** Création en attente de validation (écran « Vérifiez votre création ») */
  pendingCreation: Omit<CartItem, 'id'> | null;
  clientNotes: Record<string, string>;
}

function getDefaultState(): PersistedState {
  return {
    serveur: 1,
    products: INITIAL_PRODUCTS,
    colors: INITIAL_COLORS,
    orders: [],
    quotes: [],
    reviews: INITIAL_REVIEWS,
    notifications: INITIAL_NOTIFICATIONS,
    lues: [],
    settings: INITIAL_SETTINGS,
    cart: [],
    favorites: [],
    savedCreations: [],
    accounts: [],
    currentAccountId: null,
    darkMode: false,
    lang: 'fr',
    deliveryDraft: {
      zoneId: 'dakar',
      name: '',
      phone: '',
      address: '',
      landmark: '',
      channel: 'whatsapp',
      gift: false,
      giftNote: '',
      wishDate: '',
    },
    pendingCreation: null,
    clientNotes: {},
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const seedProductById = new Map(INITIAL_PRODUCTS.map((p) => [p.id, p]));
    const parsedProducts = parsed.products || INITIAL_PRODUCTS;
    const hydratedProducts = parsedProducts.map((p) => {
      const seed = seedProductById.get(p.id);
      if (!seed) return p;
      return {
        ...p,
        imageUrl: p.imageUrl || seed.imageUrl,
        packDiscountPercent: p.packDiscountPercent ?? seed.packDiscountPercent,
        packProductIds: p.packProductIds ?? seed.packProductIds,
        compatibleProductIds: p.compatibleProductIds ?? seed.compatibleProductIds,
      };
    });
    if (parsed.serveur !== 1) {
      // Première ouverture depuis le passage au serveur : commandes, devis et comptes d’essai disparaissent.
      const essai = /^(q-dev-\d+|acc-awa|acc-1|acc-2)$/;
      parsed.orders = [];
      parsed.notifications = INITIAL_NOTIFICATIONS;
      parsed.quotes = (parsed.quotes || []).filter((q) => !essai.test(q.id)).map((q) => ({ ...q, orderCode: undefined }));
      parsed.accounts = (parsed.accounts || []).filter((a) => !essai.test(a.id));
      if (parsed.currentAccountId && essai.test(parsed.currentAccountId)) parsed.currentAccountId = null;
      const vieux = parsed as { adminAuthenticated?: unknown; settings?: { adminLogin?: unknown; adminPassword?: unknown } };
      delete vieux.adminAuthenticated;
      delete vieux.settings?.adminLogin;
      delete vieux.settings?.adminPassword;
      parsed.serveur = 1;
    }
    return {
      ...getDefaultState(),
      ...parsed,
      products: hydratedProducts,
      deliveryDraft: { ...getDefaultState().deliveryDraft, ...(parsed.deliveryDraft || {}) },
      settings: {
        ...INITIAL_SETTINGS,
        ...(parsed.settings || {}),
        paymentMethods: {
          ...INITIAL_SETTINGS.paymentMethods,
          ...(parsed.settings?.paymentMethods || {}),
        },
        pricing: {
          ...INITIAL_SETTINGS.pricing,
          ...(parsed.settings?.pricing || {}),
        },
        limits: {
          ...INITIAL_SETTINGS.limits,
          ...(parsed.settings?.limits || {}),
          buildPlate:
            parsed.settings?.limits?.buildPlate === '220 × 220 × 250 mm'
              ? '230 × 230 × 260 mm'
              : parsed.settings?.limits?.buildPlate || INITIAL_SETTINGS.limits.buildPlate,
        },
      },
    };
  } catch {
    return getDefaultState();
  }
}

export interface NewOrderInput {
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  deliveryZoneId: string;
  notifyChannel: NotifyChannel;
  paymentMethod: PaymentMethod;
  sourceQuoteCode?: string;
  gift?: boolean;
  /** Date souhaitée et petit mot, joints à la commande comme premier message. */
  note?: string;
}

interface StoreContextValue extends PersistedState {
  /** null : session de l’atelier en cours de vérification */
  adminSession: boolean | null;
  /** Les commandes de l’atelier sont lues au moins une fois */
  adminReady: boolean;
  adminOffline: boolean;
  reloadOrders: () => void;
  /** Une commande absente de l’appareil est-elle encore en cours de lecture ? */
  orderLookup: 'lecture' | 'panne' | 'fini';
  retryLookup: () => void;
  findOrder: (phone: string, code: string) => Promise<'trouvee' | 'inconnue' | 'bloquee'>;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  setDarkMode: (dark: boolean) => void;
  setLang: (lang: Lang) => void;
  // STL runtime buffer cache (in-memory for current session)
  storeStlBuffer: (id: string, buffer: ArrayBuffer) => void;
  getStlBuffer: (id: string) => ArrayBuffer | undefined;
  // Favorites & saved creations
  toggleFavorite: (productId: string) => void;
  saveCreation: (creation: Omit<SavedCreation, 'id' | 'createdAt'>) => void;
  deleteSavedCreation: (id: string) => void;
  // Cart
  addToCart: (item: Omit<CartItem, 'id'>) => void;
  updateCartQty: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  updateDeliveryDraft: (patch: Partial<PersistedState['deliveryDraft']>) => void;
  // Orders
  /** Enregistre la commande sur le serveur, acompte en attente. Échoue si le serveur ne répond pas. */
  createOrder: (input: NewOrderInput) => Promise<Order>;
  /** Le client dit avoir envoyé l’acompte, ou choisit « cash » : paiement à la livraison. */
  payOrderDeposit: (orderCode: string, method: PaymentMethod) => Promise<Order>;
  advanceOrderWorkflow: (orderCode: string) => void;
  verifyDeposit: (
    orderCode: string,
    payload: { paymentStatus: PaymentStatus; paymentMethod: PaymentMethod },
  ) => void;
  updateOrderStatuses: (
    orderCode: string,
    patch: {
      orderStatus?: OrderStatus;
      paymentStatus?: PaymentStatus;
      productionStatus?: ProductionStatus;
      deliveryStatus?: DeliveryStatus;
      paidAmount?: number;
    },
  ) => void;
  addOrderMessage: (orderCode: string, sender: 'client' | 'atelier', text: string) => Promise<boolean>;
  updateOrderNote: (orderCode: string, note: string) => void;
  updateOrderDueDate: (orderCode: string, dueDate: string) => void;
  archiveOrder: (orderCode: string) => void;
  cancelOrder: (orderCode: string) => void;
  // Quotes
  createQuote: (input: {
    type: QuoteType;
    title: string;
    details: string;
    universe?: QuoteRequest['universe'];
    desiredDeadlineOrBudget?: string;
    customerName: string;
    customerOrg?: string;
    customerPhone: string;
    quantity: number;
    colorId?: string;
    fileName?: string;
    filePreviewDataUrl?: string;
    stlDimensionsMm?: string;
    stlVolumeCm3?: number;
    stlId?: string;
    estimatedGrams?: number;
    estimatedHours?: number;
    calculatedPrice?: number;
  }) => QuoteRequest;
  sendQuoteProposal: (
    quoteCode: string,
    payload: { quotedPrice: number; quotedLeadTime: string; manualPrice: boolean },
  ) => void;
  acceptQuote: (
    quoteCode: string,
    payload: { deliveryZoneId: string; deliveryAddress: string; acceptedBy?: 'client' | 'atelier' },
  ) => Promise<Order | null>;
  refuseQuote: (quoteCode: string, actor?: 'client' | 'atelier') => void;
  setPendingCreation: (c: Omit<CartItem, 'id'> | null) => void;
  updateAccount: (id: string, patch: Partial<CustomerAccount>, silent?: boolean) => void;
  deleteReview: (id: string) => void;
  setClientNote: (key: string, note: string) => void;
  /** Catalogue de l’atelier + collection */
  allProducts: Product[];
  findProduct: (id: string) => Product | undefined;
  // Reviews
  submitReview: (input: { orderCode?: string; author: string; role: string; rating: number; comment: string }) => Promise<boolean>;
  updateReviewStatus: (id: string, status: Review['status']) => void;
  // Catalog & colors
  upsertProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  updateColor: (id: string, patch: Partial<FilamentColor>) => void;
  addColor: (color: FilamentColor) => void;
  // Notifications & Contact
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (audience: 'client' | 'atelier') => void;
  // Accounts & auth
  signInCustomer: (phone: string, pin: string) => CustomerAccount | null;
  registerCustomer: (name: string, phone: string, pin: string, address: string) => CustomerAccount;
  signOutCustomer: () => void;
  signInAdmin: (email: string, password: string) => Promise<'ok' | 'refus' | 'membre'>;
  signOutAdmin: () => void;
  // Settings & reset
  updateSettings: (next: WorkshopSettings) => void;
  resetData: () => void;
  // Helpers
  getColorById: (id: string) => FilamentColor | undefined;
  findOrdersByPhone: (phone: string) => Order[];
  findQuotesByPhone: (phone: string) => QuoteRequest[];
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const stlBuffersRef = useRef<Map<string, ArrayBuffer>>(new Map());
  const langRef = useRef<Lang>(state.lang);
  langRef.current = state.lang;

  // Apply dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  // Apply lang attribute on <html>
  useEffect(() => {
    document.documentElement.lang = state.lang;
  }, [state.lang]);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted environments
    }
  }, [state]);

  // Live cross-tab sync between Client tab & Atelier tab
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as PersistedState;
          setState((prev) => ({
            ...prev,
            ...parsed,
            // Preserve local UI toggles
            darkMode: prev.darkMode,
            lang: prev.lang,
          }));
        } catch {
          // ignore invalid JSON
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-1), { id, text: trData(text, langRef.current), tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const setMiennes = useCallback((fn: (l: Order[]) => Order[]) => {
    setState((prev) => { const orders = fn(prev.orders); return orders === prev.orders ? prev : { ...prev, orders }; });
  }, []);
  const signaler = useCallback((texte: string) => pushToast(texte, 'error'), [pushToast]);
  const srv = useCommandes({ miennes: state.orders, setMiennes, erreur: signaler });
  const { modifier, commander, actions, lireAtelier } = srv;

  const storeStlBuffer = useCallback((id: string, buffer: ArrayBuffer) => {
    stlBuffersRef.current.set(id, buffer);
  }, []);

  const getStlBuffer = useCallback((id: string) => {
    return stlBuffersRef.current.get(id);
  }, []);

  const setDarkMode = useCallback((darkMode: boolean) => {
    setState((prev) => ({ ...prev, darkMode }));
  }, []);

  const setLang = useCallback((lang: Lang) => {
    setState((prev) => ({ ...prev, lang }));
  }, []);

  const toggleFavorite = useCallback(
    (productId: string) => {
      setState((prev) => {
        const exists = prev.favorites.includes(productId);
        const favorites = exists
          ? prev.favorites.filter((id) => id !== productId)
          : [productId, ...prev.favorites];
        return { ...prev, favorites };
      });
      pushToast(state.favorites.includes(productId) ? 'Retiré des favoris' : 'Ajouté aux favoris');
    },
    [pushToast, state.favorites],
  );

  const saveCreation = useCallback(
    (creation: Omit<SavedCreation, 'id' | 'createdAt'>) => {
      const next: SavedCreation = {
        ...creation,
        id: `sav-${Date.now()}`,
        createdAt: nowShortFr(),
      };
      setState((prev) => ({
        ...prev,
        savedCreations: [next, ...prev.savedCreations],
      }));
      pushToast('Création sauvegardée');
    },
    [pushToast],
  );

  const deleteSavedCreation = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedCreations: prev.savedCreations.filter((c) => c.id !== id),
    }));
  }, []);

  const addToCart = useCallback(
    (item: Omit<CartItem, 'id'>) => {
      const next: CartItem = {
        ...item,
        id: `cart-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      setState((prev) => ({ ...prev, cart: [...prev.cart, next] }));
      pushToast('Ajouté au panier');
    },
    [pushToast],
  );

  const updateCartQty = useCallback((id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) => (c.id === id ? { ...c, quantity: Math.max(0, c.quantity + delta) } : c))
        .filter((c) => c.quantity > 0),
    }));
  }, []);

  const removeFromCart = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((c) => c.id !== id),
    }));
  }, []);

  const clearCart = useCallback(() => {
    setState((prev) => ({ ...prev, cart: [] }));
  }, []);

  const updateDeliveryDraft = useCallback((patch: Partial<PersistedState['deliveryDraft']>) => {
    setState((prev) => ({
      ...prev,
      deliveryDraft: { ...prev.deliveryDraft, ...patch },
    }));
  }, []);

  const createOrder = useCallback(
    async (input: NewOrderInput): Promise<Order> => {
      const order = await commander({
        items: input.items,
        nom: input.customerName.trim(),
        tel: input.customerPhone.trim(),
        adresse: input.customerAddress.trim(),
        zone: input.deliveryZoneId,
        canal: input.notifyChannel,
        moyen: input.paymentMethod,
        etat: 'unpaid',
        cadeau: input.gift,
        devis: input.sourceQuoteCode,
        delaiHeures: Math.max(48, ...input.items.map((it) => findAnyProduct(state.products, it.productId)?.leadTimeHours || 48)),
      });
      if (input.note) {
        const envoi = () => actions.message(order.code, input.note!, order.trackingToken);
        await envoi().catch(envoi).catch(() => pushToast('La date et le petit mot ne sont pas partis. Écrivez-les à l’atelier depuis le suivi.', 'error'));
      }
      if (!input.sourceQuoteCode) setState((prev) => ({ ...prev, cart: [], deliveryDraft: { ...prev.deliveryDraft, gift: false, giftNote: '', wishDate: '' } }));
      return order;
    },
    [actions, commander, pushToast, state.products],
  );

  const payOrderDeposit = useCallback((orderCode: string, method: PaymentMethod) => actions.acompte(orderCode, method), [actions]);

  const verifyDeposit = useCallback(
    (orderCode: string, payload: { paymentStatus: PaymentStatus; paymentMethod: PaymentMethod }) => {
      const label = payload.paymentMethod === 'wave' ? 'Wave' : payload.paymentMethod === 'orange_money' ? 'Orange Money' : 'Espèces';
      modifier(orderCode, (o) => {
        const patch: Partial<Order> = { ...payload, depositNotFound: payload.paymentStatus === 'deposit_unpaid' };
        let paidAmount = o.paidAmount;
        const validated = () => { if (!o.timelineDates.validated) patch.timelineDates = { ...o.timelineDates, validated: nowShortFr() }; };
        if (payload.paymentStatus === 'deposit_paid') {
          paidAmount = Math.max(o.paidAmount, o.depositRequired);
          if (o.productionStatus === 'to_validate') patch.productionStatus = 'to_launch';
          validated();
        } else if (payload.paymentStatus === 'paid') {
          paidAmount = o.total;
          validated();
          if (o.deliveryStatus === 'delivered') patch.orderStatus = 'completed';
        } else if (payload.paymentStatus === 'refunded') {
          paidAmount = 0;
          patch.orderStatus = 'cancelled';
        } else if (payload.paymentStatus === 'deposit_unpaid') {
          paidAmount = 0;
        }
        return { ...patch, paidAmount, remainingBalance: Math.max(0, o.total - paidAmount) };
      }, `Paiement mis à jour (${label})`);
    },
    [modifier],
  );

  const updateOrderStatuses = useCallback(
    (
      orderCode: string,
      patch: {
        orderStatus?: OrderStatus;
        paymentStatus?: PaymentStatus;
        productionStatus?: ProductionStatus;
        deliveryStatus?: DeliveryStatus;
        paidAmount?: number;
      },
    ) => {
      modifier(orderCode, (o) => {
        const now = nowShortFr();
        const next: Partial<Order> = { ...patch };
        const timelineDates = { ...o.timelineDates };
        if (patch.productionStatus === 'to_launch' && !timelineDates.validated) timelineDates.validated = now;
        if (patch.productionStatus === 'printing' && !timelineDates.printing) timelineDates.printing = now;
        if (patch.productionStatus === 'quality_check' && !timelineDates.quality_check) timelineDates.quality_check = now;
        if (patch.productionStatus === 'ready' && !timelineDates.ready) {
          timelineDates.ready = now;
          next.isLate = false;
        }
        if (patch.deliveryStatus === 'delivered' && !timelineDates.delivered) {
          timelineDates.delivered = now;
          next.isLate = false;
        }
        if (typeof patch.paidAmount === 'number') next.remainingBalance = Math.max(0, o.total - patch.paidAmount);
        if ((patch.deliveryStatus || o.deliveryStatus) === 'delivered' && (patch.paymentStatus || o.paymentStatus) === 'paid') next.orderStatus = 'completed';
        return { ...next, timelineDates };
      }, 'Statut mis à jour par l’atelier');
      pushToast('Modifications enregistrées');
    },
    [modifier, pushToast],
  );

  const advanceOrderWorkflow = useCallback(
    (orderCode: string) => {
      const order = lireAtelier.current?.get(orderCode)?.commande;
      if (!order) return;
      if (order.paymentStatus === 'to_verify' || (order.paymentStatus === 'deposit_unpaid' && order.depositRequired > 0)) {
        verifyDeposit(orderCode, { paymentStatus: 'deposit_paid', paymentMethod: order.paymentMethod });
        return;
      }
      if (order.productionStatus === 'to_validate') {
        updateOrderStatuses(orderCode, { productionStatus: 'to_launch' });
      } else if (order.productionStatus === 'to_launch') {
        updateOrderStatuses(orderCode, { productionStatus: 'printing' });
      } else if (order.productionStatus === 'printing') {
        updateOrderStatuses(orderCode, { productionStatus: 'quality_check' });
      } else if (order.productionStatus === 'quality_check') {
        updateOrderStatuses(orderCode, { productionStatus: 'ready', deliveryStatus: 'to_hand_over' });
      } else if (order.deliveryStatus === 'to_hand_over' || order.deliveryStatus === 'to_prepare') {
        updateOrderStatuses(orderCode, { deliveryStatus: 'in_delivery' });
      } else if (order.deliveryStatus === 'in_delivery') {
        updateOrderStatuses(orderCode, { deliveryStatus: 'delivered' });
      } else if (order.paymentStatus !== 'paid') {
        verifyDeposit(orderCode, { paymentStatus: 'paid', paymentMethod: order.paymentMethod });
      }
    },
    [lireAtelier, updateOrderStatuses, verifyDeposit],
  );

  const addOrderMessage = useCallback(
    async (orderCode: string, sender: 'client' | 'atelier', text: string): Promise<boolean> => {
      const trimmed = text.trim();
      if (!trimmed) return false;
      if (sender === 'atelier') {
        modifier(orderCode, () => ({}), undefined, trimmed);
      } else {
        try {
          await actions.message(orderCode, trimmed);
        } catch {
          pushToast('Message non envoyé. Vérifiez votre connexion, puis recommencez.', 'error');
          return false;
        }
      }
      pushToast('Message envoyé');
      return true;
    },
    [actions, modifier, pushToast],
  );

  const updateOrderNote = useCallback((orderCode: string, internalNote: string) => modifier(orderCode, () => ({ internalNote })), [modifier]);

  const updateOrderDueDate = useCallback(
    (orderCode: string, dueDate: string) => {
      modifier(orderCode, () => ({ dueDate, isLate: false }));
      pushToast('Modifications enregistrées');
    },
    [modifier, pushToast],
  );

  const archiveOrder = useCallback(
    (orderCode: string) => {
      modifier(orderCode, () => ({ archived: true }));
      pushToast(`Commande ${orderCode} archivée`, 'info');
    },
    [modifier, pushToast],
  );

  const cancelOrder = useCallback(
    (orderCode: string) => {
      modifier(orderCode, () => ({ orderStatus: 'cancelled', isLate: false }), 'Commande annulée · atelier');
      pushToast(`Commande ${orderCode} annulée`, 'info');
    },
    [modifier, pushToast],
  );

  const createQuote = useCallback(
    (input: {
      type: QuoteType;
      title: string;
      details: string;
      universe?: QuoteRequest['universe'];
      desiredDeadlineOrBudget?: string;
      customerName: string;
      customerOrg?: string;
      customerPhone: string;
      quantity: number;
      colorId?: string;
      fileName?: string;
      filePreviewDataUrl?: string;
      stlDimensionsMm?: string;
      stlVolumeCm3?: number;
      stlId?: string;
      estimatedGrams?: number;
      estimatedHours?: number;
      calculatedPrice?: number;
    }): QuoteRequest => {
      const now = nowShortFr();
      const hasard = Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => '23456789BCDFGHJKMNPQRSTVWXZ'[n % 27]).join('');
      const code = input.type === 'b2b' ? `DEV-${hasard}` : `JKL-SM-${hasard}`;
      const quote: QuoteRequest = {
        id: `q-${Date.now()}`,
        code,
        type: input.type,
        status: 'received',
        createdAt: now,
        title: input.title,
        details: input.details,
        universe: input.universe,
        desiredDeadlineOrBudget: input.desiredDeadlineOrBudget,
        customerName: input.customerName.trim(),
        customerOrg: input.customerOrg?.trim(),
        customerPhone: input.customerPhone.trim(),
        quantity: input.quantity,
        colorId: input.colorId,
        fileName: input.fileName,
        filePreviewDataUrl: input.filePreviewDataUrl,
        stlDimensionsMm: input.stlDimensionsMm,
        stlVolumeCm3: input.stlVolumeCm3,
        stlId: input.stlId,
        estimatedGrams: input.estimatedGrams,
        estimatedHours: input.estimatedHours,
        calculatedPrice: input.calculatedPrice,
        history: [{ id: `qh-${Date.now()}`, text: 'Demande reçue', actor: 'client', timestamp: now }],
      };
      const atelierNotif: NotificationItem = {
        id: `na-q-${Date.now()}`,
        audience: 'atelier',
        title: `Nouvelle demande · ${code}`,
        message: `${quote.customerName} · ${quote.title}`,
        createdAt: now,
        read: false,
        link: { space: 'admin', view: 'quote-detail', entityId: code },
      };
      setState((prev) => ({
        ...prev,
        quotes: [quote, ...prev.quotes],
        notifications: [atelierNotif, ...prev.notifications],
      }));
      return quote;
    },
    [],
  );

  const sendQuoteProposal = useCallback(
    (quoteCode: string, payload: { quotedPrice: number; quotedLeadTime: string; manualPrice: boolean }) => {
      const now = nowShortFr();
      setState((prev) => {
        const quotes = prev.quotes.map((q) =>
          q.code === quoteCode
            ? {
                ...q,
                status: 'quoted' as const,
                quotedPrice: payload.quotedPrice,
                quotedLeadTime: payload.quotedLeadTime,
                manualPrice: payload.manualPrice,
                history: [
                  {
                    id: `qh-${Date.now()}`,
                    text: `Devis envoyé (${formatFcfa(payload.quotedPrice)} · ${payload.quotedLeadTime})`,
                    actor: 'atelier' as const,
                    timestamp: now,
                  },
                  ...q.history,
                ],
              }
            : q,
        );
        const notif: NotificationItem = {
          id: `nc-q-${Date.now()}`,
          audience: 'client',
          title: `Votre devis ${quoteCode} est prêt`,
          message: `Montant proposé : ${formatFcfa(payload.quotedPrice)} · délai ${payload.quotedLeadTime}.`,
          createdAt: now,
          read: false,
          link: { space: 'client', view: 'quote-detail', entityId: quoteCode },
        };
        return { ...prev, quotes, notifications: [notif, ...prev.notifications] };
      });
    },
    [pushToast],
  );

  const acceptQuote = useCallback(
    async (
      quoteCode: string,
      payload: { deliveryZoneId: string; deliveryAddress: string; acceptedBy?: 'client' | 'atelier' },
    ): Promise<Order | null> => {
      const quote = state.quotes.find((q) => q.code === quoteCode);
      if (!quote || !quote.quotedPrice) return null;
      const now = nowShortFr();
      const item: CartItem = {
        id: `it-q-${Date.now()}`,
        productId: quote.type === 'stl' ? 'stl-custom' : 'porte-cles-prenom',
        productName: `${quote.title} (devis ${quote.code})`,
        unitPrice: quote.quotedPrice,
        quantity: 1,
        model3d: quote.type === 'stl' ? 'stl-custom' : 'keychain-name',
        config: {
          colorId: quote.colorId || 'yellow',
          text: '',
          fontStyle: 'Bricolage',
          reliefStyle: 'relief',
          finish: 'satin',
          size: 'S',
          logoPreset: 'none',
          stlFileName: quote.fileName,
          stlDimensionsMm: quote.stlDimensionsMm,
          stlId: quote.stlId,
        },
      };
      let order: Order;
      try {
      order = await createOrder({
        items: [item],
        customerName: quote.customerOrg ? `${quote.customerName}, ${quote.customerOrg}` : quote.customerName,
        customerPhone: quote.customerPhone,
        customerAddress: payload.deliveryAddress || state.settings.pickupAddress,
        deliveryZoneId: payload.deliveryZoneId,
        notifyChannel: 'whatsapp',
        paymentMethod: 'wave',
        sourceQuoteCode: quote.code,
      });
      } catch {
        pushToast('Commande non créée. Vérifiez votre connexion, puis recommencez.', 'error');
        return null;
      }
      setState((prev) => ({
        ...prev,
        quotes: prev.quotes.map((q) =>
          q.code === quoteCode
            ? {
                ...q,
                status: 'converted' as const,
                deliveryZoneId: payload.deliveryZoneId,
                deliveryAddress: payload.deliveryAddress,
                orderCode: order.code,
                history: [
                  {
                    id: `qh-acc-${Date.now()}`,
                    text: `Devis accepté (${payload.acceptedBy === 'atelier' ? 'par WhatsApp' : 'par le client'}) · commande ${order.code}`,
                    actor: payload.acceptedBy || 'client',
                    timestamp: now,
                  },
                  ...q.history,
                ],
              }
            : q,
        ),
      }));
      pushToast(`Devis accepté, commande ${order.code} créée`);
      return order;
    },
    [createOrder, pushToast, state.quotes, state.settings.pickupAddress],
  );

  const refuseQuote = useCallback(
    (quoteCode: string, actor: 'client' | 'atelier' = 'client') => {
      const now = nowShortFr();
      setState((prev) => ({
        ...prev,
        quotes: prev.quotes.map((q) =>
          q.code === quoteCode
            ? {
                ...q,
                status: 'refused' as const,
                history: [
                  {
                    id: `qh-ref-${Date.now()}`,
                    text: `Devis refusé · ${actor}`,
                    actor,
                    timestamp: now,
                  },
                  ...q.history,
                ],
              }
            : q,
        ),
      }));
    },
    [pushToast],
  );

  const setPendingCreation = useCallback((pendingCreation: Omit<CartItem, 'id'> | null) => {
    setState((prev) => ({ ...prev, pendingCreation }));
  }, []);

  const updateAccount = useCallback(
    (id: string, patch: Partial<CustomerAccount>, silent = false) => {
      setState((prev) => ({ ...prev, accounts: prev.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
      if (!silent) pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  const deleteReview = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, reviews: prev.reviews.filter((r) => r.id !== id) }));
      pushToast('Supprimé', 'info');
    },
    [pushToast],
  );

  const setClientNote = useCallback(
    (key: string, note: string) => {
      setState((prev) => ({ ...prev, clientNotes: { ...prev.clientNotes, [key]: note } }));
      pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  const allProducts = useMemo(() => [...state.products, ...COLLECTION], [state.products]);
  const findProduct = useCallback((id: string) => allProducts.find((p) => p.id === id), [allProducts]);

  /** L’avis arrive dans les messages de la commande : l’atelier choisit ensuite de le publier. */
  const submitReview = useCallback(
    async (input: { orderCode?: string; author: string; role: string; rating: number; comment: string }): Promise<boolean> => {
      try {
        await actions.avis(input.orderCode || '', input.rating, input.comment.trim());
      } catch {
        pushToast('Avis non envoyé. Vérifiez votre connexion, puis recommencez.', 'error');
        return false;
      }
      pushToast('Avis envoyé, merci !');
      return true;
    },
    [actions, pushToast],
  );

  const updateReviewStatus = useCallback(
    (id: string, status: Review['status']) => {
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => (r.id === id ? { ...r, status } : r)),
      }));
      pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  const upsertProduct = useCallback(
    (product: Product) => {
      setState((prev) => {
        const exists = prev.products.some((p) => p.id === product.id);
        const products = exists
          ? prev.products.map((p) => (p.id === product.id ? product : p))
          : [product, ...prev.products];
        return { ...prev, products };
      });
      pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  const deleteProduct = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
      pushToast('Supprimé', 'info');
    },
    [pushToast],
  );

  const updateColor = useCallback(
    (id: string, patch: Partial<FilamentColor>) => {
      setState((prev) => ({
        ...prev,
        colors: prev.colors.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  const addColor = useCallback(
    (color: FilamentColor) => {
      setState((prev) => ({ ...prev, colors: [...prev.colors, color] }));
      pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  // Notifications : celles de l’appareil (devis) et celles déduites des commandes du serveur
  const { toutes } = srv;
  const notifications = useMemo(() => {
    const lues = new Set(state.lues);
    return [...notificationsCommandes(toutes, 'atelier', lues), ...notificationsCommandes(state.orders, 'client', lues), ...state.notifications];
  }, [toutes, state.orders, state.lues, state.notifications]);
  const refNotifications = useRef(notifications);
  refNotifications.current = notifications;
  const marquerLues = useCallback((ids: string[]) => {
    const s = new Set(ids);
    setState((prev) => ({
      ...prev,
      lues: [...new Set([...prev.lues, ...ids.filter((id) => id.includes(':'))])].slice(-3000),
      notifications: prev.notifications.map((n) => (s.has(n.id) ? { ...n, read: true } : n)),
    }));
  }, []);
  const markNotificationRead = useCallback((id: string) => marquerLues([id]), [marquerLues]);
  const markAllNotificationsRead = useCallback(
    (audience: 'client' | 'atelier') => marquerLues(refNotifications.current.filter((n) => n.audience === audience).map((n) => n.id)),
    [marquerLues],
  );

  const signInCustomer = useCallback(
    (phone: string, pin: string): CustomerAccount | null => {
      const normalized = normalizePhone(phone);
      const found = state.accounts.find((a) => normalizePhone(a.phone) === normalized && a.pin === pin);
      if (found) {
        setState((prev) => ({ ...prev, currentAccountId: found.id }));
        return found;
      }
      return null;
    },
    [state.accounts, pushToast],
  );

  const registerCustomer = useCallback(
    (name: string, phone: string, pin: string, address: string): CustomerAccount => {
      const acc: CustomerAccount = {
        id: `acc-${Date.now()}`,
        name: name.trim(),
        phone: phone.trim(),
        pin: pin.trim(),
        address: address.trim(),
        createdAt: nowShortFr(),
      };
      setState((prev) => ({
        ...prev,
        accounts: [acc, ...prev.accounts],
        currentAccountId: acc.id,
      }));
      return acc;
    },
    [pushToast],
  );

  const signOutCustomer = useCallback(() => {
    setState((prev) => ({ ...prev, currentAccountId: null }));
    pushToast('Vous êtes déconnecté', 'info');
  }, [pushToast]);

  const signInAdmin = srv.connecter;
  const { deconnecter } = srv;
  const signOutAdmin = useCallback(() => {
    deconnecter();
    pushToast('Vous êtes déconnecté', 'info');
  }, [deconnecter, pushToast]);

  const updateSettings = useCallback(
    (settings: WorkshopSettings) => {
      setState((prev) => ({ ...prev, settings }));
      pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  const resetData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    stlBuffersRef.current.clear();
    setState((prev) => ({ ...getDefaultState(), orders: prev.orders, lues: prev.lues, lang: prev.lang, darkMode: prev.darkMode }));
    pushToast('Réglages rétablis');
  }, [pushToast]);

  const getColorById = useCallback(
    (id: string) => state.colors.find((c) => c.id === id) || state.colors[0],
    [state.colors],
  );

  const findOrdersByPhone = useCallback(
    (phone: string) => {
      const target = normalizePhone(phone);
      if (!target) return [];
      return srv.orders.filter((o) => normalizePhone(o.customerPhone).includes(target));
    },
    [srv.orders],
  );

  const findQuotesByPhone = useCallback(
    (phone: string) => {
      const target = normalizePhone(phone);
      if (!target) return [];
      return state.quotes.filter((q) => normalizePhone(q.customerPhone).includes(target));
    },
    [state.quotes],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      ...state,
      orders: srv.orders,
      notifications,
      adminSession: srv.session,
      adminReady: srv.atelierPret,
      adminOffline: srv.panne,
      reloadOrders: srv.relireAtelier,
      orderLookup: srv.recherche,
      retryLookup: srv.relireMiennes,
      findOrder: actions.retrouver,
      toasts,
      dismissToast,
      pushToast,
      setDarkMode,
      setLang,
      storeStlBuffer,
      getStlBuffer,
      toggleFavorite,
      saveCreation,
      deleteSavedCreation,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      updateDeliveryDraft,
      createOrder,
      advanceOrderWorkflow,
      verifyDeposit,
      updateOrderStatuses,
      addOrderMessage,
      updateOrderNote,
      updateOrderDueDate,
      archiveOrder,
      cancelOrder,
      createQuote,
      sendQuoteProposal,
      acceptQuote,
      refuseQuote,
      submitReview,
      payOrderDeposit,
      setPendingCreation,
      updateAccount,
      deleteReview,
      setClientNote,
      allProducts,
      findProduct,
      updateReviewStatus,
      upsertProduct,
      deleteProduct,
      updateColor,
      addColor,
      markNotificationRead,
      markAllNotificationsRead,
      signInCustomer,
      registerCustomer,
      signOutCustomer,
      signInAdmin,
      signOutAdmin,
      updateSettings,
      resetData,
      getColorById,
      findOrdersByPhone,
      findQuotesByPhone,
    }),
    [
      state,
      srv.orders,
      srv.session,
      srv.atelierPret,
      srv.panne,
      srv.relireAtelier,
      srv.recherche,
      srv.relireMiennes,
      actions,
      notifications,
      toasts,
      dismissToast,
      pushToast,
      setDarkMode,
      setLang,
      storeStlBuffer,
      getStlBuffer,
      toggleFavorite,
      saveCreation,
      deleteSavedCreation,
      addToCart,
      updateCartQty,
      removeFromCart,
      clearCart,
      updateDeliveryDraft,
      createOrder,
      advanceOrderWorkflow,
      verifyDeposit,
      updateOrderStatuses,
      addOrderMessage,
      updateOrderNote,
      updateOrderDueDate,
      archiveOrder,
      cancelOrder,
      createQuote,
      sendQuoteProposal,
      acceptQuote,
      refuseQuote,
      submitReview,
      payOrderDeposit,
      setPendingCreation,
      updateAccount,
      deleteReview,
      setClientNote,
      allProducts,
      findProduct,
      updateReviewStatus,
      upsertProduct,
      deleteProduct,
      updateColor,
      addColor,
      markNotificationRead,
      markAllNotificationsRead,
      signInCustomer,
      registerCustomer,
      signOutCustomer,
      signInAdmin,
      signOutAdmin,
      updateSettings,
      resetData,
      getColorById,
      findOrdersByPhone,
      findQuotesByPhone,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
