const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'VIDASS - יומן שדה דיגיטלי לגיל הרך (2).html'), 'utf8');
const start = html.indexOf('        function importBackupJSON(e) {');
const end = html.indexOf('        function showToast(', start);
assert.ok(start !== -1 && end !== -1, 'Backup import function must exist');

function importBackup(current, incoming) {
    let saved;
    let message;
    class FileReader {
        readAsText(file) {
            this.result = JSON.stringify(file);
            this.onload();
        }
    }
    const context = {
        FileReader,
        STORAGE_KEY: 'test',
        loadStore: () => current,
        localStorage: { setItem: (key, value) => { saved = JSON.parse(value); } },
        window: { onload: () => {} },
        showToast: text => { message = text; }
    };
    const run = vm.runInNewContext(`${html.slice(start, end)}; importBackupJSON`, context);
    run({ target: { files: [{ store: incoming }], value: 'backup.json' } });
    assert.equal(message, 'הגיבוי יובא בהצלחה.');
    return saved;
}

function loadAndSaveDraft(store) {
    let stored = JSON.stringify(store);
    const elements = {};
    const context = {
        STORAGE_KEY: 'test',
        localStorage: {
            getItem: () => stored,
            setItem: (key, value) => { stored = value; }
        },
        document: {
            getElementById: id => elements[id] ||= { value: '', style: {} }
        },
        window: {},
        navigator: {},
        currentState: {},
        emptyItems: () => ({}),
        renderArchive: () => {},
        showToast: () => {}
    };
    const draftStart = html.indexOf('        function loadStore() {');
    const draftEnd = html.indexOf('        function addMediaFiles(input) {', draftStart);
    assert.ok(draftStart !== -1 && draftEnd !== -1, 'Draft functions must exist');
    vm.runInNewContext(html.slice(draftStart, draftEnd), context);
    context.window.onload();
    return {
        elements,
        save: () => {
            context.saveDraftAutosave();
            return JSON.parse(stored);
        }
    };
}

test('import keeps existing records and adds each new ID only once', () => {
    const first = { id: 'obs_1', date: '2026-01-01' };
    const second = { id: 'obs_2', date: '2026-01-02' };
    const result = importBackup(
        { archive: [first], draft: { rawText: 'טיוטה' } },
        { archive: [first, second, second] }
    );
    assert.deepEqual(result.archive, [first, second]);
    assert.deepEqual(result.draft, { rawText: 'טיוטה' });
});

test('records without IDs use complete contents, not date alone', () => {
    const first = { date: '2026-01-01', timeContext: 'בוקר', items: { play: [{ id: 'a', text: 'כדור' }] } };
    const same = { items: { play: [{ text: 'כדור', id: 'a' }] }, timeContext: 'בוקר', date: '2026-01-01' };
    const different = { date: '2026-01-01', timeContext: 'בוקר', items: { play: [{ id: 'b', text: 'קובייה' }] } };
    const result = importBackup({ archive: [first] }, { archive: [same, different, different] });
    assert.deepEqual(result.archive, [first, different]);
});

test('legacy saved and imported drafts retain both notes and save with general names', () => {
    const legacy = { archive: [{ id: 'existing' }], draft: { noteViki: 'אחת', noteLinoy: 'שתיים' } };
    for (const store of [legacy, importBackup({}, legacy)]) {
        const app = loadAndSaveDraft(store);
        assert.equal(app.elements.note_1.value, 'אחת');
        assert.equal(app.elements.note_2.value, 'שתיים');
        const saved = app.save();
        assert.equal(saved.draft.note1, 'אחת');
        assert.equal(saved.draft.note2, 'שתיים');
        assert.equal('noteViki' in saved.draft, false);
        assert.equal('noteLinoy' in saved.draft, false);
        assert.deepEqual(saved.archive, legacy.archive);
    }
});

test('new note values, including empty values, take precedence over legacy fields', () => {
    const app = loadAndSaveDraft({
        draft: { note1: '', note2: 'חדשה', noteViki: 'ישנה', noteLinoy: 'ישנה' }
    });
    assert.equal(app.elements.note_1.value, '');
    assert.equal(app.elements.note_2.value, 'חדשה');
    const saved = app.save();
    assert.equal(saved.draft.note1, '');
    assert.equal(saved.draft.note2, 'חדשה');
});
