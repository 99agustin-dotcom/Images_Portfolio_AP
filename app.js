'use strict';

// ---------------------------------------------------------------
// All content (projects, folders, image counts) lives in content.js
// Project images: <folder>/01.jpg, 02.jpg ...   Board images: images/board/01.jpg ...
// ---------------------------------------------------------------
const IMAGE_EXTENSIONS = SITE.extensions;
const PROJECTS = SITE.projects;
const BOARD = SITE.board;

const DEFAULT_DESCRIPTION = 'this project investigates the relationship between structural modularity and the existing urban fabric. it proposes a permeable boundary that integrates public and private spaces seamlessly, prioritizing natural light and spatial fluidity.';
const DEFAULT_SPECS = { typology: 'mixed-use', area: '4,500 m²', year: '2026', location: 'la plata' };

const pad = (n) => String(n).padStart(2, '0');

// remembers which extension worked for each folder, so later images skip the misses
const folderExt = {};

// loads <folder>/<nn>.<ext> (folder is a path from the repo root), trying each extension in turn
function setImage(img, folder, n, onFail) {
    const known = folderExt[folder];
    const order = known ? [known, ...IMAGE_EXTENSIONS.filter((e) => e !== known)] : IMAGE_EXTENSIONS;
    let attempt = 0;
    let current = null;
    img.addEventListener('load', () => { folderExt[folder] = current; });
    const tryNext = () => {
        if (attempt >= order.length) {
            img.onerror = null;
            if (onFail) onFail();
            return;
        }
        current = order[attempt++];
        img.src = `${folder}/${pad(n)}.${current}`;
    };
    img.onerror = tryNext;
    tryNext();
}

const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

// titles may contain <br> for line breaks; everything else is escaped
const formatTitle = (t) => String(t).split('<br>').map(escapeHtml).join('<br>');

// titles: "a<br>b" on the grid, "a b" (lowercase) for search
const plainTitle = (t) => String(t).split('<br>').join(' ').toLowerCase();

// folder name = title, lowercase, accents removed, other characters -> hyphen
const slugify = (t) => plainTitle(t)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const folderOf = (project) => (SITE.projectDir || '') + (project.folder || slugify(project.title));

// --- PROJECT GRID (built from content.js) ---
const WRAPPER_CLASS = 'project-wrapper transition-all duration-700 ease-out transform';
const HOVER_BACK = 'hover:-translate-y-2 md:hover:translate-y-0 md:hover:-translate-x-2';
const HOVER_FWD = 'hover:translate-y-2 md:hover:translate-y-0 md:hover:translate-x-2';

function buildProjectGrid() {
    const grid = document.getElementById('projectGrid');
    grid.replaceChildren();

    PROJECTS.forEach((project, i) => {
        const searchTitle = plainTitle(project.title);
        const imageFirst = i % 4 < 2; // checkerboard: image/text order alternates by row
        const hover = imageFirst ? HOVER_BACK : HOVER_FWD;

        const imageTile = document.createElement('article');
        imageTile.className = WRAPPER_CLASS;
        imageTile.dataset.title = searchTitle;
        imageTile.dataset.index = i;
        imageTile.innerHTML = `<div class="project-item group relative overflow-hidden bg-zinc-100 aspect-[3/2] w-full h-full"><img id="img-${i + 1}" class="w-full h-full object-cover"></div>`;

        const cover = imageTile.querySelector('img');
        cover.alt = searchTitle;
        cover.decoding = 'async';
        if (i >= 2) cover.loading = 'lazy'; // first row loads immediately
        setImage(cover, folderOf(project), 1, () => { cover.hidden = true; });

        const textTile = document.createElement('div');
        textTile.className = WRAPPER_CLASS;
        textTile.dataset.title = searchTitle;
        textTile.dataset.index = i;
        textTile.innerHTML = `<div data-open="${i}" role="button" tabindex="0" class="project-item group flex flex-col justify-center px-4 lg:px-8 aspect-[3/2] w-full h-full bg-transparent hover:bg-[#172554] transition-all duration-500 cursor-pointer relative z-10 ${hover}"><h3 class="font-bold text-3xl lg:text-4xl text-[#172554] group-hover:text-white transition-colors duration-500 leading-[0.85]">${formatTitle(project.title)}</h3></div>`;

        if (imageFirst) grid.append(imageTile, textTile);
        else grid.append(textTile, imageTile);
    });
}

