import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, CircleCheck, Copy, Delete, LoaderCircle, LogOut, Package, Palette, ShoppingBag, Trash2, User } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { photoFor, priceFor } from '../../data/collection';
import { trData } from '../../i18n/dynamic';
import type { Navigate, SavedCreation } from '../../types/jeemko';
import { computeDeposit, formatFcfa, normalizePhone, quoteStatusLabel } from '../../utils/format';
import { BrandMark } from '../shared/BrandMark';
import { ProductThumb } from '../shared/ProductThumb';
import { BackBtn, Btn, Card, copyText, cx, Dialog, Field, Info, Input, StateCard, useTr } from '../shared/ui';
import { PageHead, toCartItem, useItemDetail, useItemName } from './parts';
import { useOrderTitle } from './TrackingPages';
import { NotFoundPage } from './InfoPages';

const pinOnly = (s: string) => s.replace(/\D/g, '').slice(0, 4);
const Narrow: React.FC<{ title: string; text?: string; back?: () => void; children: React.ReactNode }> = ({ title, text, back, children }) => (
  <div className="max-w-[31rem] mx-auto px-4 pt-6 sm:pt-9 pb-12">
    <BackBtn onClick={back} />
    <Card className="p-6 sm:p-8 mt-3"><h1 className="font-display text-[1.75rem] leading-tight font-extrabold">{title}</h1>{text && <p className="ink-2 text-sm mt-1.5">{text}</p>}<div className="mt-6">{children}</div></Card>
  </div>
);
const Pin = (p: React.InputHTMLAttributes<HTMLInputElement>) => <Input type="password" inputMode="numeric" maxLength={4} placeholder="••••" {...p} />;

