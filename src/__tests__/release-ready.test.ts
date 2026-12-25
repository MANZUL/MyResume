import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SAMPLE_RESUME } from '../domain/resume/sample-data';
import { ResumeLibrary } from '../services/storage/resume-library';
import { initializeDatabase, type AppDatabase } from '../services/storage/sqlite/database';
import { serialized } from '../services/storage/sqlite/serialize';
import type { SqlDatabase } from '../services/storage/sqlite/sql';
import { openTestDatabase, tempDir, testId, type TestDatabase } from './helpers/node-sqlite';

// Phase 21: what first users would hit. Keyboard, accidental removal, deleting all data, the
// remembered paper size and the iOS privacy manifest.

const SRC = join(__dirname, '..');
const ROOT = join(SRC, '..');
const read = (path: string) => readFileSync(join(SRC, path), 'utf8');

let dir: ReturnType<typeof tempDir>;
let db: TestDatabase;
let app: AppDatabase;

beforeEach(async () => {
  dir = tempDir();
  db = openTestDatabase(dir.file('app.db'));
  app = await initializeDatabase(db, { newId: testId });
});
afterEach(async () => {
  await db.close();
  dir.cleanup();
});

const TABLES = ['resumes', 'target_jobs', 'export_records', 'local_profile'];
const rows = (table: string) => Number((db.raw.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n);

async function fill() {
  const library = new ResumeLibrary(app.resumes, { newId: testId });
  await library.load();
  const resume = library.create(SAMPLE_RESUME, 'Mine');
  await library.flush();
  await app.targetJobs.save({ resumeId: resume.id, title: 'Engineer', company: '', description: 'Python', updatedAt: 1 });
  await app.exportRecords.add({ resumeId: resume.id, templateId: resume.templateId, exportType: 'pdf', outcome: 'succeeded', accessReason: 'free', errorMessage: null });
  await app.profile.save({ ...(await app.profile.get()), name: 'Jane Doe' });
  await app.settings.setAppLanguage('fr');
  await app.settings.setPaperSize('a4');
  return library;
}

describe('delete all my data', () => {
  it('empties every table with user data, keeps the settings, and the open library is empty too', async () => {
    const library = await fill();
    for (const table of TABLES) expect(rows(table), table).toBe(1);
    library.update(library.getAll()[0].id, { title: 'Typed just now' }); // pending: must not be written back later
    await library.runExclusive(() => app.backup.eraseAll(), { reload: true });
    await library.flush();
    for (const table of TABLES) expect(rows(table), table).toBe(0);
    expect(library.getAll()).toEqual([]);
    expect(library.getActiveId()).toBeNull();
    expect(await app.settings.getAppLanguage()).toBe('fr');
    expect(await app.settings.getPaperSize()).toBe('a4');
    // The app is usable straight away.
    library.create(SAMPLE_RESUME, 'New');
    await library.flush();
    expect(rows('resumes')).toBe(1);
  });

  it('covers every table: a table added later must be erased or named here as a setting', () => {
    const all = (db.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[]).map((t) => t.name);
    expect(all.sort()).toEqual([...TABLES, 'app_settings'].sort());
  });

  it('is all or nothing: a failure at any statement deletes nothing', async () => {
    await fill();
    for (let failAt = 1; failAt <= TABLES.length; failAt += 1) {
      let count = 0;
      const failing: SqlDatabase = {
        ...db,
        transaction: (fn) =>
          db.transaction((tx) =>
            fn({
              ...tx,
              run: (sql, params) => {
                count += 1;
                return count === failAt ? Promise.reject(new Error('disk')) : tx.run(sql, params);
              },
            }),
          ),
      };
      const broken = await initializeDatabase(failing, { newId: testId });
      await expect(broken.backup.eraseAll()).rejects.toThrow('disk');
      for (const table of TABLES) expect(rows(table), `${table} after failure ${failAt}`).toBe(1);
    }
  });

  it('asks first, and removes temporary export and backup files', () => {
    const screen = read('features/privacy/PrivacyScreen.tsx');
    expect(screen).toMatch(/onPress=\{confirmErase\}/);
    expect(screen).toMatch(/style: 'destructive', onPress: \(\) => void erase\(\)/);
    const service = read('services/erase/use-erase-all.ts');
    expect(service).toMatch(/purgeExportArtifacts\(\);\s*purgeBackupFiles\(\);/);
  });
});

describe('typing does not fight the database', () => {
  it('store functions keep their identity when a resume changes (they are effect dependencies)', () => {
    const store = read('services/storage/resume-store.tsx');
    const actions = store.slice(store.indexOf('const actions = useMemo'), store.indexOf('const value = useMemo'));
    expect(actions).toMatch(/setActive:/);
    expect(actions).toMatch(/flush:/);
    expect(actions.trim()).toMatch(/\[library\],\s*\);$/);
  });

  it('marking the current resume again does nothing; a failed attempt is tried again', async () => {
    let calls = 0;
    let fail = true;
    const library = new ResumeLibrary(
      {
        list: () => app.resumes.list(),
        get: (id) => app.resumes.get(id),
        create: (r) => app.resumes.create(r),
        save: (r) => app.resumes.save(r),
        delete: (id) => app.resumes.delete(id),
        getActiveId: () => app.resumes.getActiveId(),
        setActive: async (id) => {
          calls += 1;
          if (fail) throw new Error('locked');
          await app.resumes.setActive(id);
        },
      },
      { newId: testId },
    );
    const { id } = library.create(SAMPLE_RESUME, 'Mine');
    await library.setActive(id);
    fail = false;
    await library.setActive(id);
    await library.setActive(id);
    expect(calls).toBe(2);
    expect(await app.resumes.getActiveId()).toBe(id);
    // Deleting it and choosing another still reaches the database.
    const other = library.create(SAMPLE_RESUME, 'Other');
    await library.remove(id);
    await library.setActive(other.id);
    expect(await app.resumes.getActiveId()).toBe(other.id);
  });

  /** Like expo-sqlite on a phone: a transaction runs on its own connection to the same file. */
  const deviceLike = (path: string): SqlDatabase => {
    const main = openTestDatabase(path);
    return {
      ...main,
      async transaction(fn) {
        const own = openTestDatabase(path);
        try {
          return await own.transaction(fn);
        } finally {
          await own.close();
        }
      },
    };
  };
  const collide = async (target: SqlDatabase) => {
    const slow = target.transaction(async (tx) => {
      await tx.run("INSERT INTO app_settings VALUES ('a', '1', 1)");
      await new Promise((resolve) => setTimeout(resolve, 20));
      await tx.run("INSERT INTO app_settings VALUES ('b', '1', 1)");
    });
    await new Promise((resolve) => setTimeout(resolve, 5));
    return Promise.allSettled([slow, target.run("INSERT INTO app_settings VALUES ('c', '1', 1)")]);
  };

  it('a save during a transaction waits its turn instead of failing with "database is locked"', async () => {
    const raw = deviceLike(dir.file('app.db'));
    // Without the queue the collision is real:
    expect((await collide(raw))[1]).toMatchObject({ status: 'rejected', reason: { message: expect.stringMatching(/locked/) } });
    db.raw.exec('DELETE FROM app_settings');
    const safe = serialized(raw);
    expect((await collide(safe)).map((r) => r.status)).toEqual(['fulfilled', 'fulfilled']);
    expect(rows('app_settings')).toBe(3);
    // One failure does not block what comes after it.
    await expect(safe.run('NOT SQL')).rejects.toThrow();
    await safe.run('DELETE FROM app_settings');
    expect(rows('app_settings')).toBe(0);
    await safe.close();
    expect(read('services/storage/expo-database.ts')).toMatch(/serialized\(adapt\(/);
  });
});

describe('paper size is remembered', () => {
  it('survives a restart; nothing saved or an unknown value means "not chosen"', async () => {
    expect(await app.settings.getPaperSize()).toBeNull();
    await app.settings.setPaperSize('a4');
    await db.close();
    db = openTestDatabase(dir.file('app.db'));
    app = await initializeDatabase(db, { newId: testId });
    expect(await app.settings.getPaperSize()).toBe('a4');
    db.raw.exec("UPDATE app_settings SET value = 'tabloid' WHERE key = 'paper_size'");
    expect(await app.settings.getPaperSize()).toBeNull();
  });
});

describe('keyboard', () => {
  const walk = (path: string): string[] =>
    readdirSync(path).flatMap((name) => {
      const file = join(path, name);
      return statSync(file).isDirectory() ? walk(file) : file.endsWith('.tsx') ? [file] : [];
    });

  it('every screen goes through KeyboardScreen, which acts on Android too and adds the header height', () => {
    const shared = read('ui/KeyboardScreen.tsx');
    expect(shared).toMatch(/behavior="padding" keyboardVerticalOffset=\{headerHeight\}/);
    for (const file of walk(join(SRC, 'features'))) {
      expect(readFileSync(file, 'utf8'), relative(SRC, file)).not.toMatch(/KeyboardAvoidingView/);
    }
    for (const screen of ['editor/EditorScreen', 'tools/ToolsScreen', 'preview/PreviewScreen', 'import/ImportScreen']) {
      expect(read(`features/${screen}.tsx`), screen).toMatch(/<KeyboardScreen/);
    }
    // The iOS sheet uses the ScrollView's own handling instead.
    expect(read('features/import/ImportScreen.tsx')).toMatch(/<KeyboardScreen modal>\s*<ScrollView automaticallyAdjustKeyboardInsets/);
  });
});

describe('text is not lost by one tap', () => {
  it('removing an entry or a line that has text asks first; empty ones go at once', () => {
    const editor = read('features/editor/EditorScreen.tsx');
    expect(editor).toMatch(/\.some\(\(text\) => text\.trim\(\)\)\) confirmRemove\(remove\);\s*else remove\(\);/);
    expect(editor).toMatch(/danger onPress=\{\(\) => removeEntry\(key, index\)\}/);
    expect(read('ui/components.tsx')).toMatch(/if \(item\.trim\(\)\) confirmRemove\(remove\);\s*else remove\(\);/);
  });

  it('the cover letter stays mounted while another tool is open', () => {
    expect(read('features/tools/ToolsScreen.tsx')).toMatch(/display: tool === 'letter' \? 'flex' : 'none' \}\}>\s*<LetterTool/);
  });
});