buildProjectGrid();
document.getElementById('footerText').textContent = SITE.footerText || '';

// --- CORK BOARD (built the first time it is opened) ---
let corkBuilt = false;

function buildCorkBoard() {
    if (corkBuilt) return;
    corkBuilt = true;

    const grid = document.getElementById('image-grid');
    grid.replaceChildren();

    for (let n = 1; n <= BOARD.images; n++) {
        const img = document.createElement('img');
        img.alt = `gallery image ${pad(n)}`;
        img.decoding = 'async';
        img.draggable = false; // click-and-drag pans the board
        img.className = 'select-none pointer-events-none w-full h-full object-cover';

        // span columns/rows according to the image's natural aspect ratio
        img.onload = function () {
            if (!this.naturalWidth || !this.naturalHeight) return;
            const ratio = this.naturalWidth / this.naturalHeight;
            const baseWidth = 543; // 4400px / 8 columns
            const baseHeight = 400;
            const targetCols = Math.round((baseHeight * ratio) / baseWidth);
            const targetRows = Math.round((baseWidth / ratio) / baseHeight);

            if (targetCols > 1 && targetCols >= targetRows) {
                this.style.gridColumn = `span ${Math.min(targetCols, 6)}`;
            } else if (targetRows > 1 && targetRows > targetCols) {
                this.style.gridRow = `span ${Math.min(targetRows, 3)}`;
            }
        };

        setImage(img, BOARD.folder, n, () => img.remove());
        grid.appendChild(img);
    }
}

// --- SEARCH ---
const searchInput = document.getElementById('searchInput');
const searchHost = document.getElementById('searchHost');

function openSearch() {
    const container = document.getElementById('searchContainer');
    const inner = document.getElementById('searchInner');
    const label = document.getElementById('exploreLabel');

    container.classList.remove('w-[120px]');
    container.classList.add('w-[320px]');

    label.classList.remove('left-1/2', '-translate-x-1/2', 'text-stroke-dark');
    label.classList.add('left-10', 'translate-x-0', 'text-stroke-light');

    inner.classList.remove('opacity-0', 'pointer-events-none');
    inner.classList.add('opacity-100', 'pointer-events-auto');
}

function closeSearch() {
    if (searchInput.value.trim() !== '' || document.activeElement === searchInput) return;

    const container = document.getElementById('searchContainer');
    const inner = document.getElementById('searchInner');
    const label = document.getElementById('exploreLabel');

    container.classList.remove('w-[320px]');
    container.classList.add('w-[120px]');

    inner.classList.remove('opacity-100', 'pointer-events-auto');
    inner.classList.add('opacity-0', 'pointer-events-none');

    label.classList.remove('left-10', 'translate-x-0', 'text-stroke-light', 'opacity-0');
    label.classList.add('left-1/2', '-translate-x-1/2', 'text-stroke-dark', 'opacity-100');

    searchInput.blur();
    filterProjects('');
}

searchHost.addEventListener('mouseenter', openSearch);
searchHost.addEventListener('mouseleave', closeSearch);
searchHost.addEventListener('focusin', openSearch);
searchHost.addEventListener('click', () => searchInput.focus());
searchInput.addEventListener('input', (e) => filterProjects(e.target.value));
searchInput.addEventListener('blur', () => setTimeout(closeSearch, 100));

window.addEventListener('scroll', () => {
    if (document.activeElement === searchInput) closeSearch();
});

// --- CORK BOARD INTERACTION ---
let isCorkOpen = false;
let corkWorldX = -200;
let corkWorldY = -100;
let corkScale = 1;
let isDraggingCork = false;
let startX, startY;
let initialPinchDistance = null;

const corkModal = document.getElementById('corkBoardModal');
const corkWorld = document.getElementById('corkWorld');
const corkZoomSlider = document.getElementById('corkZoomSlider');

function openCorkBoard() {
    buildCorkBoard();
    isCorkOpen = true;
    corkModal.inert = false;
    corkModal.classList.remove('-translate-x-full');
    corkModal.classList.add('translate-x-0');
    document.body.style.overflow = 'hidden';
    updateCorkTransform();
}

function closeCorkBoard() {
    isCorkOpen = false;
    corkModal.inert = true;
    corkModal.classList.remove('translate-x-0');
    corkModal.classList.add('-translate-x-full');
    document.body.style.overflow = '';
}

