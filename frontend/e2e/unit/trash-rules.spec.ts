import { test, expect } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  OWNER_TRASHABLE_STATUSES,
  canEmptyTrash,
  canMoveToTrash,
  isGoneFromTrash,
  isPurgeProtected,
  isRestoreReservedToAdmin,
} from '../../lib/trashRules';

test.describe('Corbeille : actions définitives possibles', () => {
  test('signé et archivé sont protégés, les autres statuts non', () => {
    expect(isPurgeProtected({ status: 'signed' })).toBe(true);
    expect(isPurgeProtected({ status: 'archived' })).toBe(true);
    expect(isPurgeProtected({ status: 'draft' })).toBe(false);
    expect(isPurgeProtected({ status: 'validated' })).toBe(false);
    for (const status of ['in_review', 'rejected', 'returned'] as const) {
      expect(isPurgeProtected({ status }), status).toBe(false);
    }
  });

  test('« Vider » masqué quand il ne reste que des documents protégés', () => {
    expect(canEmptyTrash([{ status: 'signed' }, { status: 'archived' }], 2)).toBe(false);
    expect(canEmptyTrash([{ status: 'signed' }, { status: 'draft' }], 2)).toBe(true);
    expect(canEmptyTrash([], 0)).toBe(false);
  });

  test('« Vider » gardé tant que toutes les pages ne sont pas chargées', () => {
    expect(canEmptyTrash([{ status: 'signed' }], 51)).toBe(true);
  });
});

test.describe('Corbeille : document disparu', () => {
  test('seul un 404 retire la ligne', () => {
    expect(isGoneFromTrash({ status: 404 })).toBe(true);
    expect(isGoneFromTrash({ status: 403 })).toBe(false);
    expect(isGoneFromTrash({ status: 500 })).toBe(false);
    expect(isGoneFromTrash(new Error('réseau'))).toBe(false);
    expect(isGoneFromTrash(null)).toBe(false);
  });

  test('restaurer : réservé à l’administrateur si quelqu’un d’autre a retiré le document', () => {
    expect(isRestoreReservedToAdmin({ deleted_by: 'moi' }, 'moi', false)).toBe(false);
    expect(isRestoreReservedToAdmin({ deleted_by: 'admin' }, 'moi', false)).toBe(true);
    expect(isRestoreReservedToAdmin({ deleted_by: 'admin' }, 'moi', true)).toBe(false);
    expect(isRestoreReservedToAdmin({ deleted_by: null }, 'moi', false)).toBe(false);
  });
});

test.describe('Fiche : bouton « Mettre à la corbeille » (règle de DELETE /documents/{id})', () => {
  const NONE = { delete: false, deleteOwn: false, trashOwn: false };
  const ALL_STATUSES = ['draft', 'in_review', 'validated', 'signed', 'archived', 'rejected', 'returned'] as const;
  const mine = (status: (typeof ALL_STATUSES)[number]) => ({ owner_id: 'moi', status });
  const theirs = (status: (typeof ALL_STATUSES)[number]) => ({ owner_id: 'autre', status });

  test('lecteur ou auditeur (aucun droit) : jamais, même sur son propre brouillon', () => {
    for (const status of ALL_STATUSES) {
      expect(canMoveToTrash(mine(status), 'moi', NONE), status).toBe(false);
    }
  });

  test('administrateur (delete) : tout statut, document de quelqu’un d’autre compris', () => {
    for (const status of ALL_STATUSES) {
      expect(canMoveToTrash(theirs(status), 'moi', { ...NONE, delete: true }), status).toBe(true);
    }
  });

  test('propriétaire avec trash_own : seulement brouillon, rejeté ou renvoyé', () => {
    for (const status of ALL_STATUSES) {
      const expected = ['draft', 'rejected', 'returned'].includes(status);
      expect(canMoveToTrash(mine(status), 'moi', { ...NONE, trashOwn: true }), status).toBe(expected);
    }
  });

  test('propriétaire avec delete_own : même règle de statut', () => {
    expect(canMoveToTrash(mine('draft'), 'moi', { ...NONE, deleteOwn: true })).toBe(true);
    expect(canMoveToTrash(mine('in_review'), 'moi', { ...NONE, deleteOwn: true })).toBe(false);
    expect(canMoveToTrash(mine('validated'), 'moi', { ...NONE, deleteOwn: true })).toBe(false);
  });

  test('trash_own ou delete_own sur le document de quelqu’un d’autre : jamais', () => {
    const own = { delete: false, deleteOwn: true, trashOwn: true };
    expect(canMoveToTrash(theirs('draft'), 'moi', own)).toBe(false);
  });

  test('identifiant inconnu (profil pas encore chargé) : pas de bouton sans delete', () => {
    const own = { delete: false, deleteOwn: true, trashOwn: true };
    expect(canMoveToTrash({ owner_id: '', status: 'draft' }, undefined, own)).toBe(false);
    expect(canMoveToTrash({ owner_id: '', status: 'draft' }, '', own)).toBe(false);
  });
});

// Garde-fou contre la dérive : la liste de l'écran reste celle du serveur. Ignoré si les sources du serveur sont absentes.
const DOCUMENTS_PY = join(
  dirname(fileURLToPath(import.meta.url)),
  '..', '..', '..', 'backend', 'app', 'api', 'v1', 'endpoints', 'documents.py',
);

test('statuts modifiables du propriétaire : identiques à OWNER_MUTABLE_STATUSES du serveur', () => {
  test.skip(!existsSync(DOCUMENTS_PY), 'sources du serveur absentes');
  const line = readFileSync(DOCUMENTS_PY, 'utf8').match(/^OWNER_MUTABLE_STATUSES\s*=\s*\{([^}]*)\}/m);
  expect(line).not.toBeNull();
  const server = [...(line?.[1] ?? '').matchAll(/"([a-z_]+)"/g)].map((m) => m[1]).sort();
  expect([...OWNER_TRASHABLE_STATUSES].sort()).toEqual(server);
});
