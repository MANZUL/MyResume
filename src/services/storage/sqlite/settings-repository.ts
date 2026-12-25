import type { SettingsRepository } from '../../../domain/ports/repositories';
import type { PaperSize } from '../../../domain/render/render-html';
import { isLanguage, type Language } from '../../../domain/i18n/languages';
import type { SqlDatabase } from './sql';

const APP_LANGUAGE = 'app_language';
const PAPER_SIZE = 'paper_size';

export class SqliteSettingsRepository implements SettingsRepository {
  constructor(
    private readonly db: SqlDatabase,
    private readonly now: () => number = Date.now,
  ) {}

  private async read(key: string): Promise<string | null> {
    return (await this.db.get<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', [key]))?.value ?? null;
  }

  private async write(key: string, value: string): Promise<void> {
    await this.db.run(
      `INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
      [key, value, this.now()],
    );
  }

  /** An unknown stored value counts as "not chosen", so the device language applies again. */
  async getAppLanguage(): Promise<Language | null> {
    const value = await this.read(APP_LANGUAGE);
    return isLanguage(value) ? value : null;
  }

  async setAppLanguage(language: Language): Promise<void> {
    await this.write(APP_LANGUAGE, language);
  }

  async getPaperSize(): Promise<PaperSize | null> {
    const value = await this.read(PAPER_SIZE);
    return value === 'letter' || value === 'a4' ? value : null;
  }

  async setPaperSize(size: PaperSize): Promise<void> {
    await this.write(PAPER_SIZE, size);
  }
}