function updateCorkTransform() {
    corkWorld.style.transform = `translate(${corkWorldX}px, ${corkWorldY}px) scale(${corkScale})`;
    if (corkZoomSlider) corkZoomSlider.value = corkScale;
}

function applyZoom(newScale, clientX, clientY) {
    const xs = (clientX - corkWorldX) / corkScale;
    const ys = (clientY - corkWorldY) / corkScale;

    corkScale = Math.min(Math.max(0.3, newScale), 2.5);

    corkWorldX = clientX - xs * corkScale;
    corkWorldY = clientY - ys * corkScale;

    updateCorkTransform();
}

corkZoomSlider.addEventListener('input', (e) => {
    applyZoom(parseFloat(e.target.value), window.innerWidth / 2, window.innerHeight / 2);
});

corkModal.addEventListener('mousedown', (e) => {
    if (e.target.closest('button, input')) return;
    isDraggingCork = true;
    startX = e.clientX - corkWorldX;
    startY = e.clientY - corkWorldY;
    corkModal.style.cursor = 'grabbing';
});

window.addEventListener('mousemove', (e) => {
    if (!isDraggingCork || !isCorkOpen) return;
    corkWorldX = e.clientX - startX;
    corkWorldY = e.clientY - startY;
    updateCorkTransform();
});

window.addEventListener('mouseup', () => {
    if (!isDraggingCork) return;
    isDraggingCork = false;
    if (isCorkOpen) corkModal.style.cursor = 'grab';
});

corkModal.addEventListener('wheel', (e) => {
    if (!isCorkOpen) return;
    e.preventDefault();

    if (e.ctrlKey) {
        const zoomFactor = e.deltaY > 0 ? 0.95 : 1.05;
        applyZoom(corkScale * zoomFactor, e.clientX, e.clientY);
    } else {
        corkWorldX -= e.deltaX;
        corkWorldY -= e.deltaY;
        updateCorkTransform();
    }
}, { passive: false });

corkModal.addEventListener('touchstart', (e) => {
    if (e.target.closest('button, input')) return;
    if (e.touches.length === 1) {
        isDraggingCork = true;
        startX = e.touches[0].clientX - corkWorldX;
        startY = e.touches[0].clientY - corkWorldY;
    } else if (e.touches.length === 2) {
        isDraggingCork = false;
        initialPinchDistance = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );
    }
}, { passive: false });

corkModal.addEventListener('touchmove', (e) => {
    if (!isCorkOpen) return;
    e.preventDefault();

    if (isDraggingCork && e.touches.length === 1) {
        corkWorldX = e.touches[0].clientX - startX;
        corkWorldY = e.touches[0].clientY - startY;
        updateCorkTransform();
    } else if (e.touches.length === 2 && initialPinchDistance) {
        const currentDistance = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
        );

        const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;

        const factor = currentDistance / initialPinchDistance;
        applyZoom(corkScale * (factor > 1 ? 1.02 : 0.98), midX, midY);

        initialPinchDistance = currentDistance;
    }
}, { passive: false });

corkModal.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) initialPinchDistance = null;
    if (e.touches.length === 0) isDraggingCork = false;
});

// --- PROJECT FILTER ---
function filterProjects(query) {
    const searchTerm = query.toLowerCase().trim();
    const label = document.getElementById('exploreLabel');

    if (searchTerm.length > 0) {
        label.classList.remove('opacity-100');
        label.classList.add('opacity-0');
    } else {
        label.classList.remove('opacity-0');
        label.classList.add('opacity-100');
    }

    const wrappers = document.querySelectorAll('.project-wrapper');

    if (searchTerm.length > 0 && window.scrollY > 150) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    let matchCounter = 0;

    for (let i = 0; i < wrappers.length; i += 2) {
        const wrap1 = wrappers[i];
        const wrap2 = wrappers[i + 1];

        if (!wrap1 || !wrap2) continue;

        const title1 = wrap1.getAttribute('data-title') || '';
        const title2 = wrap2.getAttribute('data-title') || '';

        const matches = title1.includes(searchTerm) || title2.includes(searchTerm) || searchTerm === '';

        if (matches) {
            wrap1.classList.remove('hidden');
            wrap2.classList.remove('hidden');

            const currentDelay = matchCounter * 50;

            setTimeout(() => {
                [wrap1, wrap2].forEach((w) => {
                    w.style.opacity = '1';
                    w.style.transform = 'scale(1) translateY(0)';
                    w.style.pointerEvents = 'auto';
                    w.style.height = '';
                    w.style.margin = '';
                });
            }, currentDelay);

            matchCounter++;
        } else {
            [wrap1, wrap2].forEach((w) => {
                w.style.opacity = '0';
                w.style.transform = 'scale(0.95) translateY(10px)';
                w.style.pointerEvents = 'none';
                w.style.height = '0px';
                w.style.margin = '0px';
            });

            setTimeout(() => {
                if (searchInput.value.toLowerCase().trim() !== searchTerm) return;
                if (wrap1.style.opacity === '0') {
                    wrap1.classList.add('hidden');
                    wrap2.classList.add('hidden');
                }
            }, 500);
        }
    }
}

