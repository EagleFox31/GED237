// Brouillon soumis alors qu'un circuit est déjà ouvert : le serveur répond 409 avec un message technique
// en anglais. L'utilisateur doit lire une phrase courte en français, jamais le texte brut du serveur.
// Mode d'emploi : e2e/visual/README.md.
import { expect, test } from '@playwright/test';
import type { Document, WorkflowValidator } from '../../types';
import type { UserProfile } from '../../stores/authStore';
import { mockApi, signInAs, tenantAdminProfile } from './api-mock';
import { expectAllMocked } from './screen-guard';

const STAMP = '2026-01-15T09:00:00+00:00';
const DOC_ID = 'visual-draft-1';
const SERVER_DETAIL = 'This document already has an active workflow';

const collaborator = {
  ...tenantAdminProfile,
  id: 'collab',
  label: 'Collaborateur',
  backendRole: 'collaborator',
  backendRoleLabel: 'Collaborateur',
} satisfies UserProfile;

const draft = {
  id: DOC_ID,
  title: 'Note de service - brouillon',
  tenant_id: 'visual-tenant',
  org_unit_id: null,
  owner_id: 'visual-owner',
  file_path: 'visual/note.pdf',
  file_type: 'pdf',
  file_size: 512,
  mime_type: 'application/pdf',
  document_category_id: null,
  category_code: null,
  category_name: null,
  tags: [],
  status: 'draft',
  current_version_number: '1',
  current_version_id: 'visual-draft-version-1',
  created_at: STAMP,
  updated_at: STAMP,
} satisfies Document;

const validator = { id: 'visual-manager', full_name: 'Chef de service' } satisfies WorkflowValidator;
const validators = [validator];

test('brouillon déjà en circuit (409) : message court en français, pas le texte du serveur', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const unmocked = await mockApi(page);
  await page.route(/\/api\/v1\/documents\/?(\?|$)/, (route) => route.fulfill({ json: [draft] }));
  await page.route(/\/api\/v1\/workflows\/validators(\?|$)/, (route) => route.fulfill({ json: validators }));
  await page.route(/\/api\/v1\/authz\/me\/permissions(\?|$)/, (route) => route.fulfill({ json: {} }));
  let posted = 0;
  await page.route(new RegExp(`/api/v1/workflows/document/${DOC_ID}/steps$`), (route) => {
    posted += 1;
    return route.fulfill({ status: 409, json: { detail: SERVER_DETAIL } });
  });

  await signInAs(page, collaborator);
  await page.goto('dashboard');
  const card = page.getByTestId('draft-card').filter({ hasText: draft.title });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Soumettre', exact: true }).click();
  await page.getByLabel('Valideur').selectOption(validator.id);
  await page.getByRole('button', { name: 'Soumettre au visa' }).click();

  await expect(page.getByText("Ce document ne peut plus être soumis : il est déjà en validation ou a changé d'état.")).toBeVisible();
  await expect(page.getByText(SERVER_DETAIL)).toHaveCount(0);
  expect(posted).toBe(1);

  const path = testInfo.outputPath('brouillon-409.png');
  await page.screenshot({ path });
  await testInfo.attach('brouillon-409.png', { path, contentType: 'image/png' });
  expectAllMocked(unmocked);
});
