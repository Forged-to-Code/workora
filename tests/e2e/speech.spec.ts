import { expect, test, type Page } from '@playwright/test';

type MockSpeechWindow = Window & {
  activeSpeech: {
    lang: string;
    stopped: boolean;
    aborted: boolean;
    onstart: () => void;
    onresult: (event: { results: { isFinal: boolean; 0: { transcript: string } }[] }) => void;
    onerror: (event: { error: string }) => void;
    onend: () => void;
  };
};

async function mockSpeechRecognition(page: Page) {
  await page.addInitScript(() => {
    class MockRecognition {
      lang = '';
      stopped = false;
      aborted = false;

      start() {
        Object.defineProperty(window, 'activeSpeech', { configurable: true, value: this });
      }

      stop() {
        this.stopped = true;
      }

      abort() {
        this.aborted = true;
      }
    }

    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: undefined });
    Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: MockRecognition });
  });
}

test('reviews browser speech before searching for matching jobs', async ({ page }) => {
  await mockSpeechRecognition(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Speak to find a job/ }).click();
  await expect(page.getByRole('button', { name: /Cancel voice input/ })).toBeVisible();

  const language = await page.evaluate(() => {
    const speech = (window as MockSpeechWindow).activeSpeech;
    speech.onstart();
    speech.onresult({ results: [{ isFinal: false, 0: { transcript: 'Find electrician jobs' } }] });
    return speech.lang;
  });
  expect(language).toBe('en-IN');
  const command = page.getByRole('textbox', { name: 'Job command' });
  const search = page.getByRole('button', { name: /Find matching jobs/ });
  await expect(command).toHaveValue('Find electrician jobs');
  await expect(search).toBeDisabled();
  await page.getByRole('button', { name: /Stop listening/ }).click();

  const transcript = 'Find electrician jobs within 5 km of Vajarahalli paying 800 rupees a day.';
  const stopped = await page.evaluate(text => {
    const speech = (window as MockSpeechWindow).activeSpeech;
    speech.onresult({ results: [{ isFinal: true, 0: { transcript: text } }] });
    speech.onend();
    return speech.stopped;
  }, transcript);
  expect(stopped).toBe(true);
  await expect(command).toHaveValue(transcript);
  await expect(command).toBeEditable();
  await expect(page.getByRole('status').filter({ hasText: 'Transcript ready' })).toBeVisible();
  await expect(page).not.toHaveURL(/#\/jobs/);

  await search.click();
  await expect(page).toHaveURL(/#\/jobs/);
  await expect(page.getByLabel('Minimum wage')).toHaveValue('800');
  await expect(page.getByLabel('Wage period')).toHaveValue('day');
  await expect(page.locator('.job-card').first()).toContainText('Electrician');
});

test('preserves the draft after denial and cancels capture on navigation', async ({ page }) => {
  await mockSpeechRecognition(page);
  await page.goto('/#/jobs');
  await page.getByLabel('Language').selectOption('hi');
  const command = page.getByRole('textbox', { name: 'Job command' });
  await command.fill('Find plumber jobs');
  const microphone = page.getByRole('button', { name: /Start voice input/ });
  await microphone.click();

  const language = await page.evaluate(() => {
    const speech = (window as MockSpeechWindow).activeSpeech;
    speech.onerror({ error: 'not-allowed' });
    speech.onend();
    return speech.lang;
  });
  expect(language).toBe('hi-IN');
  await expect(page.getByText(/Microphone access was blocked/)).toBeVisible();
  await expect(command).toHaveValue('Find plumber jobs');
  await expect(command).toBeEditable();

  await microphone.click();
  await page.getByRole('navigation').getByRole('link', { name: 'About' }).click();
  await expect(page).toHaveURL(/#\/about/);
  await expect.poll(() => page.evaluate(() => (window as MockSpeechWindow).activeSpeech.aborted)).toBe(true);
});

test('focuses the editable command when speech recognition is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['SpeechRecognition', 'webkitSpeechRecognition']) {
      Object.defineProperty(window, name, { configurable: true, value: undefined });
    }
  });
  await page.goto('/#/jobs');
  await page.getByRole('button', { name: /Start voice input/ }).click();
  await expect(page.getByText(/This browser does not support voice input/)).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Job command' })).toBeFocused();
  await expect(page.getByRole('button', { name: /Dictation help/ })).toHaveAttribute('aria-expanded', 'true');
});