// --- PROJECT VIEW ---
let currentOriginRect = null;
let currentImgId = null;
let transitionTimeout = null;

let currentIndex = null;
let openToken = 0;   // guards against late image loads after switching projects
let detailImgs = []; // loaded images of the open project (02, 03 ...)

// resolves with the loaded and decoded <img>, or null if the file doesn't exist
function loadDetail(folder, n) {
    return new Promise((resolve) => {
        const img = new Image();
        img.alt = '';
        img.decoding = 'async';
        img.onload = () => {
            // decode off-screen so the image appears without a hitch
            (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => resolve(img));
        };
        setImage(img, folder, n, () => resolve(null));
    });
}

// Starts loading a project's images (02, 03 ...) once; later calls reuse the same loads.
// Called when a tile is hovered, focused or touched, so the images are usually
// ready by the time the tile is clicked.
const detailCache = {};
function loadProjectImages(index) {
    if (!detailCache[index]) {
        const folder = folderOf(PROJECTS[index]);
        detailCache[index] = [];
        for (let n = 2; n <= PROJECTS[index].images; n++) detailCache[index].push(loadDetail(folder, n));
    }
    return detailCache[index];
}

// Lays the project images out as a grid exactly as tall as the open tile.
// Images keep their own proportions (nothing is cropped): every row has the same
// height, each image's width follows its aspect ratio, and each new image goes
// into the currently shortest row. 2 rows on tablets/desktop, 1 row on phones.
function layoutDetailGrid() {
    const scroller = document.getElementById('projectScroller');
    const host = scroller.querySelector('[data-detail-grid]');
    if (!host || detailImgs.length === 0) return;

    const cs = getComputedStyle(scroller);
    const availH = scroller.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (availH <= 0) return; // project view is closed

    const GAP = 8;
    const rows = window.innerWidth >= 768 ? 2 : 1;
    const rowH = Math.floor((availH - GAP * (rows - 1)) / rows);

    host.replaceChildren();
    const rowEls = [];
    const rowWidths = [];
    for (let r = 0; r < rows; r++) {
        const rowEl = document.createElement('div');
        rowEl.className = 'flex gap-2';
        rowEl.style.height = rowH + 'px';
        host.appendChild(rowEl);
        rowEls.push(rowEl);
        rowWidths.push(0);
    }

    detailImgs.forEach((img, i) => {
        const w = Math.round(rowH * img.naturalWidth / img.naturalHeight);

        // the frame has the image's exact proportions; clicking it opens the full-height view
        const isNew = !img.dataset.shown;
        const frame = document.createElement('div');
        frame.className = 'group overflow-hidden shrink-0 bg-zinc-100 cursor-zoom-in' + (isNew ? ' opacity-0 transition-opacity duration-500' : '');
        frame.dataset.lightbox = '';
        frame.setAttribute('role', 'button');
        frame.setAttribute('aria-label', 'enlarge image');
        frame.tabIndex = 0;
        frame.style.width = w + 'px';
        frame.style.height = rowH + 'px';

        img.className = 'block w-full h-full max-w-none object-cover' + (i === 0 ? ' transition-all duration-700 ease-out grayscale group-hover:grayscale-0' : '');
        img.style.width = '';
        img.style.height = '';
        frame.appendChild(img);

        const r = rowWidths.indexOf(Math.min(...rowWidths));
        rowEls[r].appendChild(frame);
        rowWidths[r] += w + GAP;

        if (isNew) {
            img.dataset.shown = '1';
            requestAnimationFrame(() => requestAnimationFrame(() => frame.classList.remove('opacity-0')));
        }
    });
}


