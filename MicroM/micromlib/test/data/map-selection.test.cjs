const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../../src/UI/DataMap/mapSelection.ts'), 'utf8');
const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const helpers = {};
new Function('exports', output)(helpers);
const { mergeSelection, validSelection, mapSnapshot, markSelection, sameIndices } = helpers;

test('marker order survives sorting, removal and range selection', () => {
    assert.deepEqual(mergeSelection([8, 3, 12], [12, 3, 8]), [8, 3, 12]);
    assert.deepEqual(mergeSelection([8, 3, 12], [12, 7, 8, 1]), [8, 12, 7, 1]);
    assert.deepEqual(mergeSelection([8, 12], [3, 8, 12]), [8, 12, 3]);
    assert.deepEqual(mergeSelection([8], []), []);
    assert.equal(sameIndices([0, 2], [2, 0]), false);
});

test('refresh drops invalid indices and single selection keeps the first marker', () => {
    assert.deepEqual(validSelection([4, 1, -1, 2.5, 0, 1], 4, false), [1, 0]);
    assert.deepEqual(validSelection([4, 1, 0], 4, true), [1]);
});

test('public snapshots iterate in source order without changing action order', () => {
    const indices = [8, 3, 12];
    const snapshot = mapSnapshot(indices);
    assert.equal(snapshot.count, 3);
    assert.equal(snapshot.isSelected(3), true);
    assert.equal(snapshot.isSelected(0), false);
    assert.deepEqual([...snapshot.sourceIndices()], [3, 8, 12]);
    assert.deepEqual([...snapshot.sourceIndices()], [3, 8, 12]);
    assert.deepEqual(indices, [8, 3, 12]);
});

test('labels follow selection even when markers load later, without mutating shared options', () => {
    const selectedMarkerOptions = { label: 'original' };
    const markers = [0, 2].map(recordIndex => ({ dataSetId: 'a', recordIndex, selectedMarkerOptions }));
    markers.push({ dataSetId: 'a', selectedMarkerOptions }); // grouped marker
    assert.deepEqual(markSelection([], [2, 0]), {});
    const selected = markSelection(markers, [2, 0]);
    assert.equal(selected.a[0].selectedMarkerOptions.label, '1');
    assert.equal(selected.a[2].selectedOrder, 0);
    assert.deepEqual(Object.keys(selected.a), ['0', '2']);
    assert.equal(markSelection(markers, [0]).a[0].selectedMarkerOptions.label, '0');
    assert.equal(selectedMarkerOptions.label, 'original');
    assert.deepEqual(markSelection(markers, []), {});
});
