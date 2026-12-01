/**
 * Keep Scan/Capture dropdowns inside the visible viewport without moving
 * their form inputs or changing any Retooling/master-data behavior.
 *
 * The original Scan scripts still own options, validation and selection.
 * This module only portals the existing listboxes to <body> and places them.
 */
const POPUPS = [
    ['scan_type_search', 'scanTypeOptions'],
    ['retoolingLineSearch', 'retoolingLineOptions'],
    ['retoolingFromSearch', 'retoolingFromOptions'],
    ['retoolingToSearch', 'retoolingToOptions'],
    ['brakePartSearch', 'brakePartOptions'],
    ['scan_time', 'retoolingTimeOptions'],
];

const EDGE = 8;
const GAP = 6;
const MAX_HEIGHT = 240;

export function calculateScanDropdownPlacement(rect, viewport, contentHeight) {
    const viewportLeft = viewport.offsetLeft ?? 0;
    const viewportTop = viewport.offsetTop ?? 0;
    const width = Math.max(0, Math.min(rect.width, viewport.width - EDGE * 2));
    const left = Math.max(
        viewportLeft + EDGE,
        Math.min(rect.left, viewportLeft + viewport.width - width - EDGE),
    );
    const below = Math.max(
        0,
        viewportTop + viewport.height - rect.bottom - EDGE,
    );
    const above = Math.max(0, rect.top - viewportTop - EDGE);
    const desired = Math.min(MAX_HEIGHT, Math.max(0, contentHeight));
    // Flip only when the rendered list won't fit below. The popup always
    // remains directly adjacent to its input, even with just one option.
    const openAbove = below < desired + GAP && above > below;
    const space = Math.max(0, (openAbove ? above : below) - GAP);
    const height = Math.min(desired, space);

    return {
        width,
        left,
        top: openAbove ? rect.top - height - GAP : rect.bottom + GAP,
        maxHeight: height,
        openAbove,
    };
}

export function initializeScanDropdownViewportPortals() {
    if (!document.getElementById('scanDocumentForm')) return;

    const entries = [];
    let queued = false;

    const positionOpen = () => {
        const visual = window.visualViewport;
        const viewport = {
            width: visual?.width ?? window.innerWidth,
            height: visual?.height ?? window.innerHeight,
            offsetLeft: visual?.offsetLeft ?? 0,
            offsetTop: visual?.offsetTop ?? 0,
        };

        for (const { input, listbox } of entries) {
            if (listbox.classList.contains('hidden')) continue;
            if (!input.isConnected || !listbox.isConnected) {
                listbox.classList.add('hidden');
                input.setAttribute('aria-expanded', 'false');
                continue;
            }

            const rect = input.getBoundingClientRect();
            if (rect.bottom < viewport.offsetTop ||
                rect.top > viewport.offsetTop + viewport.height) {
                listbox.classList.add('hidden');
                input.setAttribute('aria-expanded', 'false');
                continue;
            }

            const placement = calculateScanDropdownPlacement(
                rect,
                viewport,
                listbox.scrollHeight,
            );
            listbox.style.width = placement.width + 'px';
            listbox.style.left = placement.left + 'px';
            listbox.style.top = placement.top + 'px';
            listbox.style.maxHeight = placement.maxHeight + 'px';
        }
    };

    const queuePosition = () => {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(() => {
            queued = false;
            positionOpen();
        });
    };

    for (const [inputId, listboxId] of POPUPS) {
        const input = document.getElementById(inputId);
        const listbox = document.getElementById(listboxId);
        if (!input || !listbox || listbox.dataset.qhViewportPortal === 'true') {
            continue;
        }

        listbox.dataset.qhViewportPortal = 'true';
        document.body.appendChild(listbox);
        listbox.style.position = 'fixed';
        listbox.style.right = 'auto';
        listbox.style.marginTop = '0';
        listbox.style.boxSizing = 'border-box';
        listbox.style.zIndex = '2147482000';

        // The existing Scan Type outside-click handler only considers its
        // original wrapper; keep listbox clicks from closing it prematurely.
        listbox.addEventListener('click', (event) => event.stopPropagation());

        const observer = new MutationObserver(queuePosition);
        observer.observe(listbox, {
            attributes: true,
            attributeFilter: ['class'],
            childList: true,
            subtree: true,
        });
        input.addEventListener('focus', queuePosition);
        input.addEventListener('input', queuePosition);
        entries.push({ input, listbox });
    }

    if (!entries.length) return;
    window.addEventListener('scroll', queuePosition, true);
    window.addEventListener('resize', queuePosition);
    window.visualViewport?.addEventListener('resize', queuePosition);
    window.visualViewport?.addEventListener('scroll', queuePosition);
}