// --- ONE-CLICK FULL-HEIGHT VIEW + PINCH ZOOM ------------------------------
// Clicking a project image scales it to the height of the screen, keeping its
// proportions. From there: pinch (or ctrl + wheel / trackpad pinch, or + and -)
// to zoom, drag to move around, tap to zoom back out. Tap at the normal size,
// or press Esc, to close. Wider images extend past the screen; drag or scroll
// sideways to see the rest.
const LB_MAX_ZOOM = 5;
let lightbox = null;

// keep the image on screen (centred while it is smaller than the screen)
function lbClamp(lb) {
    const VW = window.innerWidth, VH = window.innerHeight;
    const W = lb.bw * lb.s, H = lb.bh * lb.s;
    lb.tx = W <= VW ? (VW - W) / 2 : Math.min(8, Math.max(VW - W - 8, lb.tx));
    lb.ty = H <= VH ? (VH - H) / 2 : Math.min(8, Math.max(VH - H - 8, lb.ty));
}

function lbCursor(lb) {
    const movable = lb.s > 1.001 || lb.bw > window.innerWidth;
    lb.el.style.cursor = movable ? (lb.dragging ? 'grabbing' : 'grab') : 'zoom-out';
}

function lbApply(animate) {
    const lb = lightbox;
    if (!lb) return;
    lbClamp(lb);
    lb.img.style.transition = animate ? 'transform 0.4s cubic-bezier(0.25, 1, 0.2, 1)' : 'none';
    lb.img.style.transform = `translate(${lb.tx}px, ${lb.ty}px) scale(${lb.s})`;
    lbCursor(lb);
}

// zoom to newScale while keeping the screen point (cx, cy) in place
function lbZoomAt(newScale, cx, cy, animate) {
    const lb = lightbox;
    if (!lb) return;
    newScale = Math.min(LB_MAX_ZOOM, Math.max(1, newScale));
    const k = newScale / lb.s;
    lb.tx = cx - (cx - lb.tx) * k;
    lb.ty = cy - (cy - lb.ty) * k;
    lb.s = newScale;
    lbApply(animate);
}

function sizeLightbox() {
    const lb = lightbox;
    if (!lb) return;
    const h = window.innerHeight - 16; // same 8px margin as the cover slide
    lb.bh = h;
    lb.bw = Math.round(h * lb.ratio);
    lb.img.style.width = lb.bw + 'px';
    lb.img.style.height = lb.bh + 'px';
    lbApply(false);
}