/* ---------------------------------------------------------------- C22, C23, E14 */
export const AccountPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { accounts, currentAccountId, findOrdersByPhone, findQuotesByPhone, signInCustomer, signOutCustomer, lang } = useStore();
  const tr = useTr();
  const titleOf = useOrderTitle();
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [ask, setAsk] = useState(false);
  const a = accounts.find((x) => x.id === currentAccountId);

  if (!a) {
    return (
      <div className="max-w-[26rem] mx-auto px-4 pt-9 sm:pt-12 pb-12 text-center">
        <span className="w-12 h-12 rounded-xl bg-jeemko-navy text-jeemko-yellow mx-auto flex items-center justify-center"><User className="w-6 h-6" /></span>
        <h1 className="font-display text-[1.875rem] font-extrabold mt-3">{tr('Mon compte', 'My account')}</h1>
        <p className="text-sm ink-2">{tr('Optionnel : retrouvez plus vite les commandes passées sur cet appareil.', 'Optional: quickly find the orders placed on this device.')}</p>
        <Card className="p-5 mt-5 text-left">
          <div className="grid grid-cols-2 p-1 rounded-xl soft border line mb-4"><span className="surface rounded-lg shadow-sm min-h-10 flex items-center justify-center text-sm font-bold">{tr('Connexion', 'Sign in')}</span><button type="button" onClick={() => navigate('account-create')} className="min-h-10 text-sm font-bold ink-2">{tr('Créer un compte', 'Create an account')}</button></div>
          <form noValidate className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!signInCustomer(phone, pin)) setErr(tr('Numéro ou code incorrect. Réessayez.', 'Wrong number or code. Try again.')); }}>
            <Field label={tr('Téléphone (+221)', 'Phone (+221)')}><Input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => { setPhone(e.target.value); setErr(''); }} placeholder="77 000 11 22" /></Field>
            <Field label={tr('Code PIN (4 chiffres)', 'PIN code (4 digits)')} error={err}><Pin autoComplete="current-password" value={pin} onChange={(e) => { setPin(pinOnly(e.target.value)); setErr(''); }} /></Field>
            <Btn type="submit" full size="lg">{tr('Entrer', 'Enter')}</Btn>
          </form>
          <div className="flex justify-between mt-3"><button type="button" onClick={() => navigate('account-code')} className="min-h-10 text-sm font-bold underline-offset-4 hover:underline">{tr('Code oublié ?', 'Forgot code?')}</button><button type="button" onClick={() => navigate('login')} className="min-h-10 text-sm font-semibold ink-2 underline-offset-4 hover:underline">{tr('Utiliser le pavé', 'Use the keypad')}</button></div>
        </Card>
      </div>
    );
  }

  const orders = findOrdersByPhone(a.phone);
  const quotes = findQuotesByPhone(a.phone);
  const links: [string, () => void][] = [[tr('Mes informations', 'My details'), () => navigate('account-info')], [tr('Mes créations', 'My creations'), () => navigate('creations')], [tr('Mes favoris', 'My favorites'), () => navigate('favorites')]];
  const rowCls = 'jeemko-card w-full surface border line rounded-2xl p-4 flex items-center justify-between gap-3 text-left';
  return (
    <div className="max-w-[56rem] mx-auto px-4 sm:px-6 pt-7 pb-10">
      <Card className="p-5 flex flex-wrap items-center gap-4">
        <span className="w-12 h-12 rounded-xl bg-jeemko-yellow text-jeemko-navy font-display font-extrabold text-xl flex items-center justify-center">{a.name.charAt(0).toUpperCase()}</span>
        <div className="flex-1 min-w-0"><h1 className="font-display text-2xl font-extrabold leading-tight">{a.name}</h1><p className="text-sm ink-3">{[a.phone, a.address].filter(Boolean).join(' · ')}</p></div>
        <Btn tone="outline" icon={LogOut} onClick={() => setAsk(true)}>{tr('Se déconnecter', 'Sign out')}</Btn>
      </Card>
      <div className="grid sm:grid-cols-3 gap-3 mt-4">{links.map(([l, go]) => <button key={l} type="button" onClick={go} className="surface border line rounded-xl min-h-13 px-4 flex items-center justify-between text-sm font-bold hover:border-slate-400">{l}<ChevronRight className="w-4 h-4" /></button>)}</div>
      <h2 className="font-display text-xl font-extrabold mt-8 mb-3">{tr('Mes commandes', 'My orders')} ({orders.length})</h2>
      {orders.length ? (
        <div className="space-y-2.5">{orders.map((o) => <button key={o.id} type="button" onClick={() => navigate('my-order', { code: o.code })} className={rowCls}><span><span className="block text-sm font-bold accent">{o.code}</span><span className="block text-sm font-bold">{titleOf(o)}</span><span className="block text-xs ink-3">{trData(o.createdAt, lang)}</span></span><span className="text-sm font-bold tabular-nums whitespace-nowrap">{formatFcfa(o.total)}</span></button>)}</div>
      ) : (
        <Card className="p-8 text-center"><ShoppingBag className="w-9 h-9 mx-auto warn" /><p className="font-display text-xl font-extrabold mt-3">{tr('Aucune commande pour l’instant', 'No orders yet')}</p><p className="text-sm ink-2 mt-1">{tr('Commande passée sur un autre appareil ? Retrouvez-la avec son code.', 'Ordered on another device? Find it with its code.')}</p><Btn tone="outline" className="mt-4 mr-2.5" onClick={() => navigate('track-search')}>{tr('Suivre une commande', 'Track an order')}</Btn><Btn className="mt-4" onClick={() => navigate('catalog')}>{tr('Parcourir le catalogue', 'Browse the catalog')}</Btn></Card>
      )}
      {quotes.length > 0 && <><h2 className="font-display text-xl font-extrabold mt-8 mb-3">{tr('Mes demandes de devis', 'My quote requests')} ({quotes.length})</h2><div className="space-y-2.5">{quotes.map((q) => <button key={q.id} type="button" onClick={() => navigate('my-quote', { code: q.code })} className={rowCls}><span><span className="block text-sm font-bold accent">{q.code}</span><span className="block text-sm font-bold">{trData(q.title, lang)}</span><span className="block text-xs ink-3">{quoteStatusLabel(q.status, lang)}</span></span><span className="text-sm font-bold tabular-nums whitespace-nowrap">{q.quotedPrice ? formatFcfa(q.quotedPrice) : tr('À venir', 'Soon')}</span></button>)}</div></>}
      <Dialog open={ask} onClose={() => setAsk(false)} icon={LogOut} title={tr('Se déconnecter ?', 'Sign out?')} text={tr('Vos commandes et créations restent enregistrées.', 'Your orders and creations stay saved.')}>
        <Btn full onClick={() => { setAsk(false); signOutCustomer(); }}>{tr('Se déconnecter', 'Sign out')}</Btn><Btn full tone="outline" onClick={() => setAsk(false)}>{tr('Rester connecté', 'Stay signed in')}</Btn>
      </Dialog>
    </div>
  );
};

