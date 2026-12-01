import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateCategoryListboxGeometry } from '../../resources/js/category-combobox.js';

const category = readFileSync(new URL('../../resources/js/category-combobox.js', import.meta.url), 'utf8');
const search = readFileSync(new URL('../../resources/views/documents/index.blade.php', import.meta.url), 'utf8');
const scan = readFileSync(new URL('../../resources/views/documents/scan.blade.php', import.meta.url), 'utf8');

test('category popup stays anchored below its input and outside clipping cards', () => {
    assert.match(category, /document\\.body\\.appendChild\\(listbox\\)/);
    assert.match(category, /listbox\\.style\\.position = 'fixed'/);
    assert.match(category, /listbox\\.style\\.maxHeight = geometry\\.maxHeight \\+ 'px'/);
    assert.match(category, /scrollForRoomBelow\\(\\)/);
    assert.doesNotMatch(category, /openAbove/);
    assert.match(category, /!root\\.contains\\(event\\.target\\) && !listbox\\.contains\\(event\\.target\\)/);
    assert.match(category, /window\\.addEventListener\\('scroll', positionListbox, true\\)/);
});

test('category listbox remains below the field on desktop and mobile', () => {
    const desktop = calculateCategoryListboxGeometry(
        { left: 630, top: 594, bottom: 642, width: 424 },
        { width: 1366, height: 800, offsetLeft: 0, offsetTop: 0 },
    );
    assert.deepEqual(desktop, {
        width: 424, left: 630, top: 648, maxHeight: 138,
    });

    const mobile = calculateCategoryListboxGeometry(
        { left: 12, top: 386, bottom: 430, width: 351 },
        { width: 375, height: 500, offsetLeft: 0, offsetTop: 0 },
    );
    assert.deepEqual(mobile, {
        width: 351, left: 12, top: 436, maxHeight: 50,
    });

    const keyboardViewport = calculateCategoryListboxGeometry(
        { left: 12, top: 386, bottom: 430, width: 351 },
        { width: 375, height: 390, offsetLeft: 0, offsetTop: 110 },
    );
    assert.equal(keyboardViewport.top, 436);
    assert.equal(keyboardViewport.maxHeight, 50);
});

test('live document search can open upward and limits its rendered height', () => {
    assert.match(search, /liveSearchAbove: false/);
    assert.match(search, /this\.liveSearchAbove = below < 300 && above > below/);
    assert.match(search, /panel\.style\.maxHeight = Math\.max/);
    assert.match(search, /:class="liveSearchAbove \? 'bottom-full mb-2' : 'top-full mt-2'"/);
});

test('add scan type dialog is portalled and closable without data mutation', () => {
    assert.match(scan, /document\.body\.appendChild\(scanTypeModal\)/);
    assert.match(scan, /scanTypeCreateReturnFocus\.focus\(\)/);
    assert.match(scan, /event\.key === 'Escape' && scanTypeModal/);
    assert.match(scan, /max-h-\[calc\(100dvh-24px\)\]/);
});
