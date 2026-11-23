// Profils qui ouvrent les rapports : même règle pour l'entrée de menu (Sidebar) et pour la route (App).
// Confort d'interface : l'API fait foi (backend/app/services/reports_scope.py) ; collaborateur et lecteur
// y sont refusés, donc ni entrée ni page pour eux.
export const REPORTS_PROFILES: ReadonlyArray<string> = ['super', 'tenant', 'unit', 'manager', 'audit'];

export const REPORTS_DENIED_MESSAGE = "Vous n'avez pas accès aux rapports.";

export const canOpenReports = (profileId?: string): boolean => !!profileId && REPORTS_PROFILES.includes(profileId);