function openLightbox(frame) {
    if (lightbox) return;
    const thumb = frame.querySelector('img');
    if (!thumb || !thumb.naturalWidth) return;

    const el = document.createElement('div');
    el.className = 'fixed inset-0 z-40 overflow-hidden bg-white touch-none opacity-0 transition-opacity duration-500';
    const img = document.createElement('img');
    img.alt = thumb.alt;
    img.draggable = false;
    img.className = 'absolute top-0 left-0 max-w-none select-none';
    img.style.transformOrigin = 'top left';
    img.src = thumb.currentSrc || thumb.src;
    el.appendChild(img);
    document.getElementById('projectWindow').appendChild(el);

    const lb = lightbox = {
        el, img, frame, ratio: thumb.naturalWidth / thumb.naturalHeight,
        s: 1, tx: 0, ty: 8, bw: 0, bh: 0,
        pointers: new Map(), moved: false, dragging: false, startX: 0, startY: 0, openTimer: null
    };

    // full-height size, centred (wide images start centred too)
    lb.bh = window.innerHeight - 16;
    lb.bw = Math.round(lb.bh * lb.ratio);
    img.style.width = lb.bw + 'px';
    img.style.height = lb.bh + 'px';
    lb.tx = (window.innerWidth - lb.bw) / 2;
    lbClamp(lb);
    lbCursor(lb);

    // grow from the thumbnail's position to the full-height position
    const first = frame.getBoundingClientRect();
    img.style.transition = 'none';
    img.style.transform = `translate(${first.left}px, ${first.top}px) scale(${first.width / lb.bw}, ${first.height / lb.bh})`;
    void img.offsetWidth;
    img.style.transition = 'transform 0.7s cubic-bezier(0.25, 1, 0.2, 1)';
    img.style.transform = `translate(${lb.tx}px, ${lb.ty}px) scale(1)`;
    el.classList.remove('opacity-0');
    lb.openTimer = setTimeout(() => lbApply(false), 750);

    // one finger / mouse drags, two fingers pinch
    el.addEventListener('pointerdown', (e) => {
        el.setPointerCapture(e.pointerId);
        lb.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (lb.pointers.size === 1) {
            lb.moved = false;
            lb.startX = e.clientX;
            lb.startY = e.clientY;
        } else {
            lb.moved = true; // a second finger means pinching, never a tap
        }
        lb.dragging = lb.pointers.size === 1;
        lbApply(false);
    });

    el.addEventListener('pointermove', (e) => {
        const p = lb.pointers.get(e.pointerId);
        if (!p) return;

        if (lb.pointers.size === 1) {
            if (Math.hypot(e.clientX - lb.startX, e.clientY - lb.startY) > 6) lb.moved = true;
            lb.tx += e.clientX - p.x;
            lb.ty += e.clientY - p.y;
            p.x = e.clientX;
            p.y = e.clientY;
            lbApply(false);
        } else if (lb.pointers.size === 2) {
            const [a, b] = [...lb.pointers.values()];
            const prevDist = Math.hypot(a.x - b.x, a.y - b.y);
            const prevCx = (a.x + b.x) / 2;
            const prevCy = (a.y + b.y) / 2;
            p.x = e.clientX;
            p.y = e.clientY;
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            const cx = (a.x + b.x) / 2;
            const cy = (a.y + b.y) / 2;
            lb.tx += cx - prevCx; // follow the midpoint, then zoom around it
            lb.ty += cy - prevCy;
            if (prevDist > 0) lbZoomAt(lb.s * dist / prevDist, cx, cy, false);
            else lbApply(false);
        }
    });

    const endPointer = (e) => {
        if (!lb.pointers.has(e.pointerId)) return;
        lb.pointers.delete(e.pointerId);
        lb.dragging = false;
        if (lb.pointers.size > 0) return;

        if (!lb.moved && e.type === 'pointerup') {
            if (lb.s > 1.05) lbZoomAt(1, e.clientX, e.clientY, true); // tap while zoomed: back to fit
            else closeLightbox();                                      // tap at normal size: close
        } else {
            lbApply(false);
        }
    };
    el.addEventListener('pointerup', endPointer);
    el.addEventListener('pointercancel', endPointer);

    el.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.ctrlKey) { // trackpad pinch, or ctrl + scroll wheel
            lbZoomAt(lb.s * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY, false);
            return;
        }
        const wide = lb.bw * lb.s > window.innerWidth;
        const fitsHeight = lb.bh * lb.s <= window.innerHeight;
        if (wide && fitsHeight && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            lb.tx -= e.deltaY; // vertical wheel scrolls sideways
        } else {
            lb.tx -= e.deltaX;
            lb.ty -= e.deltaY;
        }
        lbApply(false);
    }, { passive: false });
}

function closeLightbox(refocus) {
    const lb = lightbox;
    if (!lb) return;
    lightbox = null;
    clearTimeout(lb.openTimer);

    // shrink back to the thumbnail
    const first = lb.frame.getBoundingClientRect();
    if (lb.frame.isConnected && first.width > 0) {
        lb.img.style.transition = 'transform 0.7s cubic-bezier(0.25, 1, 0.2, 1)';
        lb.img.style.transform = `translate(${first.left}px, ${first.top}px) scale(${first.width / lb.bw}, ${first.height / lb.bh})`;
    }
    lb.el.style.pointerEvents = 'none';
    lb.el.classList.add('opacity-0');
    setTimeout(() => lb.el.remove(), 600);
    if (refocus && lb.frame.isConnected) lb.frame.focus({ preventScroll: true });
}

// keyboard: + / - zoom, 0 resets
window.addEventListener('keydown', (e) => {
    if (!lightbox) return;
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    if (e.key === '+' || e.key === '=') lbZoomAt(lightbox.s * 1.25, cx, cy, true);
    else if (e.key === '-') lbZoomAt(lightbox.s / 1.25, cx, cy, true);
    else if (e.key === '0') lbZoomAt(1, cx, cy, true);
});

window.addEventListener('resize', () => {
    layoutDetailGrid();
    sizeLightbox();
});

