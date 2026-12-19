const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'VIDASS - יומן שדה דיגיטלי לגיל הרך (2).html'), 'utf8');
const start = html.indexOf('        function addMediaFiles(input) {');
const end = html.indexOf('        function loadSampleNote()', start);
assert.ok(start !== -1 && end !== -1, 'Media selection function must exist');

class Element {
    constructor(tag) {
        this.tagName = tag.toUpperCase();
        this.children = [];
        this.style = {};
        this.value = '';
        this.listeners = {};
    }
    append(...children) { children.forEach(child => this.appendChild(child)); }
    appendChild(child) { child.parent = this; this.children.push(child); }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    setAttribute() {}
    click() { this.listeners.click(); }
    pause() { this.paused = true; }
    remove() { this.parent.children = this.parent.children.filter(child => child !== this); }
}

function setup() {
    const previews = new Element('div');
    const raw = new Element('textarea');
    const revoked = [];
    const messages = [];
    let saves = 0;
    let canSave = true;
    let confirm = false;
    const context = {
        document: {
            getElementById: id => id === 'media-previews' ? previews : raw,
            createElement: tag => new Element(tag)
        },
        URL: {
            createObjectURL: file => `blob:${file.name}`,
            revokeObjectURL: url => revoked.push(url)
        },
        window: { confirm: () => confirm },
        saveDraftAutosave: () => { saves++; return canSave; },
        showToast: message => messages.push(message)
    };
    const addMediaFiles = vm.runInNewContext(`${html.slice(start, end)}; addMediaFiles`, context);
    return {
        previews, raw, revoked, messages, addMediaFiles,
        saves: () => saves,
        setCanSave: value => { canSave = value; },
        setConfirm: value => { confirm = value; }
    };
}

test('media remains temporary and removing it releases the local URL', () => {
    const app = setup();
    const input = {
        files: [
            { name: 'image.png', type: 'image/png' },
            { name: 'movie.webm', type: 'video/webm' },
            { name: 'other.txt', type: 'text/plain' }
        ],
        value: 'files'
    };
    app.addMediaFiles(input);
    assert.equal(app.previews.children.length, 2);
    assert.equal(app.saves(), 0);
    assert.equal(input.value, '');
    assert.match(app.messages[0], /תמונה או וידאו/);
    const card = app.previews.children[0];
    card.children[3].children[0].value = 'תיאור שלא נשמר';
    card.children[4].children[1].click();
    assert.equal(app.previews.children.length, 2);
    app.setConfirm(true);
    card.children[4].children[1].click();
    assert.deepEqual(app.revoked, ['blob:image.png']);
    assert.equal(app.previews.children.length, 1);
});

test('adding a description saves only text and retains it on storage failure', () => {
    const app = setup();
    app.raw.value = 'תצפית קודמת';
    app.addMediaFiles({ files: [{ name: 'image.png', type: 'image/png' }], value: '' });
    const card = app.previews.children[0];
    const note = card.children[3].children[0];
    const button = card.children[4].children[0];
    note.value = 'הילד הניח קובייה.';
    app.setCanSave(false);
    button.click();
    assert.equal(app.raw.value, 'תצפית קודמת');
    assert.equal(note.value, 'הילד הניח קובייה.');
    app.setCanSave(true);
    button.click();
    assert.equal(app.raw.value, 'תצפית קודמת\nהילד הניח קובייה.');
    assert.equal(note.value, '');
    assert.equal(app.saves(), 2);
});
