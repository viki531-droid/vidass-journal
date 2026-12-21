const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const published = path.join(root, 'public');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const journal = 'VIDASS - יומן שדה דיגיטלי לגיל הרך (2).html';
const expected = [
    'index.html', 'manifest.json', 'sw.js', journal,
    'data/assessments/iters_class_dap.js',
    'data/knowledge/education_terms.js',
    'data/knowledge/hebrew_corrections.js',
    'data/knowledge/interpretations.js',
    'data/rules/camera_check.js',
    'data/theorists/attachment.js',
    'data/theorists/datatheoristspiaget.js',
    'data/theorists/horowitz.js',
    'data/theorists/vygotsky.js',
    'data/topics/environment.js',
    'data/topics/motor.js',
    'data/topics/play.js',
    'data/topics/routines.js'
].sort();

function filesIn(directory, prefix = '') {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const name = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) return filesIn(path.join(directory, entry.name), name);
        assert.ok(entry.isFile(), `Unexpected publication entry: ${name}`);
        return [name];
    });
}

test('publication contains only current, explicitly selected site files', () => {
    assert.deepEqual(filesIn(published).sort(), expected);
    for (const name of expected) {
        assert.deepEqual(fs.readFileSync(path.join(published, name)), fs.readFileSync(path.join(root, name)), name);
    }
    const html = fs.readFileSync(path.join(published, journal), 'utf8');
    assert.doesNotMatch(html, /<script[^>]+src=["']https?:|firebase|SpeechRecognition/i);
    const index = fs.readFileSync(path.join(published, 'index.html'), 'utf8');
    assert.equal(manifest.start_url, './index.html');
    assert.match(index, /id="slides-view"/);
    assert.doesNotMatch(index, /<script[^>]+src=/i);
});

test('service worker activation does not delete unrelated caches', async () => {
    const handlers = {};
    const removed = [];
    let completed;
    const source = fs.readFileSync(path.join(published, 'sw.js'), 'utf8');
    vm.runInNewContext(source, {
        self: { addEventListener: (name, handler) => { handlers[name] = handler; }, clients: { claim: async () => {} } },
        caches: {
            keys: async () => ['other-app-cache', 'vidass-field-journal-v13', 'vidass-field-journal-v14'],
            delete: async name => { removed.push(name); }
        }
    });
    handlers.activate({ waitUntil: promise => { completed = promise; } });
    await completed;
    assert.deepEqual(removed, ['vidass-field-journal-v13']);
});