function openProject(index) {
    const project = PROJECTS[index];
    if (!project) return;
    const imgId = `img-${index + 1}`;
    const originImg = document.getElementById(imgId);
    if (!originImg || originImg.hidden) return;

    const title = project.title;
    currentIndex = index;
    currentImgId = imgId;
    currentOriginRect = originImg.getBoundingClientRect();

    const win = document.getElementById('projectWindow');
    const projectImg = document.getElementById('projectImage');
    const projectBg = document.getElementById('projectBg');
    const projectScroller = document.getElementById('projectScroller');
    const closeBtn = document.getElementById('closeBtn');
    const coverSrc = originImg.currentSrc || originImg.src;

    clearTimeout(transitionTimeout);
    projectImg.style.opacity = '1';
    projectScroller.style.opacity = '0';
    projectScroller.classList.add('pointer-events-none');
    projectScroller.scrollLeft = 0;

    projectImg.src = coverSrc;

    const specRows = Object.entries(project.specs || DEFAULT_SPECS).map(([key, value], idx, all) =>
        `<li class="flex justify-between ${idx < all.length - 1 ? 'border-b border-white/10 ' : ''}pb-2"><span>${escapeHtml(key)}</span> <span>${escapeHtml(String(value))}</span></li>`
    ).join('');

    // every dynamic value is escaped; the image grid is filled in by layoutDetailGrid()
    projectScroller.innerHTML = `
        <div class="slide-full h-full shrink-0 relative">
            <img data-cover alt="" class="w-full h-full object-cover">
        </div>
        <div class="h-full shrink-0 flex flex-row md:flex-col gap-2">
            <div class="w-[85vw] md:w-[600px] lg:w-[700px] h-full md:h-auto md:flex-1 min-h-0 bg-transparent p-8 md:p-12 flex flex-col justify-center">
                <h4 class="text-6xl md:text-7xl lg:text-8xl text-transparent font-bold leading-[0.85] tracking-tight text-stroke-blue">${formatTitle(title)}</h4>
            </div>
            <div class="w-[85vw] md:w-[400px] h-full md:h-auto md:flex-1 min-h-0 bg-transparent p-8 md:p-12 flex flex-col justify-center">
                <p class="text-zinc-600 leading-none text-base md:text-lg">${escapeHtml(project.description || DEFAULT_DESCRIPTION)}</p>
            </div>
        </div>
        <div data-detail-grid class="h-full shrink-0 flex flex-col gap-2"></div>
        <div class="w-[85vw] md:w-[350px] h-full shrink-0 bg-[#172554] p-8 md:p-12 flex flex-col justify-center text-white border border-[#172554]">
            <h5 class="text-xl font-bold mb-6 text-white leading-none">specifications</h5>
            <ul class="space-y-3 text-sm lg:text-base opacity-90 border-t border-white/20 pt-6 leading-none">
                ${specRows}
            </ul>
        </div>
        <div class="w-[10vw] h-full shrink-0"></div>
    `;

    const coverEl = projectScroller.querySelector('img[data-cover]');
    coverEl.src = coverSrc;
    coverEl.alt = originImg.alt;

    // images 02, 03 ... of the project folder: each one joins the grid as soon as it is ready
    const token = ++openToken;
    detailImgs = [];
    const loads = loadProjectImages(index);
    const slots = new Array(loads.length).fill(null);
    loads.forEach((promise, k) => promise.then((img) => {
        if (token !== openToken) return; // another project was opened meanwhile
        slots[k] = img;
        detailImgs = slots.filter(Boolean);
        layoutDetailGrid();
    }));

    win.classList.remove('hidden', 'pointer-events-none');
    projectImg.style.transition = 'none';
    projectImg.style.top = currentOriginRect.top + 'px';
    projectImg.style.left = currentOriginRect.left + 'px';
    projectImg.style.width = currentOriginRect.width + 'px';
    projectImg.style.height = currentOriginRect.height + 'px';

    void projectImg.offsetWidth;

    projectImg.style.transition = 'all 0.8s cubic-bezier(0.25, 1, 0.2, 1)';
    projectImg.style.top = '8px';
    projectImg.style.left = '8px';
    projectImg.style.width = 'calc(100vw - 16px)';
    projectImg.style.height = 'calc(100vh - 16px)';

    projectBg.style.opacity = '1';

    transitionTimeout = setTimeout(() => {
        projectScroller.style.opacity = '1';
        projectScroller.classList.remove('pointer-events-none');
        projectImg.style.opacity = '0';

        closeBtn.style.opacity = '1';
        closeBtn.style.transform = 'translateY(0)';
        closeBtn.classList.remove('pointer-events-none');
        closeBtn.focus();
    }, 800);

    document.body.style.overflow = 'hidden';
}

