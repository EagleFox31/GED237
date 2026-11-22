/**
 * Sous-protocole d'authentification du WebSocket des notifications (V1.1, accord du PO du 22/11).
 * Le jeton voyage dans l'en-tête `Sec-WebSocket-Protocol` (`ged.bearer, <jeton>`), jamais dans l'adresse :
 * une adresse avec jeton finit dans les journaux des proxys et l'historique du navigateur.
 * Le serveur doit renvoyer `ged.bearer` à l'acceptation, sinon le navigateur refuse la connexion.
 */
export const NOTIFICATIONS_SUBPROTOCOL = 'ged.bearer';

/** Sous-protocoles proposés au serveur. Un JWT (base64url) est un jeton HTTP valide : rien à encoder. */
export const notificationsSocketProtocols = (token: string): string[] => [NOTIFICATIONS_SUBPROTOCOL, token];

/**
 * Adresse du WebSocket des notifications, toujours absolue et sans jeton.
 *
 * `VITE_API_URL` vaut `/api/v1` derrière le proxy (compose, image) : une adresse relative
 * passée à `new WebSocket` lève une SyntaxError sur Chrome < 125 et Firefox < 124.
 * On la résout donc contre l'adresse de la page, puis http → ws et https → wss.
 * Une adresse déjà absolue (http, https, ws, wss) garde son hôte et son port.
 */
export const notificationsSocketUrl = (apiUrl: string, pageHref: string): string => {
  const url = new URL(`${apiUrl.replace(/\/+$/, '')}/notifications/ws`, pageHref);
  url.protocol = url.protocol === 'https:' || url.protocol === 'wss:' ? 'wss:' : 'ws:';
  return url.href;
};

export type CreateSocket = (url: string, protocols: string[]) => WebSocket;

/**
 * Ouvre le WebSocket, ou renvoie `null` si l'adresse, le jeton ou le navigateur le refuse.
 * Le temps réel est un bonus : la liste se rafraîchit déjà toute seule, donc une panne
 * ici ne doit jamais casser la page. Pas de message à l'utilisateur ni de nouvel essai,
 * et le jeton n'est jamais journalisé.
 */
export const openNotificationsSocket = (
  apiUrl: string,
  pageHref: string,
  token: string,
  create: CreateSocket = (url, protocols) => new WebSocket(url, protocols),
): WebSocket | null => {
  try {
    return create(notificationsSocketUrl(apiUrl, pageHref), notificationsSocketProtocols(token));
  } catch {
    console.warn('Notifications en temps réel indisponibles : la liste reste rafraîchie périodiquement.');
    return null;
  }
};

/**
 * Corps de l'effet de `useNotifications`, hors React pour être testé sans navigateur.
 * Sans jeton ou si l'ouverture échoue : rien à fermer, et aucun nouvel essai.
 * Si le serveur accepte avec un autre sous-protocole que `ged.bearer`, la socket est fermée.
 * Renvoie la fonction de nettoyage de l'effet.
 */
export const subscribeToNotifications = (
  apiUrl: string,
  pageHref: string,
  token: string | null,
  onNotification: (data: unknown) => void,
  create?: CreateSocket,
): (() => void) | undefined => {
  if (!token) return undefined;
  const socket = openNotificationsSocket(apiUrl, pageHref, token, create);
  if (!socket) return undefined;
  socket.onopen = () => {
    if (socket.protocol !== NOTIFICATIONS_SUBPROTOCOL) {
      console.warn('Notifications en temps réel refusées par le serveur : la liste reste rafraîchie périodiquement.');
      socket.close();
      return;
    }
    console.log('Notification WebSocket connected');
  };
  socket.onmessage = (event: MessageEvent) => {
    try {
      onNotification(JSON.parse(event.data));
    } catch (err) {
      console.error('Failed to parse WebSocket message', err);
    }
  };
  socket.onclose = () => console.log('Notification WebSocket closed');
  return () => socket.close();
};
