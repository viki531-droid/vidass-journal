const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.slice(html.lastIndexOf('    <script>') + 12, html.lastIndexOf('    </script>'));

function extract(start, end) {
    const from = script.indexOf(start);
    const to = script.indexOf(end, from);
    assert.ok(from >= 0 && to > from, start);
    return script.slice(from, to);
}

function setup() {
    const raw = { value: '' };
    const context = {
        window: {},
        document: { getElementById: () => raw },
        saveDraftAutosave: () => true,
        renderResults: () => {},
        updateCameraCheck: () => {},
        showToast: () => {}
    };
    const code = [
        extract('        const CATEGORIES =', '        const INTERPRETATION_RULES ='),
        extract('        let currentState =', '        function normalizeState('),
        extract('        function escapeRegex(', '        function applyHebrewCorrections('),
        extract('        function organizeAndExplain(', '        async function copyObservations('),
        'this.classify = suggestCategory; this.organize = organizeAndExplain; this.getState = () => currentState;'
    ].join('\n');
    vm.runInNewContext(code, context);
    return { ...context, raw };
}

test('context distinguishes language, actions, transitions and turns', () => {
    const { classify } = setup();
    assert.equal(classify('הילד אמר "אבא יקנה לי גלידה".').key, 'language');
    assert.equal(classify('קניתי גלידה.').key, 'language');
    assert.equal(classify('הילדים שוחחו על ממתקים.').key, 'language');
    assert.equal(classify('הילדה השחילה חרוז.').key, 'fineMotor');
    assert.equal(classify('הילד קפץ בחצר.').key, 'grossMotor');
    assert.equal(classify('הילד חיכה לתור בחצר.').key, 'social');
    assert.equal(classify('הילדה עברה לכיתה.').key, 'environment');
    assert.ok(Array.from(classify('הילדה השחילה חרוז ואמרה "שלי".').tags).includes('fineMotor'));
});

test('organizing keeps the original text and places each sentence once', () => {
    const app = setup();
    const text = '  קניתי גלידה.\nהילדה השחילה חרוז.  \nא';
    app.raw.value = text;
    app.organize(true);
    assert.equal(app.raw.value, text);
    const state = app.getState();
    assert.equal(state.rawText, text);
    const entries = Object.values(state.items).flat();
    assert.equal(entries.length, 3);
    assert.deepEqual(Array.from(entries, item => item.text).sort(), ['א', 'הילדה השחילה חרוז.', 'קניתי גלידה.'].sort());
});