/* ---------------------------------------------------------------- C22a à C22e */
export const LoginPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { accounts, signInCustomer } = useStore();
  const tr = useTr();
  const [step, setStep] = useState<'phone' | 'pin' | 'wait' | 'hello'>('phone');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [bad, setBad] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const acc = accounts.find((a) => normalizePhone(a.phone) === phone);
  const press = (d: string) => {
    setBad(false);
    if (step === 'phone') setPhone((p) => (d === '<' ? p.slice(0, -1) : p.length < 9 ? p + d : p));
    if (step === 'pin') {
      const n = d === '<' ? pin.slice(0, -1) : (pin + d).slice(0, 4);
      setPin(n);
      if (n.length === 4 && d !== '<') {
        if (acc && acc.pin === n) {
          setStep('wait');
          timers.current.push(window.setTimeout(() => setStep('hello'), 900), window.setTimeout(() => { signInCustomer(phone, n); navigate('account'); }, 2100));
        } else {
          setBad(true);
          timers.current.push(window.setTimeout(() => setPin(''), 450));
        }
      }
    }
  };
  const pressRef = useRef(press);
  pressRef.current = press;
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) pressRef.current(e.key); else if (e.key === 'Backspace') pressRef.current('<'); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, []);
  if (step === 'wait' || step === 'hello') {
    return <div className="min-h-screen flex flex-col items-center justify-center text-center px-6" role="status">{step === 'wait' ? <LoaderCircle className="w-14 h-14 animate-spin warn" /> : <CircleCheck className="w-16 h-16 ok animate-jeemko-pop" />}<h1 className="font-display text-[1.75rem] font-extrabold mt-5">{step === 'wait' ? tr('Connexion en cours…', 'Signing in…') : tr(`Bonjour ${acc?.name.split(' ')[0]} !`, `Hello ${acc?.name.split(' ')[0]}!`)}</h1><p className="ink-2 mt-1.5">{step === 'wait' ? tr('Nous retrouvons vos commandes.', 'Finding your orders.') : tr('Votre compte s’ouvre.', 'Opening your account.')}</p></div>;
  }
  const shown = phone.replace(/(\d{2})(\d{0,3})(\d{0,2})(\d{0,2})/, (_, a, b, c, d) => [a, b, c, d].filter(Boolean).join(' '));
  return (
    <div className="min-h-screen max-w-[24rem] mx-auto px-5 py-6 flex flex-col">
      <div className="flex items-center justify-between"><button type="button" onClick={() => (step === 'pin' ? (setStep('phone'), setPin(''), setBad(false)) : navigate('account'))} aria-label={tr('Retour', 'Back')} className="w-11 h-11 rounded-xl surface border line-strong inline-flex items-center justify-center"><ArrowLeft className="w-5 h-5" /></button><BrandMark size="sm" /><span className="w-11" /></div>
      <div className="flex-1 flex flex-col justify-center text-center py-6">
        <p className="text-xs font-extrabold accent tracking-wider uppercase">{tr('Étape', 'Step')} {step === 'phone' ? 1 : 2} {tr('sur', 'of')} 2</p>
        <h1 className="font-display text-[1.75rem] font-extrabold mt-1">{step === 'phone' ? tr('Votre téléphone', 'Your phone') : tr('Votre code PIN', 'Your PIN code')}</h1>
        {step === 'phone' ? <p className="mt-5 text-2xl font-bold tabular-nums" aria-live="polite"><span className="ink-3">+221</span> {shown || '··'}</p> : <div className="mt-6 flex justify-center gap-4" aria-label={`${pin.length}/4`}>{[0, 1, 2, 3].map((i) => <span key={i} className={cx('w-4 h-4 rounded-full border-2', bad ? 'border-jeemko-red bg-jeemko-red' : i < pin.length ? 'bg-jeemko-yellow border-jeemko-yellow' : 'border-slate-400')} />)}</div>}
        <p role="alert" className="min-h-6 mt-4 text-sm font-bold accent">{bad && (acc ? tr('Code incorrect. Réessayez.', 'Wrong code. Try again.') : tr('Aucun compte à ce numéro ou code incorrect.', 'No account for this number, or wrong code.'))}</p>
      </div>
      <div className="grid grid-cols-3 gap-3">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '<'].map((k, i) => (k ? <button key={k} type="button" onClick={() => press(k)} aria-label={k === '<' ? tr('Effacer', 'Delete') : k} className="h-15 rounded-2xl surface border line text-2xl font-bold flex items-center justify-center active:bg-jeemko-yellow active:text-jeemko-navy">{k === '<' ? <Delete className="w-6 h-6" /> : k}</button> : <span key={i} />))}</div>
      {step === 'phone' ? <Btn full size="lg" className="mt-4" disabled={phone.length !== 9} onClick={() => setStep('pin')}>{tr('Continuer', 'Continue')}</Btn> : <Btn full size="lg" tone="ghost" className="mt-4" onClick={() => navigate('account-code')}>{tr('Code oublié ?', 'Forgot code?')}</Btn>}
    </div>
  );
};