describe('button labels', () => {
  it('every button passes its title as an explicit label, so Android drops "busy" after loading', () => {
    // React Native only rewrites the spoken text when it is not empty; without a label "busy" stays for good.
    expect(read('ui/components.tsx')).toMatch(/accessibilityLabel=\{accessibilityLabel \?\? title\}\s*accessibilityState=\{\{ disabled: isDisabled, busy: loading \}\}/);
  });
});

describe('iOS privacy manifest', () => {
  it('declares no tracking or collection, and every required-reason API the installed libraries declare', () => {
    const manifest = JSON.parse(readFileSync(join(ROOT, 'app.json'), 'utf8')).expo.ios.privacyManifests;
    expect(manifest.NSPrivacyTracking).toBe(false);
    expect(manifest.NSPrivacyTrackingDomains).toEqual([]);
    expect(manifest.NSPrivacyCollectedDataTypes).toEqual([]);
    const declared = new Set(manifest.NSPrivacyAccessedAPITypes.flatMap((t: { NSPrivacyAccessedAPITypeReasons: string[] }) => t.NSPrivacyAccessedAPITypeReasons));
    const files = execFileSync('find', [join(ROOT, 'node_modules'), '-name', 'PrivacyInfo.xcprivacy'], { encoding: 'utf8' }).trim().split('\n');
    expect(files.length).toBeGreaterThan(3);
    for (const file of files) {
      for (const [, reason] of readFileSync(file, 'utf8').matchAll(/<string>([0-9A-F]{4}\.\d)<\/string>/g)) expect(declared.has(reason), `${relative(ROOT, file)}: ${reason}`).toBe(true);
    }
  });
});
