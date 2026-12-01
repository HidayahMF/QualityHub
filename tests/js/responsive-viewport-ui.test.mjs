import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateCategoryListboxGeometry } from '../../resources/js/category-combobox.js';
import { calculateSearchablePopupGeometry } from '../../resources/js/searchable-filters.js';
import { calculateScanDropdownPlacement } from '../../resources/js/scan-dropdown-viewport.js';

const category = readFileSync(new URL('../../resources/js/category-combobox.js', import.meta.url), 'utf8');
const search = readFileSync(new URL('../../resources/views/documents/index.blade.php', import.meta.url), 'utf8');
const scan = readFileSync(new URL('../../resources/views/documents/scan.blade.php', import.meta.url), 'utf8');

test('category popup stays anchored below its input and outside clipping cards', () => {
    assert.match(category, /document\.body\.appendChild\(listbox\)/);
    assert.match(category, /listbox\.style\.position = 'fixed'/);
    assert.match(category, /listbox\.style\.maxHeight = geometry\.maxHeight \+ 'px'/);
    assert.match(category, /scrollForRoomBelow\(\)/);
    assert.doesNotMatch(category, /openAbove/);
    assert.match(category, /!root\.contains\(event\.target\) && !listbox\.contains\(event\.target\)/);
    assert.match(category, /window\.addEventListener\('scroll', positionListbox, true\)/);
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

test('searchable filters anchor short popups to the field on desktop', () => {
    const short = calculateSearchablePopupGeometry(
        { left: 610, top: 580, bottom: 630, width: 310 },
        { width: 1280, height: 780, offsetLeft: 0, offsetTop: 0 },
        128,
    );
    assert.deepEqual(short, {
        width: 310, left: 610, top: 636, maxHeight: 132, openAbove: false,
    });

    const long = calculateSearchablePopupGeometry(
        { left: 610, top: 580, bottom: 630, width: 310 },
        { width: 1280, height: 780, offsetLeft: 0, offsetTop: 0 },
        340,
    );
    assert.deepEqual(long, {
        width: 310, left: 610, top: 234, maxHeight: 340, openAbove: true,
    });
});

test('searchable filter popup follows the visual viewport on mobile', () => {
    const mobile = calculateSearchablePopupGeometry(
        { left: 12, top: 350, bottom: 399, width: 351 },
        { width: 375, height: 600, offsetLeft: 0, offsetTop: 0 },
        190,
    );
    assert.deepEqual(mobile, {
        width: 351, left: 12, top: 154, maxHeight: 332, openAbove: true,
    });

    const keyboard = calculateSearchablePopupGeometry(
        { left: 12, top: 360, bottom: 408, width: 351 },
        { width: 375, height: 400, offsetLeft: 0, offsetTop: 100 },
        190,
    );
    assert.deepEqual(keyboard, {
        width: 351, left: 12, top: 164, maxHeight: 242, openAbove: true,
    });
});

test('filter popup positions before scrolling to the highlighted option', () => {
    const source = readFileSync(
        new URL('../../resources/js/searchable-filters.js', import.meta.url),
        'utf8',
    );
    const open = source.slice(source.indexOf('    function open() {'));
    assert.match(open, /renderOptions\(false\);\s*positionPopup\(\);/);
    assert.match(source, /window\.visualViewport\?\.addEventListener\('resize', positionPopup\)/);
    assert.match(source, /popup\.getBoundingClientRect\(\)\.height/);
});

test('Scan/Capture dropdowns anchor to their input with real option height', () => {
    const short = calculateScanDropdownPlacement(
        { left: 600, top: 440, bottom: 486, width: 420 },
        { width: 1366, height: 900 },
        76,
    );
    assert.deepEqual(short, {
        width: 420, left: 600, top: 492, maxHeight: 76, openAbove: false,
    });

    const long = calculateScanDropdownPlacement(
        { left: 600, top: 640, bottom: 686, width: 420 },
        { width: 1366, height: 768 },
        760,
    );
    assert.deepEqual(long, {
        width: 420, left: 600, top: 394, maxHeight: 240, openAbove: true,
    });
});

test('Scan/Capture listboxes respect mobile keyboard and viewport edges', () => {
    const keyboard = calculateScanDropdownPlacement(
        { left: 12, top: 350, bottom: 398, width: 351 },
        { width: 375, height: 400, offsetLeft: 0, offsetTop: 70 },
        180,
    );
    assert.deepEqual(keyboard, {
        width: 351, left: 12, top: 164, maxHeight: 180, openAbove: true,
    });

    const short = calculateScanDropdownPlacement(
        { left: 12, top: 300, bottom: 350, width: 351 },
        { width: 375, height: 400 },
        30,
    );
    assert.deepEqual(short, {
        width: 351, left: 12, top: 356, maxHeight: 30, openAbove: false,
    });

    const clamped = calculateScanDropdownPlacement(
        { left: 320, top: 200, bottom: 250, width: 200 },
        { width: 375, height: 600 },
        90,
    );
    assert.equal(clamped.left, 167);
    assert.equal(clamped.top, 256);
});

test('six Scan/Capture selectors share a portal while retaining native controls', () => {
    const moduleText = readFileSync(
        new URL('../../resources/js/scan-dropdown-viewport.js', import.meta.url),
        'utf8',
    );
    const app = readFileSync(
        new URL('../../resources/js/app.js', import.meta.url),
        'utf8',
    );

    for (const [inputId, listboxId] of [
        ['scan_type_search', 'scanTypeOptions'],
        ['retoolingLineSearch', 'retoolingLineOptions'],
        ['retoolingFromSearch', 'retoolingFromOptions'],
        ['retoolingToSearch', 'retoolingToOptions'],
        ['brakePartSearch', 'brakePartOptions'],
        ['scan_time', 'retoolingTimeOptions'],
    ]) {
        assert.ok(moduleText.includes("'" + inputId + "'"));
        assert.ok(moduleText.includes("'" + listboxId + "'"));
        assert.ok(scan.includes('id="' + inputId + '"'));
        assert.ok(scan.includes('id="' + listboxId + '"'));
    }

    assert.match(moduleText, /document\.body\.appendChild\(listbox\)/);
    assert.match(moduleText, /MutationObserver\(queuePosition\)/);
    assert.match(moduleText, /window\.visualViewport\?\.addEventListener\('resize', queuePosition\)/);
    assert.match(app, /initializeScanDropdownViewportPortals\(\)/);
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
