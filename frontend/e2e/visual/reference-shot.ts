// Capture d'un écran : comparée à sa référence quand une passe de références (Build A du README) a tourné
// sur ce système ; sinon jointe au rapport et annotée, pour qu'une copie neuve du dépôt ne soit pas rouge
// faute de référence. Si le dossier de références existe, une référence manquante reste un échec.
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

export const MISSING_REFERENCE = 'référence absente';

export async function expectReferenceShot(page: Page, name: string): Promise<void> {
  const info = test.info();
  const referenceDir = dirname(info.snapshotPath(name, { kind: 'screenshot' }));
  const writingReferences = info.config.updateSnapshots === 'all' || info.config.updateSnapshots === 'changed';
  if (writingReferences || existsSync(referenceDir)) {
    await expect(page).toHaveScreenshot(name, { fullPage: true });
    return;
  }
  info.annotations.push({
    type: MISSING_REFERENCE,
    description: `${name} : aucune référence sur ce système, capture jointe sans comparaison (README, Build A).`,
  });
  await info.attach(name, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
}