/* ---------------------------------------------------------------- K01 */
export const AccountCreatePage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { accounts, registerCustomer } = useStore();
  const tr = useTr();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [err, setErr] = useState<Record<string, string>>({});
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (name.trim().length < 2) x.name = tr('Indiquez votre nom.', 'Enter your name.');
    if (normalizePhone(phone).length !== 9) x.phone = tr('Le numéro doit avoir 9 chiffres.', 'The number must have 9 digits.');
    else if (accounts.some((a) => normalizePhone(a.phone) === normalizePhone(phone))) x.phone = tr('Un compte existe déjà à ce numéro.', 'An account already exists for this number.');
    if (pin.length !== 4) x.pin = tr('Choisissez 4 chiffres.', 'Choose 4 digits.');
    setErr(x);
    if (Object.keys(x).length) return;
    registerCustomer(name, phone, pin, '');
    navigate('account-ready');
  };
  return (
    <Narrow title={tr('Créer un compte', 'Create an account')} text={tr('Pour retrouver vos commandes et vos créations.', 'To find your orders and creations.')} back={() => navigate('account')}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label={tr('Prénom et nom', 'First and last name')} error={err.name}><Input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Awa Diop" /></Field>
        <Field label={tr('Téléphone (+221)', 'Phone (+221)')} error={err.phone}><Input type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="77 000 00 00" /></Field>
        <Field label={tr('Code PIN (4 chiffres)', 'PIN code (4 digits)')} error={err.pin}><Pin autoComplete="new-password" value={pin} onChange={(e) => setPin(pinOnly(e.target.value))} /></Field>
        <Btn type="submit" full size="lg">{tr('Créer mon compte', 'Create my account')}</Btn>
        <Btn full size="lg" tone="outline" onClick={() => navigate('account')}>{tr('J’ai déjà un compte', 'I already have an account')}</Btn>
        <p className="text-xs ink-3 text-center">{tr('Prototype : le compte reste sur cet appareil. N’utilisez pas un code secret personnel.', 'Prototype: the account stays on this device. Do not use a personal secret code.')}</p>
      </form>
    </Narrow>
  );
};

