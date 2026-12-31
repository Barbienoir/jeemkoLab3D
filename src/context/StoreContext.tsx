import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_ACCOUNTS,
  INITIAL_COLORS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_QUOTES,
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
import { computeDeposit, formatFcfa, futureDateLabel, normalizePhone, nowShortFr } from '../utils/format';
import { COLLECTION, findAnyProduct } from '../data/collection';

const STORAGE_KEY = 'jeemko_lab_v2';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface PersistedState {
  products: Product[];
  colors: FilamentColor[];
  orders: Order[];
  quotes: QuoteRequest[];
  reviews: Review[];
  notifications: NotificationItem[];
  settings: WorkshopSettings;
  cart: CartItem[];
  favorites: string[];
  savedCreations: SavedCreation[];
  accounts: CustomerAccount[];
  currentAccountId: string | null;
  adminAuthenticated: boolean;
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
  };
  /** Création en attente de validation (écran « Vérifiez votre création ») */
  pendingCreation: Omit<CartItem, 'id'> | null;
  clientNotes: Record<string, string>;
}

function getDefaultState(): PersistedState {
  return {
    products: INITIAL_PRODUCTS,
    colors: INITIAL_COLORS,
    orders: INITIAL_ORDERS,
    quotes: INITIAL_QUOTES,
    reviews: INITIAL_REVIEWS,
    notifications: INITIAL_NOTIFICATIONS,
    settings: INITIAL_SETTINGS,
    cart: [],
    favorites: [],
    savedCreations: [],
    accounts: INITIAL_ACCOUNTS,
    currentAccountId: null,
    adminAuthenticated: false,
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
    const hydratedOrders = (parsed.orders || INITIAL_ORDERS).map((o) => ({
      ...o,
      items: o.items.map((item) => {
        if (item.imageUrl) return item;
        const seed = seedProductById.get(item.productId);
        return seed?.imageUrl ? { ...item, imageUrl: seed.imageUrl } : item;
      }),
    }));
    return {
      ...getDefaultState(),
      ...parsed,
      products: hydratedProducts,
      orders: hydratedOrders,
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

interface StoreContextValue extends PersistedState {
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
  createOrder: (input: {
    items: CartItem[];
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    deliveryZoneId: string;
    notifyChannel: NotifyChannel;
    paymentMethod: PaymentMethod;
    demoPaymentOutcome: 'sent' | 'failed' | 'on_delivery';
    sourceQuoteCode?: string;
    gift?: boolean;
  }) => Order;
  payOrderDeposit: (orderCode: string, method: PaymentMethod) => void;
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
  addOrderMessage: (orderCode: string, sender: 'client' | 'atelier', text: string) => void;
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
  ) => Order | null;
  refuseQuote: (quoteCode: string, actor?: 'client' | 'atelier') => void;
  setPendingCreation: (c: Omit<CartItem, 'id'> | null) => void;
  updateAccount: (id: string, patch: Partial<CustomerAccount>, silent?: boolean) => void;
  deleteReview: (id: string) => void;
  setClientNote: (key: string, note: string) => void;
  /** Catalogue de l’atelier + collection */
  allProducts: Product[];
  findProduct: (id: string) => Product | undefined;
  // Reviews
  submitReview: (input: { orderCode?: string; author: string; role: string; rating: number; comment: string }) => void;
  updateReviewStatus: (id: string, status: Review['status']) => void;
  // Catalog & colors
  upsertProduct: (product: Product) => void;
  deleteProduct: (id: string) => void;
  updateColor: (id: string, patch: Partial<FilamentColor>) => void;
  addColor: (color: FilamentColor) => void;
  // Notifications & Contact
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (audience: 'client' | 'atelier') => void;
  sendContactMessage: (input: { name: string; phone: string; subject: string; message: string }) => void;
  // Accounts & auth
  signInCustomer: (phone: string, pin: string) => CustomerAccount | null;
  registerCustomer: (name: string, phone: string, pin: string, address: string) => CustomerAccount;
  signOutCustomer: () => void;
  signInAdmin: (login: string, password: string) => boolean;
  signOutAdmin: () => void;
  // Settings & reset
  updateSettings: (next: WorkshopSettings) => void;
  resetDemoData: () => void;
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
    (input: {
      items: CartItem[];
      customerName: string;
      customerPhone: string;
      customerAddress: string;
      deliveryZoneId: string;
      notifyChannel: NotifyChannel;
      paymentMethod: PaymentMethod;
      demoPaymentOutcome: 'sent' | 'failed' | 'on_delivery';
      sourceQuoteCode?: string;
      gift?: boolean;
    }): Order => {
      const now = nowShortFr();
      const maxNum = state.orders.reduce((acc, o) => {
        const m = o.code.match(/\d+/);
        return m ? Math.max(acc, parseInt(m[0], 10)) : acc;
      }, 1048);
      const code = `JKL-${maxNum + 1}`;
      const zone =
        state.settings.deliveryZones.find((z) => z.id === input.deliveryZoneId) ||
        state.settings.deliveryZones[0];
      const subtotal = input.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
      const deliveryFee = zone ? zone.fee : 0;
      const total = subtotal + deliveryFee;
      const isOnDelivery = input.demoPaymentOutcome === 'on_delivery';
      const depositRequired = isOnDelivery ? 0 : computeDeposit(total, state.settings.depositPercent);
      const maxLead = Math.max(
        48,
        ...input.items.map((it) => findAnyProduct(state.products, it.productId)?.leadTimeHours || 48),
      );
      const order: Order = {
        id: `ord-${Date.now()}`,
        code,
        trackingToken: Math.random().toString(36).slice(2, 9),
        createdAt: now,
        dueDate: futureDateLabel(maxLead),
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerAddress: input.customerAddress.trim() || state.settings.pickupAddress,
        deliveryZoneId: zone.id,
        deliveryZoneLabel: zone.label,
        notifyChannel: input.notifyChannel,
        items: input.items,
        subtotal,
        deliveryFee,
        total,
        depositRequired,
        paidAmount: 0,
        remainingBalance: total,
        paymentMethod: input.paymentMethod,
        orderStatus: 'in_progress',
        paymentStatus: input.demoPaymentOutcome === 'sent' ? 'to_verify' : 'deposit_unpaid',
        productionStatus: 'to_validate',
        deliveryStatus: 'to_prepare',
        internalNote: isOnDelivery ? 'Paiement intégral à la livraison.' : '',
        gift: input.gift,
        messages: [],
        sourceQuoteCode: input.sourceQuoteCode,
        history: [
          {
            id: `h-${Date.now()}`,
            text:
              isOnDelivery
                ? `Commande confirmée, paiement à la livraison`
                : input.demoPaymentOutcome === 'sent'
                  ? `Acompte de ${formatFcfa(depositRequired)} envoyé par ${input.paymentMethod === 'wave' ? 'Wave' : 'Orange Money'} (simulé)`
                  : `Commande créée, acompte en attente`,
            actor: 'client',
            timestamp: now,
          },
        ],
        timelineDates: { received: now },
      };

      const atelierNotif: NotificationItem = {
        id: `na-${Date.now()}`,
        audience: 'atelier',
        title: `Nouvelle commande · ${code}`,
        message: `${order.customerName} · ${order.items.map((i) => `${i.quantity} × ${i.productName}`).join(' + ')}${isOnDelivery ? ' (paiement à la livraison)' : ''}`,
        createdAt: now,
        read: false,
        link: { space: 'admin', view: 'order-detail', entityId: code },
      };
      const clientNotif: NotificationItem = {
        id: `nc-${Date.now()}`,
        audience: 'client',
        title: `Commande ${code} reçue`,
        message:
          isOnDelivery
            ? 'Paiement prévu à la livraison. L’atelier valide votre commande.'
            : input.demoPaymentOutcome === 'sent'
              ? 'L’atelier vérifie votre acompte et votre personnalisation.'
              : 'Réglez votre acompte pour lancer la fabrication.',
        createdAt: now,
        read: false,
        link: { space: 'client', view: 'track-detail', entityId: code },
      };

      setState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        cart: input.sourceQuoteCode ? prev.cart : [],
        notifications: [atelierNotif, clientNotif, ...prev.notifications],
      }));
      return order;
    },
    [state.orders, state.products, state.settings],
  );

  const verifyDeposit = useCallback(
    (
      orderCode: string,
      payload: { paymentStatus: PaymentStatus; paymentMethod: PaymentMethod },
    ) => {
      const now = nowShortFr();
      setState((prev) => {
        const orders = prev.orders.map((o) => {
          if (o.code !== orderCode) return o;
          let paidAmount = o.paidAmount;
          let productionStatus = o.productionStatus;
          let orderStatus = o.orderStatus;
          const timelineDates = { ...o.timelineDates };
          if (payload.paymentStatus === 'deposit_paid') {
            paidAmount = Math.max(o.paidAmount, o.depositRequired);
            if (productionStatus === 'to_validate') productionStatus = 'to_launch';
            if (!timelineDates.validated) timelineDates.validated = now;
          } else if (payload.paymentStatus === 'paid') {
            paidAmount = o.total;
            if (!timelineDates.validated) timelineDates.validated = now;
            if (o.deliveryStatus === 'delivered') orderStatus = 'completed';
          } else if (payload.paymentStatus === 'refunded') {
            paidAmount = 0;
            orderStatus = 'cancelled';
          } else if (payload.paymentStatus === 'deposit_unpaid') {
            paidAmount = 0;
          }
          const remainingBalance = Math.max(0, o.total - paidAmount);
          const methodLabel =
            payload.paymentMethod === 'wave'
              ? 'Wave'
              : payload.paymentMethod === 'orange_money'
                ? 'Orange Money'
                : 'Espèces';
          return {
            ...o,
            paymentStatus: payload.paymentStatus,
            paymentMethod: payload.paymentMethod,
            depositNotFound: payload.paymentStatus === 'deposit_unpaid',
            paidAmount,
            remainingBalance,
            productionStatus,
            orderStatus,
            timelineDates,
            history: [
              {
                id: `h-${Date.now()}`,
                text: `Paiement mis à jour (${methodLabel})`,
                actor: 'atelier' as const,
                timestamp: now,
              },
              ...o.history,
            ],
          };
        });
        const notif: NotificationItem = {
          id: `nc-${Date.now()}`,
          audience: 'client',
          title: `Mise à jour paiement · ${orderCode}`,
          message:
            payload.paymentStatus === 'deposit_paid'
              ? 'Acompte confirmé ! Votre commande est validée.'
              : payload.paymentStatus === 'paid'
                ? 'Votre commande est intégralement réglée. Merci !'
                : payload.paymentStatus === 'deposit_unpaid'
                  ? 'Acompte introuvable. Relancez le paiement ou écrivez à l’atelier.'
                  : 'Le statut de paiement de votre commande a été mis à jour.',
          createdAt: now,
          read: false,
          link: { space: 'client', view: 'track-detail', entityId: orderCode },
        };
        return { ...prev, orders, notifications: [notif, ...prev.notifications] };
      });
    },
    [],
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
      const now = nowShortFr();
      setState((prev) => {
        const orders = prev.orders.map((o) => {
          if (o.code !== orderCode) return o;
          const next = { ...o, ...patch };
          const timelineDates = { ...o.timelineDates };
          if (patch.productionStatus === 'to_launch' && !timelineDates.validated) timelineDates.validated = now;
          if (patch.productionStatus === 'printing' && !timelineDates.printing) timelineDates.printing = now;
          if (patch.productionStatus === 'quality_check' && !timelineDates.quality_check)
            timelineDates.quality_check = now;
          if (patch.productionStatus === 'ready' && !timelineDates.ready) {
            timelineDates.ready = now;
            next.isLate = false;
          }
          if (patch.deliveryStatus === 'delivered' && !timelineDates.delivered) {
            timelineDates.delivered = now;
            next.isLate = false;
          }
          if (typeof patch.paidAmount === 'number') {
            next.remainingBalance = Math.max(0, next.total - patch.paidAmount);
          }
          if (next.deliveryStatus === 'delivered' && next.paymentStatus === 'paid') {
            next.orderStatus = 'completed';
          }
          return {
            ...next,
            timelineDates,
            history: [
              {
                id: `h-${Date.now()}`,
                text: `Statut mis à jour par l’atelier`,
                actor: 'atelier' as const,
                timestamp: now,
              },
              ...o.history,
            ],
          };
        });
        const notif: NotificationItem = {
          id: `nc-${Date.now()}`,
          audience: 'client',
          title: `Suivi mis à jour · ${orderCode}`,
          message: 'Consultez votre lien de suivi pour voir l’avancement en direct.',
          createdAt: now,
          read: false,
          link: { space: 'client', view: 'track-detail', entityId: orderCode },
        };
        return { ...prev, orders, notifications: [notif, ...prev.notifications] };
      });
      pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  const advanceOrderWorkflow = useCallback(
    (orderCode: string) => {
      const order = state.orders.find((o) => o.code === orderCode);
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
    [state.orders, updateOrderStatuses, verifyDeposit],
  );

  const addOrderMessage = useCallback(
    (orderCode: string, sender: 'client' | 'atelier', text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const now = nowShortFr();
      setState((prev) => {
        const orders = prev.orders.map((o) => {
          if (o.code !== orderCode) return o;
          return {
            ...o,
            messages: [
              ...o.messages,
              { id: `msg-${Date.now()}`, sender, text: trimmed, timestamp: now },
            ],
          };
        });
        const notif: NotificationItem = {
          id: `nm-${Date.now()}`,
          audience: sender === 'client' ? 'atelier' : 'client',
          title: sender === 'client' ? `Message client · ${orderCode}` : `Réponse de l’atelier · ${orderCode}`,
          message: trimmed,
          createdAt: now,
          read: false,
          link:
            sender === 'client'
              ? { space: 'admin', view: 'order-detail', entityId: orderCode }
              : { space: 'client', view: 'track-detail', entityId: orderCode },
        };
        return { ...prev, orders, notifications: [notif, ...prev.notifications] };
      });
      pushToast('Message envoyé');
    },
    [pushToast],
  );

  const updateOrderNote = useCallback((orderCode: string, internalNote: string) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.code === orderCode ? { ...o, internalNote } : o)),
    }));
  }, []);

  const updateOrderDueDate = useCallback(
    (orderCode: string, dueDate: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.code === orderCode ? { ...o, dueDate, isLate: false } : o)),
      }));
      pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  const archiveOrder = useCallback(
    (orderCode: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.code === orderCode ? { ...o, archived: true } : o)),
      }));
      pushToast(`Commande ${orderCode} archivée`, 'info');
    },
    [pushToast],
  );

  const cancelOrder = useCallback(
    (orderCode: string) => {
      const now = nowShortFr();
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.code === orderCode
            ? {
                ...o,
                orderStatus: 'cancelled' as const,
                isLate: false,
                history: [
                  { id: `hc-${Date.now()}`, text: 'Commande annulée · atelier', actor: 'atelier' as const, timestamp: now },
                  ...o.history,
                ],
              }
            : o,
        ),
      }));
      pushToast(`Commande ${orderCode} annulée`, 'info');
    },
    [pushToast],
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
      const seq = state.quotes.length + 104;
      const code = input.type === 'b2b' ? `DEV-00${state.quotes.length + 1}` : `JKL-SM-${seq}`;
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
    [state.quotes.length, pushToast],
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
    (
      quoteCode: string,
      payload: { deliveryZoneId: string; deliveryAddress: string; acceptedBy?: 'client' | 'atelier' },
    ): Order | null => {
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
      const order = createOrder({
        items: [item],
        customerName: quote.customerOrg ? `${quote.customerName}, ${quote.customerOrg}` : quote.customerName,
        customerPhone: quote.customerPhone,
        customerAddress: payload.deliveryAddress || state.settings.pickupAddress,
        deliveryZoneId: payload.deliveryZoneId,
        notifyChannel: 'whatsapp',
        paymentMethod: 'wave',
        demoPaymentOutcome: 'failed', // deposit pending until client pays!
        sourceQuoteCode: quote.code,
      });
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

  /** Règle l’acompte d’une commande déjà créée (devis accepté, paiement repris). Simulation. */
  const payOrderDeposit = useCallback((orderCode: string, method: PaymentMethod) => {
    const now = nowShortFr();
    setState((prev) => {
      const order = prev.orders.find((o) => o.code === orderCode);
      if (!order) return prev;
      const label = method === 'wave' ? 'Wave' : 'Orange Money';
      return {
        ...prev,
        orders: prev.orders.map((o) =>
          o.code === orderCode
            ? {
                ...o,
                paymentMethod: method,
                paymentStatus: 'to_verify' as const,
                depositNotFound: false,
                history: [
                  { id: `h-${Date.now()}`, text: `Acompte de ${formatFcfa(o.depositRequired)} envoyé par ${label} (simulé)`, actor: 'client' as const, timestamp: now },
                  ...o.history,
                ],
              }
            : o,
        ),
        notifications: [
          {
            id: `na-${Date.now()}`,
            audience: 'atelier' as const,
            title: `Acompte à vérifier · ${orderCode}`,
            message: `${order.customerName} a envoyé un acompte ${label} de ${formatFcfa(order.depositRequired)}.`,
            createdAt: now,
            read: false,
            link: { space: 'admin' as const, view: 'order-detail', entityId: orderCode },
          },
          ...prev.notifications,
        ],
      };
    });
  }, []);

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

  const submitReview = useCallback(
    (input: { orderCode?: string; author: string; role: string; rating: number; comment: string }) => {
      const now = nowShortFr();
      const review: Review = {
        id: `rev-${Date.now()}`,
        orderCode: input.orderCode,
        author: input.author.trim(),
        role: input.role.trim() || 'Client vérifié',
        rating: input.rating,
        comment: input.comment.trim(),
        createdAt: now,
        status: 'pending',
      };
      const atelierNotif: NotificationItem = {
        id: `na-rev-${Date.now()}`,
        audience: 'atelier',
        title: 'Nouvel avis client à modérer',
        message: `${review.author} (${review.rating}/5) : « ${review.comment.slice(0, 60)} »`,
        createdAt: now,
        read: false,
        link: { space: 'admin', view: 'reviews' },
      };
      setState((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
        orders: input.orderCode
          ? prev.orders.map((o) => (o.code === input.orderCode ? { ...o, reviewSubmitted: true } : o))
          : prev.orders,
        notifications: [atelierNotif, ...prev.notifications],
      }));
      pushToast('Avis envoyé, merci !');
    },
    [pushToast],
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

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback((audience: 'client' | 'atelier') => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.audience === audience ? { ...n, read: true } : n)),
    }));
  }, []);

  const sendContactMessage = useCallback(
    (input: { name: string; phone: string; subject: string; message: string }) => {
      const now = nowShortFr();
      const notif: NotificationItem = {
        id: `na-ct-${Date.now()}`,
        audience: 'atelier',
        title: `Message contact · ${input.subject || 'Demande'}`,
        message: `${input.name} (${input.phone}) : ${input.message.trim()}`,
        createdAt: now,
        read: false,
        link: { space: 'admin', view: 'notifications' },
      };
      setState((prev) => ({
        ...prev,
        notifications: [notif, ...prev.notifications],
      }));
      pushToast('Message envoyé');
    },
    [pushToast],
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

  const signInAdmin = useCallback(
    (login: string, password: string): boolean => {
      if (login.trim() === state.settings.adminLogin && password === state.settings.adminPassword) {
        setState((prev) => ({ ...prev, adminAuthenticated: true }));
        return true;
      }
      return false;
    },
    [state.settings.adminLogin, state.settings.adminPassword, pushToast],
  );

  const signOutAdmin = useCallback(() => {
    setState((prev) => ({ ...prev, adminAuthenticated: false }));
    pushToast('Vous êtes déconnecté', 'info');
  }, [pushToast]);

  const updateSettings = useCallback(
    (settings: WorkshopSettings) => {
      setState((prev) => ({ ...prev, settings }));
      pushToast('Modifications enregistrées');
    },
    [pushToast],
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    stlBuffersRef.current.clear();
    setState((prev) => ({ ...getDefaultState(), lang: prev.lang, darkMode: prev.darkMode, adminAuthenticated: prev.adminAuthenticated }));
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
      return state.orders.filter((o) => normalizePhone(o.customerPhone).includes(target));
    },
    [state.orders],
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
      sendContactMessage,
      signInCustomer,
      registerCustomer,
      signOutCustomer,
      signInAdmin,
      signOutAdmin,
      updateSettings,
      resetDemoData,
      getColorById,
      findOrdersByPhone,
      findQuotesByPhone,
    }),
    [
      state,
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
      sendContactMessage,
      signInCustomer,
      registerCustomer,
      signOutCustomer,
      signInAdmin,
      signOutAdmin,
      updateSettings,
      resetDemoData,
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