function closeProject() {
    if (!currentOriginRect) return;

    const projectImg = document.getElementById('projectImage');
    const projectBg = document.getElementById('projectBg');
    const projectScroller = document.getElementById('projectScroller');
    const closeBtn = document.getElementById('closeBtn');

    clearTimeout(transitionTimeout);

    closeBtn.style.opacity = '0';
    closeBtn.style.transform = 'translateY(-10px)';
    closeBtn.classList.add('pointer-events-none');

    projectScroller.style.opacity = '0';
    projectScroller.classList.add('pointer-events-none');

    projectImg.style.opacity = '1';
    projectScroller.scrollLeft = 0;
    projectBg.style.opacity = '0';

    const originImg = document.getElementById(currentImgId);
    if (originImg) {
        currentOriginRect = originImg.getBoundingClientRect();
    }

    void projectImg.offsetWidth;

    projectImg.style.top = currentOriginRect.top + 'px';
    projectImg.style.left = currentOriginRect.left + 'px';
    projectImg.style.width = currentOriginRect.width + 'px';
    projectImg.style.height = currentOriginRect.height + 'px';

    transitionTimeout = setTimeout(() => {
        document.getElementById('projectWindow').classList.add('hidden', 'pointer-events-none');
        document.body.style.overflow = '';
        const opener = document.querySelector(`[data-open="${currentIndex}"]`);
        if (opener) opener.focus();
    }, 800);
}

const scroller = document.getElementById('projectScroller');
scroller.addEventListener('wheel', (evt) => {
    if (Math.abs(evt.deltaY) > Math.abs(evt.deltaX)) {
        evt.preventDefault();
        scroller.scrollLeft += evt.deltaY;
    }
});

// --- INFO PANEL ---
const infoPanel = document.getElementById('infoPanel');

function toggleInfoPanel() {
    if (infoPanel.classList.contains('translate-x-full')) {
        infoPanel.inert = false;
        infoPanel.classList.remove('translate-x-full');
        infoPanel.classList.add('translate-x-0');
        document.body.style.overflow = 'hidden';
    } else {
        infoPanel.inert = true;
        infoPanel.classList.remove('translate-x-0');
        infoPanel.classList.add('translate-x-full');
        document.body.style.overflow = '';
    }
}

// start loading a project's images as soon as its tile is hovered, focused or touched
const prefetchFrom = (e) => {
    const tile = e.target.closest && e.target.closest('[data-index]');
    if (tile) loadProjectImages(Number(tile.dataset.index));
};
document.addEventListener('pointerover', prefetchFrom);
document.addEventListener('focusin', prefetchFrom);
document.addEventListener('touchstart', prefetchFrom, { passive: true });

// --- CLICK + KEYBOARD WIRING (replaces inline onclick attributes) ---
const actions = {
    'open-cork': openCorkBoard,
    'close-cork': closeCorkBoard,
    'toggle-info': toggleInfoPanel,
    'close-project': closeProject
};

document.addEventListener('click', (e) => {
    const frame = e.target.closest('[data-lightbox]');
    if (frame) {
        openLightbox(frame);
        return;
    }
    const opener = e.target.closest('[data-open]');
    if (opener) {
        openProject(Number(opener.dataset.open));
        return;
    }
    const trigger = e.target.closest('[data-action]');
    if (trigger && Object.prototype.hasOwnProperty.call(actions, trigger.dataset.action)) {
        actions[trigger.dataset.action]();
    }
});

window.addEventListener('keydown', (e) => {
    // Enter / Space activate the div-based buttons
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]')) {
        e.preventDefault();
        e.target.click();
        return;
    }

    if (e.key === 'Escape') {
        if (lightbox) {
            closeLightbox(true);
            return;
        }

        const projectWindow = document.getElementById('projectWindow');
        if (!projectWindow.classList.contains('hidden')) {
            closeProject();
            return;
        }

        if (isCorkOpen) {
            closeCorkBoard();
            return;
        }

        if (infoPanel.classList.contains('translate-x-0')) {
            toggleInfoPanel();
            return;
        }

        if (document.activeElement === searchInput || searchInput.value !== '') {
            searchInput.value = '';
            searchInput.blur();
            filterProjects('');
            closeSearch();
        }
    }
});
