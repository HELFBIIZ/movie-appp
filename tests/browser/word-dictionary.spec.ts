import { expect, test } from '@playwright/test';
import { openLocal } from './learning-fixtures';

test('destroyed opens immediately without a provider and can be saved and recalled on mobile', async ({
  page,
}) => {
  let lookups = 0;
  await page.route('**/api/learning/word?**', (route) => {
    lookups++;
    return route.fulfill({ status: 503 });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await openLocal(page, 'WEBVTT\n\n00:01.000 --> 00:04.000\nThe storm destroyed the house.\n');
  await page.getByRole('button', { name: 'destroyed — утгыг харах', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('сүйтгэсэн; устгасан; сүйдсэн');
  await dialog.getByText('Өөр жишээ · утга засах', { exact: true }).click();
  await expect(dialog).toContainText('Шуурга байшинг сүйтгэсэн.');
  await dialog.getByRole('button', { name: 'Энэ үгийг суръя', exact: true }).click();
  await dialog.getByRole('button', { name: 'сүйтгэсэн; устгасан; сүйдсэн', exact: true }).click();
  await expect(dialog).toContainText('Зөв саналаа!');
  expect(lookups).toBe(0);
});

test('untranslated dictionary definition is labelled in English and cannot create a false Mongolian quiz', async ({
  page,
}) => {
  await page.route('**/api/learning/word?**', (route) =>
    route.fulfill({
      json: {
        word: 'apricot',
        baseWord: 'apricot',
        meaning: '',
        definition: 'An Asian tree with edible fruit.',
        source: 'wordnet',
        contextual: false,
        tip: '',
        example: '',
        translation: '',
      },
    }),
  );
  await openLocal(page, 'WEBVTT\n\n00:01.000 --> 00:04.000\nAn apricot tree grows here.\n');
  await page.getByRole('button', { name: 'apricot — утгыг харах', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Англи тайлбар');
  await expect(dialog).toContainText('An Asian tree with edible fruit.');
  const save = dialog.getByRole('button', { name: 'Энэ үгийг суръя', exact: true });
  await expect(save).toBeDisabled();
  await dialog.getByText('Өөр жишээ · утга засах', { exact: true }).click();
  await expect(
    dialog.getByRole('link', { name: 'Толь · MonWN / WordNet · эх сурвалж' }),
  ).toHaveAttribute('href', '/dictionary-sources');
  await dialog.getByLabel('Утга засах', { exact: true }).fill('English only');
  await expect(save).toBeDisabled();
  await dialog.getByLabel('Утга засах', { exact: true }).fill('чангаанз');
  await expect(save).toBeEnabled();
  await save.click();
  await dialog.getByRole('button', { name: 'чангаанз', exact: true }).click();
  await expect(dialog).toContainText('Зөв саналаа!');
});