/* ---------------------------------------------------------------- K02, K03, K04 */
export const AccountCodePage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { accounts, updateAccount, signInCustomer, pushToast } = useStore();
  const tr = useTr();
  const [step, setStep] = useState(0);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [typed, setTyped] = useState(['', '', '', '']);
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [err, setErr] = useState('');
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  const ready = useRef<string | null>(null);
  const acc = accounts.find((a) => normalizePhone(a.phone) === normalizePhone(phone) && normalizePhone(phone).length === 9);
  useEffect(() => {
    // Le nouveau code est enregistré : on ouvre le compte.
    if (ready.current && acc?.pin === ready.current && signInCustomer(phone, ready.current)) { ready.current = null; navigate('account-ready'); }
  }, [acc, phone, signInCustomer, navigate]);
  const send = () => {
    if (normalizePhone(phone).length !== 9) return setErr(tr('Le numéro doit avoir 9 chiffres.', 'The number must have 9 digits.'));
    if (!acc) return setErr(tr('Aucun compte à ce numéro.', 'No account for this number.'));
    setErr('');
    setTyped(['', '', '', '']);
    setCode(String(1000 + Math.floor(Math.random() * 9000)));
    setStep(1);
    pushToast('Code envoyé');
  };
  const put = (i: number, v: string) => {
    const d = v.replace(/\D/g, '');
    setErr('');
    setTyped((t) => { const n = [...t]; if (!d) n[i] = ''; else d.slice(0, 4 - i).split('').forEach((c, k) => { n[i + k] = c; }); return n; });
    if (d) boxes.current[Math.min(3, i + d.length)]?.focus();
  };
  if (step === 0) {
    return (
      <Narrow title={tr('Code oublié ?', 'Forgot your code?')} text={tr('Nous vous envoyons un code sur votre téléphone.', 'We send a code to your phone.')} back={() => navigate('account')}>
        <div className="space-y-3"><Field label={tr('Téléphone (+221)', 'Phone (+221)')} error={err}><Input type="tel" inputMode="tel" value={phone} onChange={(e) => { setPhone(e.target.value); setErr(''); }} placeholder="77 000 11 22" /></Field><Btn full size="lg" onClick={send}>{tr('Recevoir par WhatsApp', 'Get it by WhatsApp')}</Btn><Btn full size="lg" tone="outline" onClick={send}>{tr('Recevoir par SMS', 'Get it by SMS')}</Btn></div>
      </Narrow>
    );
  }
  if (step === 1) {
    return (
      <Narrow title={tr('Entrez le code reçu', 'Enter the code')} text={tr(`Envoyé au ${phone}.`, `Sent to ${phone}.`)} back={() => setStep(0)}>
        <form onSubmit={(e) => { e.preventDefault(); if (typed.join('') === code) { setErr(''); setStep(2); } else setErr(tr('Ce code n’est pas le bon.', 'This is not the right code.')); }}>
          <div className="flex justify-center gap-3">{typed.map((v, i) => <input key={i} ref={(el) => { boxes.current[i] = el; }} autoFocus={i === 0} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} aria-label={`${tr('Chiffre', 'Digit')} ${i + 1}`} value={v} onChange={(e) => put(i, e.target.value)} onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === 'Backspace' && !v && i) boxes.current[i - 1]?.focus(); }} className="w-14 h-16 text-center text-2xl font-bold soft border-2 line-strong rounded-xl focus:outline-none focus:border-jeemko-yellow" />)}</div>
          {err && <p role="alert" className="text-sm font-bold accent text-center mt-3">{err}</p>}
          <p className="text-xs ink-3 text-center mt-4">{tr('Prototype : aucun message n’est envoyé. Votre code est', 'Prototype: no message is sent. Your code is')} <strong className="ink tabular-nums">{code}</strong></p>
          <Btn type="submit" full size="lg" className="mt-4" disabled={typed.join('').length < 4}>{tr('Vérifier', 'Check')}</Btn><Btn full size="lg" tone="outline" className="mt-2.5" onClick={send}>{tr('Renvoyer le code', 'Send again')}</Btn>
        </form>
      </Narrow>
    );
  }
  return (
    <Narrow title={tr('Choisissez un nouveau code', 'Choose a new code')} text={tr('4 chiffres faciles à retenir pour vous.', '4 digits that are easy for you to remember.')} back={() => setStep(1)}>
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (p1.length !== 4) return setErr(tr('Choisissez 4 chiffres.', 'Choose 4 digits.')); if (p1 !== p2) return setErr(tr('Les deux codes sont différents.', 'The two codes do not match.')); if (acc) { ready.current = p1; if (acc.pin === p1) { signInCustomer(phone, p1); navigate('account-ready'); } else updateAccount(acc.id, { pin: p1 }, true); } }}>
        <Field label={tr('Nouveau code PIN', 'New PIN code')}><Pin autoComplete="new-password" value={p1} onChange={(e) => { setP1(pinOnly(e.target.value)); setErr(''); }} /></Field>
        <Field label={tr('Confirmer le code', 'Confirm the code')} error={err}><Pin autoComplete="new-password" value={p2} onChange={(e) => { setP2(pinOnly(e.target.value)); setErr(''); }} /></Field>
        <Btn type="submit" full size="lg">{tr('Enregistrer', 'Save')}</Btn>
      </form>
    </Narrow>
  );
};

