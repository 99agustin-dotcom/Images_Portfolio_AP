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

// loads <folder>/<nn>.<ext> (folder is a path from the repo root), trying each extension in turn
function setImage(img, folder, n, onFail) {
    let attempt = 0;
    const tryNext = () => {
        if (attempt >= IMAGE_EXTENSIONS.length) {
            img.onerror = null;
            if (onFail) onFail();
            return;
        }
        img.src = `${folder}/${pad(n)}.${IMAGE_EXTENSIONS[attempt++]}`;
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
        imageTile.innerHTML = `<div class="project-item group relative overflow-hidden bg-zinc-100 aspect-[3/2] w-full h-full"><img id="img-${i + 1}" class="w-full h-full object-cover"></div>`;

        const cover = imageTile.querySelector('img');
        cover.alt = searchTitle;
        cover.decoding = 'async';
        if (i >= 2) cover.loading = 'lazy'; // first row loads immediately
        setImage(cover, folderOf(project), 1, () => { cover.hidden = true; });

        const textTile = document.createElement('div');
        textTile.className = WRAPPER_CLASS;
        textTile.dataset.title = searchTitle;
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

// resolves with the loaded <img>, or null if the file doesn't exist
function loadDetail(folder, n) {
    return new Promise((resolve) => {
        const img = new Image();
        img.alt = '';
        img.decoding = 'async';
        img.onload = () => resolve(img);
        setImage(img, folder, n, () => resolve(null));
    });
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
        img.className = 'block shrink-0 max-w-none' + (i === 0 ? ' grayscale hover:grayscale-0 transition-all duration-700' : '');
        img.style.width = w + 'px';
        img.style.height = rowH + 'px';
        const r = rowWidths.indexOf(Math.min(...rowWidths));
        rowEls[r].appendChild(img);
        rowWidths[r] += w + GAP;
    });
}

window.addEventListener('resize', layoutDetailGrid);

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

    // load images 02, 03 ... of the project folder, then lay them out together
    const token = ++openToken;
    detailImgs = [];
    const folder = folderOf(project);
    const loads = [];
    for (let n = 2; n <= project.images; n++) loads.push(loadDetail(folder, n));
    Promise.all(loads).then((imgs) => {
        if (token !== openToken) return; // another project was opened meanwhile
        detailImgs = imgs.filter(Boolean);
        layoutDetailGrid();
    });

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

// --- CLICK + KEYBOARD WIRING (replaces inline onclick attributes) ---
const actions = {
    'open-cork': openCorkBoard,
    'close-cork': closeCorkBoard,
    'toggle-info': toggleInfoPanel,
    'close-project': closeProject
};

document.addEventListener('click', (e) => {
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
