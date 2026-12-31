import React from 'react';
import { LoaderCircle, WifiOff } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { Navigate } from '../../types/jeemko';
import { Btn, StateCard, useTr } from '../shared/ui';
import { TrackSearchPage } from './TrackingPages';

/** La commande n’est pas sur cet appareil : on la lit avec son lien secret, sinon on demande le téléphone. */
export const MissingOrder: React.FC<{ code: string; navigate: Navigate }> = ({ code, navigate }) => {
  const { orderLookup, retryLookup } = useStore();
  const tr = useTr();
  if (orderLookup === 'lecture') return <StateCard icon={LoaderCircle} spin title={tr('Ouverture de votre commande…', 'Opening your order…')} text={tr('Nous demandons son avancement à l’atelier.', 'Asking the workshop for its progress.')} />;
  if (orderLookup === 'panne') return <StateCard icon={WifiOff} title={tr('Connexion impossible', 'Cannot connect')} text={tr('Vérifiez votre connexion, puis réessayez.', 'Check your connection, then try again.')}><Btn full size="lg" onClick={() => void retryLookup()}>{tr('Réessayer', 'Try again')}</Btn></StateCard>;
  return <TrackSearchPage navigate={navigate} initialCode={code} />;
};