/* ---------------------------------------------------------------- K05, K06 */
export const AccountReadyPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { accounts, currentAccountId } = useStore();
  const tr = useTr();
  const n = accounts.find((a) => a.id === currentAccountId)?.name.split(' ')[0];
  if (!n) return <AccountPage navigate={navigate} />;
  return <StateCard icon={CircleCheck} tone="ok" title={tr(`C’est prêt, ${n} !`, `All set, ${n}!`)} text={tr('Votre compte est actif. Vos commandes et créations y sont enregistrées.', 'Your account is active. Your orders and creations are saved there.')}><Btn full size="lg" onClick={() => navigate('account')}>{tr('Aller à mon compte', 'Go to my account')}</Btn><Btn full size="lg" tone="outline" onClick={() => navigate('catalog')}>{tr('Continuer mes achats', 'Keep shopping')}</Btn></StateCard>;
};

export const AccountInfoPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { accounts, currentAccountId, updateAccount } = useStore();
  const tr = useTr();
  const a = accounts.find((x) => x.id === currentAccountId);
  const [f, setF] = useState({ name: a?.name || '', phone: a?.phone || '', address: a?.address || '' });
  const [err, setErr] = useState<Record<string, string>>({});
  if (!a) return <AccountPage navigate={navigate} />;
  return (
    <Narrow title={tr('Mes informations', 'My details')} text={tr('Elles servent à préparer vos livraisons.', 'Used to prepare your deliveries.')} back={() => navigate('account')}>
      <form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); const x: Record<string, string> = {}; if (f.name.trim().length < 2) x.name = tr('Indiquez votre nom.', 'Enter your name.'); if (normalizePhone(f.phone).length !== 9) x.phone = tr('Le numéro doit avoir 9 chiffres.', 'The number must have 9 digits.'); else if (accounts.some((o) => o.id !== a.id && normalizePhone(o.phone) === normalizePhone(f.phone))) x.phone = tr('Un compte existe déjà à ce numéro.', 'An account already exists for this number.'); setErr(x); if (!Object.keys(x).length) { updateAccount(a.id, { name: f.name.trim(), phone: f.phone.trim(), address: f.address.trim() }); navigate('account'); } }}>
        <Field label={tr('Prénom et nom', 'First and last name')} error={err.name}><Input autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label={tr('Téléphone (+221)', 'Phone (+221)')} error={err.phone}><Input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label={tr('Adresse de livraison', 'Delivery address')}><Input autoComplete="street-address" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
        <Btn type="submit" full size="lg">{tr('Enregistrer', 'Save')}</Btn>
      </form>
    </Narrow>
  );
};

/* ---------------------------------------------------------------- M01, E10, D06 */
const useCreationOrder = (navigate: Navigate) => {
  const { findProduct, setPendingCreation } = useStore();
  return (c: SavedCreation) => {
    const p = findProduct(c.productId);
    if (!p) return;
    setPendingCreation(toCartItem(p, c.config, 1, priceFor(p, c.config.size)));
    navigate('review-creation');
  };
};
const CreationThumb: React.FC<{ c: SavedCreation; aspect?: string }> = ({ c, aspect }) => {
  const { findProduct, colors } = useStore();
  const p = findProduct(c.productId);
  const color = colors.find((x) => x.id === c.config.colorId);
  return <span className="relative block"><ProductThumb name={c.productName} imageUrl={p && photoFor(p, c.config.colorId)} model3d={p?.model3d || 'stl-custom'} colorHex={color?.hex} aspectClass={aspect} /><span className="absolute bottom-2.5 left-2.5 w-7 h-7 rounded-full border-2 border-white shadow" style={{ backgroundColor: color?.hex }} title={color?.name} /></span>;
};
export const CreationsPage: React.FC<{ navigate: Navigate }> = ({ navigate }) => {
  const { savedCreations } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const detailOf = useItemDetail();
  const order = useCreationOrder(navigate);
  if (!savedCreations.length) return <StateCard icon={Palette} title={tr('Aucune création pour l’instant', 'No creations yet')} text={tr('Personnalisez un objet, il sera gardé ici.', 'Customize an object and it will be kept here.')}><Btn full size="lg" onClick={() => navigate('studio')}>{tr('Ouvrir le Studio 3D', 'Open the 3D Studio')}</Btn><Btn full size="lg" tone="outline" onClick={() => navigate('catalog')}>{tr('Parcourir le catalogue', 'Browse the catalog')}</Btn></StateCard>;
  return (
    <div className="max-w-[73rem] mx-auto px-4 sm:px-6 pt-5 pb-10"><BackBtn /><div className="mt-2"><PageHead title={tr('Mes créations', 'My creations')} text={tr('Vos objets personnalisés sont gardés ici.', 'Your customized objects are kept here.')} /></div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{savedCreations.map((c) => <Card key={c.id} className="overflow-hidden flex flex-col"><button type="button" onClick={() => navigate('creation', { id: c.id })} className="text-left"><CreationThumb c={c} /><span className="block px-4 pt-4"><span className="block font-display font-bold text-[1.0625rem]">{nameOf(c)}</span><span className="block text-xs ink-3">{detailOf(c)}</span></span></button><div className="p-4 mt-auto grid grid-cols-2 gap-2.5"><Btn tone="outline" onClick={() => navigate('studio', { creation: c.id })}>{tr('Reprendre', 'Resume')}</Btn><Btn onClick={() => order(c)}>{tr('Commander', 'Order')}</Btn></div></Card>)}</div>
    </div>
  );
};
export const CreationPage: React.FC<{ id: string; navigate: Navigate }> = ({ id, navigate }) => {
  const { savedCreations, deleteSavedCreation, settings, findProduct, pushToast } = useStore();
  const tr = useTr();
  const nameOf = useItemName();
  const detailOf = useItemDetail();
  const order = useCreationOrder(navigate);
  const [ask, setAsk] = useState(false);
  const c = savedCreations.find((x) => x.id === id);
  if (!c) return <NotFoundPage navigate={navigate} />;
  const p = findProduct(c.productId);
  const link = `${window.location.origin}${window.location.pathname}#/studio?productId=${c.productId}&colorId=${c.config.colorId}`;
  return (
    <div className="max-w-[64rem] mx-auto px-4 sm:px-6 pt-5 pb-10"><BackBtn onClick={() => navigate('creations')} />
      <h1 className="font-display text-[1.875rem] font-extrabold mt-1">{tr('Création sauvegardée', 'Saved creation')}</h1><p className="ink-2 mb-5">{tr('Reprenez-la quand vous voulez, rien n’est perdu.', 'Pick it up whenever you like, nothing is lost.')}</p>
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <Card className="overflow-hidden"><CreationThumb c={c} /><div className="p-4"><p className="font-display font-extrabold text-[1.125rem]">{nameOf(c)}</p><p className="text-sm ink-2">{detailOf(c)}</p></div></Card>
        <Card className="p-5 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5 mb-4"><Info label={c.config.tag ? tr('Étiquette offerte', 'Free label') : tr('Texte gravé', 'Engraved text')}>{c.config.text || (c.config.tag ? 'Logo' : tr('Sans texte', 'No text'))}</Info><Info label={tr('Prix', 'Price')}>{formatFcfa(c.estimatedPrice)}</Info><Info label={tr('Délai', 'Lead time')}>{p?.leadTimeHours || 48} h</Info><Info label={tr('Acompte', 'Deposit')}>{formatFcfa(computeDeposit(c.estimatedPrice, settings.depositPercent))}</Info></div>
          <Btn full size="lg" icon={Palette} onClick={() => navigate('studio', { creation: c.id })}>{tr('Reprendre la personnalisation', 'Resume customizing')}</Btn>
          <Btn full size="lg" tone="navy" icon={Package} onClick={() => order(c)}>{tr('Commander cette création', 'Order this creation')}</Btn>
          <Btn full size="lg" tone="outline" icon={Copy} onClick={async () => { if (await copyText(link)) pushToast('Lien copié'); }}>{tr('Copier le lien', 'Copy the link')}</Btn>
          <Btn full size="lg" tone="danger" icon={Trash2} onClick={() => setAsk(true)}>{tr('Supprimer', 'Delete')}</Btn>
        </Card>
      </div>
      <Dialog open={ask} onClose={() => setAsk(false)} danger icon={Trash2} title={tr('Supprimer définitivement ?', 'Delete for good?')} text={tr('Cette action ne peut pas être annulée.', 'This cannot be undone.')}><Btn full tone="danger" onClick={() => { deleteSavedCreation(c.id); navigate('creations'); }}>{tr('Supprimer', 'Delete')}</Btn><Btn full tone="outline" onClick={() => setAsk(false)}>{tr('Annuler', 'Cancel')}</Btn></Dialog>
    </div>
  );
};
