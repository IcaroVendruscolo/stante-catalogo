let currentFilter = null;
let currentSlideIndex = 0;
let carouselInterval;
const heroMovies = [];

document.addEventListener('DOMContentLoaded', () => {
    setupCategoryDropdown();
    setupHeroCarousel();
    setupSearch();
    setupScroll();
    renderCatalog();
});

function setupCategoryDropdown() {
    const dropdowns = document.querySelectorAll('.dropdown-menu'); 
    
    dropdowns.forEach(dropdown => {
        dropdown.innerHTML = ''; 
        categories.forEach(category => {
            const link = document.createElement('a');
            link.href = '#';
            link.textContent = category;
            link.onclick = (e) => {
                e.preventDefault();
                filterByCategory(category);
                document.querySelectorAll('.dropdown-menu').forEach(d => d.classList.remove('active'));
            };
            dropdown.appendChild(link);
        });
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.category-dropdown')) {
            document.querySelectorAll('.dropdown-menu').forEach(d => d.classList.remove('active'));
        }
    });
}

function toggleCategories(e) {
    e.preventDefault();
    e.stopPropagation();
    // Acha exatamente o menu de categorias abaixo de quem foi clicado
    const dropdown = e.target.nextElementSibling;
    if(dropdown) dropdown.classList.toggle('active');
}

// --- SISTEMA DE PESQUISA EXCLUSIVO DO MOBILE ---
window.openMobileSearch = function() {
    document.getElementById('mobileSearchBar').style.display = 'flex';
    document.getElementById('mobileSearchInput').focus();
};

window.closeMobileSearch = function() {
    document.getElementById('mobileSearchBar').style.display = 'none';
    document.getElementById('mobileSearchInput').value = '';
    
    // Envia um "vazio" pra busca principal pra limpar a tela
    const originalInput = document.getElementById('searchInput');
    originalInput.value = '';
    originalInput.dispatchEvent(new Event('input', { bubbles: true }));
};

window.syncMobileSearch = function(e) {
    // Clona o que é digitado no celular para a caixa de pesquisa do cérebro
    const originalInput = document.getElementById('searchInput');
    originalInput.value = e.target.value;
    originalInput.dispatchEvent(new Event('input', { bubbles: true }));
};

// =========================================== //
// ORDENAÇÃO                                   //
// =========================================== //
let currentSortOrder = 'default';
let currentFilteredMovies = []; // guarda os filmes do filtro ativo para re-ordenar

function sortMovies(list) {
    const sorted = [...list];
    if (currentSortOrder === 'year_asc') {
        sorted.sort((a, b) => {
            const ya = parseInt(a.year) || 0;
            const yb = parseInt(b.year) || 0;
            return ya - yb;
        });
    } else if (currentSortOrder === 'year_desc') {
        sorted.sort((a, b) => {
            const ya = parseInt(a.year) || 0;
            const yb = parseInt(b.year) || 0;
            return yb - ya;
        });
    }
    return sorted;
}

function showSortControls(visible) {
    const el = document.getElementById('sortControls');
    if (!el) return;
    if (visible) {
        el.classList.add('visible');
        // Sincroniza o valor do select fixo com o estado atual
        const sel = document.getElementById('sortSelect');
        if (sel) sel.value = currentSortOrder;
    } else {
        el.classList.remove('visible');
        const sel = document.getElementById('sortSelect');
        if (sel) sel.value = 'default';
        currentSortOrder = 'default';
    }
}

window.applySortOrder = function() {
    // Pega o select ativo — inline (catalog) ou fixo (busca por texto)
    const selectEl = document.getElementById('sortSelectInline') || document.getElementById('sortSelect');
    if (!selectEl) return;
    currentSortOrder = selectEl.value;
    const sorted = sortMovies(currentFilteredMovies);

    const searchGrid = document.getElementById('searchGrid');

    if (searchGrid.style.display === 'grid') {
        // Contexto: busca por texto
        searchGrid.innerHTML = '';
        sorted.forEach(movie => {
            const img = document.createElement('img');
            img.className = 'poster';
            img.src = movie.poster;
            img.alt = movie.title;
            img.referrerPolicy = 'no-referrer';
            img.onclick = () => openModal(movie);
            searchGrid.appendChild(img);
        });
    } else {
        // Contexto: filtro por categoria ou tipo
        renderCatalog(sorted);
    }
};

function filterByCategory(category) {
    currentFilter = category;
    const filtered = movies.filter(m => 
        Array.isArray(m.category) ? m.category.includes(category) : m.category === category
    );
    currentFilteredMovies = filtered;
    currentSortOrder = 'default';
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('carouselDots').style.display = 'none';
    document.getElementById('searchResultsTitle').style.display = 'block';
    document.getElementById('searchResultsTitle').textContent = category;
    document.getElementById('searchGrid').style.display = 'none';
    document.getElementById('catalog').style.display = 'block';
    showSortControls(false);
    showViewToggle(true);
    renderCatalog(filtered);
}        
// =========================================== //
// NOVO: CARROSSEL ARRASTÁVEL & AUTOMÁTICO (5s) //
// =========================================== //
function setupHeroCarousel() {
    const carouselIds = [115, 231, 2, 123, 138, 10];
    const carouselEl = document.getElementById('heroCarousel');
    const dotsEl = document.getElementById('carouselDots');
    const wrapper = document.getElementById('heroCarouselWrapper');
    
    // Variáveis de controle de estado
    let isDragging = false;
    let startPos = 0;
    let currentTranslate = 0;
    let prevTranslate = 0;
    let animationID = 0;
    let currentIndex = 0;
    let autoSlideInterval;

    // Popula o carrossel (mesma lógica)
    heroMovies.length = 0; // Limpa o array anterior
    carouselIds.forEach(id => {
        const movie = movies.find(m => m.id === id);
        if (movie) {
            if (!movie.heroImage) movie.heroImage = movie.poster;
            if (!movie.heroImageMobile) movie.heroImageMobile = movie.poster || movie.heroImage;
            heroMovies.push(movie);
        }
    });

    carouselEl.innerHTML = '';
    dotsEl.innerHTML = '';

    // Resolve caminhos relativos para URL absoluta (evita quebra ao usar var() em css/style.css)
    const resolveAssetUrl = (path) => {
        if (!path) return '';
        if (/^(https?:|data:|blob:)/i.test(path)) return path;
        try {
            return new URL(encodeURI(path), document.baseURI).href;
        } catch {
            return encodeURI(path);
        }
    };

    // Cria o HTML dos slides (mesma lógica)
    heroMovies.forEach((movie, index) => {
        const slide = document.createElement('div');
        slide.className = `hero-slide ${index === 0 ? 'active' : ''}`;
        slide.style.setProperty('--bg-desktop', `url("${resolveAssetUrl(movie.heroImage)}")`);
        slide.style.setProperty('--bg-mobile', `url("${resolveAssetUrl(movie.heroImageMobile)}")`);
        slide.innerHTML = `
            <div class="hero-content">
                <h1 class="hero-title">${movie.title}</h1>
                <p class="hero-desc">${movie.synopsis}</p>
                <button class="btn btn-primary" onclick='window.openModalById(${movie.id}, event)'>Mais Informações</button>
            </div>
        `;
        // Ao invés de clique direto, vamos usar os eventos de arrastar
        carouselEl.appendChild(slide);

        const dot = document.createElement('div');
        dot.className = `dot ${index === 0 ? 'active' : ''}`;
        dot.innerHTML = `
            <svg class="dot-ring" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
                <circle class="dot-ring-bg" cx="9" cy="9" r="7"/>
                <circle class="dot-ring-progress" cx="9" cy="9" r="7"/>
            </svg>
            <div class="dot-inner"></div>
        `;
        dot.onclick = () => goToSlide(index);
        dotsEl.appendChild(dot);
    });

    // Clona o primeiro e joga no fim para o loop (mesma lógica)
    if (heroMovies.length > 0) {
        const cloneSlide = carouselEl.firstElementChild.cloneNode(true);
        cloneSlide.classList.remove('active');
        carouselEl.appendChild(cloneSlide);
    }

    // ===== LÓGICA DE ARRASTAR =====

    // Funções Auxiliares
    function getPositionX(event) {
        return event.type.includes('mouse') ? event.pageX : event.touches[0].clientX;
    }

    function setCarouselPosition() {
        carouselEl.style.transition = 'none'; // Desliga a animação padrão do CSS enquanto arrasta
        carouselEl.style.transform = `translateX(${currentTranslate}px)`;
    }

    function animation() {
        setCarouselPosition();
        if (isDragging) requestAnimationFrame(animation);
    }

    function goToSlide(index, withAnimation = true) {
        const slides = document.querySelectorAll('.hero-slide');
        const dots = document.querySelectorAll('.dot');
        if (slides.length === 0) return;

        currentIndex = index;

        // Atualiza o estado visual (classes active)
        slides.forEach((slide, idx) => {
            slide.classList.remove('active');
            if (idx === currentIndex) slide.classList.add('active');
        });

        const realDotIndex = currentIndex >= dots.length ? 0 : currentIndex;
        dots.forEach((dot, idx) => {
            dot.classList.remove('active');
            // Reseta a animação do anel antes de reativar
            const progress = dot.querySelector('.dot-ring-progress');
            if (progress) {
                progress.style.animation = 'none';
                void progress.offsetWidth; // força reflow
                progress.style.animation = '';
            }
            if (idx === realDotIndex) dot.classList.add('active');
        });

        // Calcula a nova posição
        const activeSlide = slides[currentIndex];
        const offsetLeft = activeSlide.offsetLeft;
        const centerOffset = (wrapper.clientWidth - activeSlide.offsetWidth) / 2;
        currentTranslate = -(offsetLeft - centerOffset);
        prevTranslate = currentTranslate;

        // Aplica a posição com ou sem animação
        if (withAnimation) {
            carouselEl.style.transition = 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)';
            carouselEl.style.transform = `translateX(${currentTranslate}px)`;
        } else {
            carouselEl.style.transition = 'none';
            carouselEl.style.transform = `translateX(${currentTranslate}px)`;
        }

        // Lógica do loop infinito
        if (currentIndex === slides.length - 1) {
            setTimeout(() => {
                goToSlide(0, false); // Pula de volta para o primeiro sem animação
            }, 600);
        }

        startCarousel(); // Reseta o temporizador de 5s toda vez que mudar de slide
    }

    function nextSlide() {
        const slides = document.querySelectorAll('.hero-slide');
        if (slides.length <= 1) return;
        goToSlide(currentIndex + 1);
    }

    function startCarousel() {
        if (autoSlideInterval) clearInterval(autoSlideInterval);
        autoSlideInterval = setInterval(nextSlide, 5000); // 5 segundos
    }

    // ===== EVENTOS DO MOUSE/TOQUE =====

    function dragStart(event) {
        isDragging = true;
        startPos = getPositionX(event);
        animationID = requestAnimationFrame(animation);
        carouselEl.style.cursor = 'grabbing';
        if (autoSlideInterval) clearInterval(autoSlideInterval); // Pausa o auto-slide enquanto arrasta
    }

    function dragMove(event) {
        if (!isDragging) return;
        const currentPosition = getPositionX(event);
        currentTranslate = prevTranslate + (currentPosition - startPos);
    }

    function dragEnd() {
        isDragging = false;
        cancelAnimationFrame(animationID);
        carouselEl.style.cursor = 'grab';

        // Calcula o quanto o usuário arrastou (em px)
        const movedBy = currentTranslate - prevTranslate;

        // Se o movimento foi maior que 100px para a esquerda, vai pro próximo
        if (movedBy < -100 && currentIndex < heroMovies.length) {
            goToSlide(currentIndex + 1);
        }
        // Se o movimento foi maior que 100px para a direita, vai pro anterior
        else if (movedBy > 100 && currentIndex > 0) {
            goToSlide(currentIndex - 1);
        }
        // Se não arrastou o suficiente, volta para o slide atual (snap back)
        else {
            goToSlide(currentIndex);
        }
    }

    // Escuta os eventos no próprio trilho
    // Mouse
    carouselEl.addEventListener('mousedown', dragStart);
    carouselEl.addEventListener('mousemove', dragMove);
    carouselEl.addEventListener('mouseleave', dragEnd); // Se o mouse sair do carrossel, termina o drag
    window.addEventListener('mouseup', dragEnd); // Garante que termine mesmo se soltar fora

    // Touch
    carouselEl.addEventListener('touchstart', dragStart);
    carouselEl.addEventListener('touchmove', dragMove);
    carouselEl.addEventListener('touchend', dragEnd);

    // Inicializa a posição e o auto-slide
    window.addEventListener('resize', () => goToSlide(currentIndex, false)); // Ajusta sem animação no resize
    setTimeout(() => goToSlide(0, false), 100); // Força a primeira posição sem animação
}



// =========================================== //
// HELPER: cria um poster-wrapper com botão    //
// de "Assistido" integrado                    //
// =========================================== //
function createPosterWrapper(movie) {
    const wrapper = document.createElement('div');
    wrapper.className = 'poster-wrapper';
    wrapper.dataset.movieId = movie.id;

    const watchedList = window.loggedUser?.watched || [];
    const isWatched = watchedList.includes(movie.id);
    if (isWatched) wrapper.classList.add('is-watched');

    const img = document.createElement('img');
    img.className = 'poster';
    img.src = movie.poster;
    img.alt = movie.title;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.onclick = () => openModal(movie);

    const btn = document.createElement('button');
    btn.className = 'watched-btn' + (isWatched ? ' watched' : '');
    btn.title = isWatched ? 'Marcar como não assistido' : 'Marcar como assistido';
    btn.innerHTML = '✓';
    btn.onclick = (e) => {
        e.stopPropagation();
        window.toggleWatched(movie.id, wrapper, btn);
    };

    wrapper.appendChild(img);
    wrapper.appendChild(btn);
    return wrapper;
}

function renderCatalog(filteredMovies = movies) {
    const catalogEl = document.getElementById('catalog');
    if (!catalogEl) return;
    catalogEl.innerHTML = '';

    // Injeta ordenação inline quando há filtro ativo
    if (currentFilter) {
        const sortHTML = `
            <div id="sortControlsInline" class="sort-controls visible" style="margin: 10px 4% 18px;">
                <span class="sort-label">Ordenar por</span>
                <select id="sortSelectInline" class="sort-select" onchange="applySortOrder()">
                    <option value="default" ${currentSortOrder === 'default' ? 'selected' : ''}>Padrão</option>
                    <option value="year_asc" ${currentSortOrder === 'year_asc' ? 'selected' : ''}>Ano (mais antigo)</option>
                    <option value="year_desc" ${currentSortOrder === 'year_desc' ? 'selected' : ''}>Ano (mais novo)</option>
                </select>
            </div>`;
        catalogEl.insertAdjacentHTML('beforeend', sortHTML);
        document.getElementById('sortControls').classList.remove('visible');
    }
    
    if (!currentFilter && filteredMovies === movies) {
        // Destaques
        const featuredMovies = movies.filter(m => m.featured);
        if (featuredMovies.length > 0) {
            const row = document.createElement('div');
            row.className = 'row';
            row.innerHTML = `<h2 class="row-title">Destaques</h2>`;
            const postersContainer = document.createElement('div');
            postersContainer.className = 'row-posters';
            featuredMovies.forEach(movie => {
                postersContainer.appendChild(createPosterWrapper(movie));
            });
            row.appendChild(postersContainer);
            catalogEl.appendChild(row);
        }

        // Coleções
        const collRow = document.createElement('div');
        collRow.className = 'row collections-row';
        const collContainer = document.createElement('div');
        collContainer.className = 'collections-track';
        collections.forEach(coll => {
            const img = document.createElement('img');
            img.className = 'collection-poster';
            img.src = coll.poster;
            img.alt = coll.title;
            img.onclick = () => openCollectionView(coll);
            collContainer.appendChild(img);
        });
        collRow.appendChild(collContainer);
        catalogEl.appendChild(collRow);
        // Ativa drag com mouse após inserir no DOM
        requestAnimationFrame(() => setupCollectionsDrag());
    }

    // Categorias
    categories.forEach(category => {
        const isCategoryFilter = currentFilter && categories.includes(currentFilter);
        if (isCategoryFilter && category !== currentFilter) return;

        const categoryMovies = filteredMovies.filter(m => 
            Array.isArray(m.category) ? m.category.includes(category) : m.category === category
        );
        if (categoryMovies.length === 0) return;
        
        const row = document.createElement('div');
        row.className = 'row';
        if (!isCategoryFilter) {
            row.innerHTML = `<h2 class="row-title">${category}</h2>`;
        }

        const categoryPostersContainer = document.createElement('div');
        if (isCategoryFilter) {
            categoryPostersContainer.className = 'search-grid';
            categoryPostersContainer.style.display = 'grid';
            categoryPostersContainer.style.paddingTop = '20px';
        } else {
            categoryPostersContainer.className = 'row-posters';
        }

        categoryMovies.forEach(movie => {
            categoryPostersContainer.appendChild(createPosterWrapper(movie));
        });
        
        row.appendChild(categoryPostersContainer);
        catalogEl.appendChild(row);
    });
}

// =========================================== //
// ASSISTIDO — toggle + tela                   //
// =========================================== //
window.openWatchedScreen = function() {
    closeProfileMenu();
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('carouselDots').style.display = 'none';
    document.getElementById('catalog').style.display = 'none';
    document.getElementById('searchResultsTitle').style.display = 'none';
    document.getElementById('searchGrid').style.display = 'none';

    const view = document.getElementById('watchedView');
    const grid = document.getElementById('watchedGrid');
    grid.innerHTML = '';

    const watchedArray = window.loggedUser?.watched || [];
    if (watchedArray.length === 0) {
        grid.innerHTML = '<p style="color:#666; padding: 20px 0; grid-column: 1/-1;">Nenhum título marcado como assistido ainda.</p>';
    } else {
        watchedArray.forEach(id => {
            const movie = window.movies.find(m => m.id === id);
            if (movie) {
                const wrapper = createPosterWrapper(movie);
                wrapper.style.width = '100%';
                grid.appendChild(wrapper);
            }
        });
    }

    view.style.display = 'block';
    window.scrollTo(0, 0);
};

window.closeWatchedScreen = function() {
    document.getElementById('watchedView').style.display = 'none';
    window.resetSearch();
};

// =========================================== //
// MODO GRADE / CARROSSEL                      //
// =========================================== //
let isGridMode = false;

window.toggleViewMode = function() {
    isGridMode = !isGridMode;
    const catalog = document.getElementById('catalog');
    const btn = document.getElementById('viewToggleBtn');

    if (isGridMode) {
        catalog.classList.add('grid-mode');
        btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>`;
        btn.title = 'Voltar para carrossel';
    } else {
        catalog.classList.remove('grid-mode');
        btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>`;
        btn.title = 'Modo grade';
    }
};

function showViewToggle(visible) {
    const btn = document.getElementById('viewToggleBtn');
    if (visible) btn.classList.add('visible');
    else btn.classList.remove('visible');
}

// =========================================== //
// ESTATÍSTICAS                                //
// =========================================== //
function hideMainContent() {
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('carouselDots').style.display = 'none';
    document.getElementById('catalog').style.display = 'none';
    document.getElementById('searchResultsTitle').style.display = 'none';
    document.getElementById('searchGrid').style.display = 'none';
    document.getElementById('sortControls').classList.remove('visible');
    showViewToggle(false);
}

window.openStatsView = function() {
    hideMainContent();
    document.getElementById('statsView').classList.add('visible');
    // Troca "Estatísticas" por "← Voltar" no nav desktop
    const navItem = document.getElementById('statsNavItem');
    if (navItem) navItem.innerHTML = `<a onclick="closeStatsView()" style="color: var(--accent-color);">← Voltar</a>`;
    // Troca pílula mobile
    const pill = document.getElementById('statsMobilePill');
    if (pill) { pill.textContent = '← Voltar'; pill.onclick = closeStatsView; }
    window.scrollTo(0, 0);
    renderStats();
};

window.closeStatsView = function() {
    document.getElementById('statsView').classList.remove('visible');
    // Restaura "Estatísticas" no nav desktop
    const navItem = document.getElementById('statsNavItem');
    if (navItem) navItem.innerHTML = `<a onclick="openStatsView()">Estatísticas</a>`;
    // Restaura pílula mobile
    const pill = document.getElementById('statsMobilePill');
    if (pill) { pill.textContent = '📊 Stats'; pill.onclick = openStatsView; }
    window.resetSearch();
};

function renderStats() {
    const all = window.movies;
    const films = all.filter(m => m.type === 'Filme');
    const series = all.filter(m => m.type === 'Série');
    const watched = window.loggedUser?.watched || [];

    // KPIs
    document.getElementById('statsSubtitle').textContent =
        `${all.length} títulos catalogados na sua estante`;

    const kpiData = [
        { number: all.length,     label: 'Total de Títulos' },
        { number: films.length,   label: 'Filmes' },
        { number: series.length,  label: 'Séries' },
        { number: watched.length, label: 'Assistidos' },
    ];
    const kpiGrid = document.getElementById('statsKpiGrid');
    kpiGrid.innerHTML = '';
    kpiData.forEach(k => {
        kpiGrid.innerHTML += `
            <div class="stat-kpi">
                <div class="stat-kpi-number">${k.number}</div>
                <div class="stat-kpi-label">${k.label}</div>
            </div>`;
    });

    // Por categoria
    const catCounts = {};
    all.forEach(m => {
        const cats = Array.isArray(m.category) ? m.category : [m.category];
        cats.forEach(c => { catCounts[c] = (catCounts[c] || 0) + 1; });
    });
    const sortedCats = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);
    const maxCat = sortedCats[0]?.[1] || 1;

    const catBars = document.getElementById('statsCategoryBars');
    catBars.innerHTML = '';
    sortedCats.forEach(([cat, count]) => {
        const pct = Math.round((count / maxCat) * 100);
        catBars.innerHTML += `
            <div class="stats-bar-item">
                <span class="stats-bar-name">${cat}</span>
                <div class="stats-bar-track">
                    <div class="stats-bar-fill" style="width:0%" data-width="${pct}%"></div>
                </div>
                <span class="stats-bar-count">${count}</span>
            </div>`;
    });

    // Anima as barras após inserir no DOM
    requestAnimationFrame(() => {
        catBars.querySelectorAll('.stats-bar-fill').forEach(el => {
            el.style.width = el.dataset.width;
        });
    });

    // Por década
    const decadeCounts = {};
    all.forEach(m => {
        const y = parseInt(m.year);
        if (!y) return;
        const decade = Math.floor(y / 10) * 10;
        decadeCounts[decade] = (decadeCounts[decade] || 0) + 1;
    });
    const sortedDecades = Object.entries(decadeCounts).sort((a, b) => a[0] - b[0]);

    const decadeChips = document.getElementById('statsDecadeChips');
    decadeChips.innerHTML = '';
    sortedDecades.forEach(([decade, count]) => {
        decadeChips.innerHTML += `
            <div class="decade-chip">
                <strong>${decade}s</strong> ${count} título${count > 1 ? 's' : ''}
            </div>`;
    });
}




function toggleSearch() {
    const container = document.getElementById('searchContainer');
    const input = document.getElementById('searchInput');
    container.classList.toggle('expanded');
    if (container.classList.contains('expanded')) {
        input.focus();
    }
}

function filterByType(type) {
    currentFilter = type;
    const filtered = movies.filter(m => m.type === type);
    currentFilteredMovies = filtered;
    currentSortOrder = 'default';
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('carouselDots').style.display = 'none';
    document.getElementById('searchResultsTitle').style.display = 'block';
    document.getElementById('searchResultsTitle').textContent = type === 'Filme' ? 'Filmes' : 'Séries';
    document.getElementById('searchGrid').style.display = 'none';
    document.getElementById('catalog').style.display = 'block';
    showSortControls(false);
    showViewToggle(true);
    renderCatalog(filtered);
}

function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    const catalogEl = document.getElementById('catalog');
    const heroEl = document.getElementById('heroCarouselWrapper');
    const searchResultsTitle = document.getElementById('searchResultsTitle');
    const searchGrid = document.getElementById('searchGrid');
    
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        
        if (query.length > 0) {
            heroEl.style.display = 'none';
            document.getElementById('carouselDots').style.display = 'none';
            catalogEl.style.display = 'none';
            searchResultsTitle.style.display = 'block';
            searchGrid.style.display = 'grid';
            
            const results = movies.filter(m => m.title.toLowerCase().includes(query));
            currentFilteredMovies = results;
            currentSortOrder = 'default';
            document.getElementById('sortSelect').value = 'default';
            
            searchGrid.innerHTML = '';
            if (results.length > 0) {
                searchResultsTitle.textContent = `Resultados para "${query}"`;
                showSortControls(true);
                results.forEach(movie => {
                    const img = document.createElement('img');
                    img.className = 'poster';
                    img.src = movie.poster;
                    img.alt = movie.title;
                    img.referrerPolicy = 'no-referrer';
                    img.onclick = () => openModal(movie);
                    searchGrid.appendChild(img);
                });
            } else {
                searchResultsTitle.textContent = `Nenhum resultado encontrado para "${query}"`;
                showSortControls(false);
            }
        } else {
            showSortControls(false);
            // CORREÇÃO: Verificando que tipo de filtro estava ativo antes da busca
            if (currentFilter) {
               if (categories.includes(currentFilter)) {
                   filterByCategory(currentFilter);
               } else {
                filterByType(currentFilter);
               }
            } else {
                resetSearch();
            }
        }
    });
}

function resetSearch() {
    currentFilter = null;
    currentFilteredMovies = [];
    showSortControls(false);
    showViewToggle(false);
    isGridMode = false;
    document.getElementById('catalog').classList.remove('grid-mode');
    document.getElementById('statsView').classList.remove('visible');
    // Restaura nav de stats caso estivesse em "← Voltar"
    const navItem = document.getElementById('statsNavItem');
    if (navItem && navItem.querySelector('a') && navItem.querySelector('a').textContent.includes('Voltar')) {
        navItem.innerHTML = `<a onclick="openStatsView()">Estatísticas</a>`;
    }
    const pill = document.getElementById('statsMobilePill');
    if (pill && pill.textContent.includes('Voltar')) {
        pill.textContent = '📊 Stats'; pill.onclick = openStatsView;
    }
    
    if(document.getElementById('mobileSearchInput')) document.getElementById('mobileSearchInput').value = '';
    const searchInput = document.getElementById('searchInput');
    searchInput.value = '';
    document.getElementById('searchContainer').classList.remove('expanded');
    
    document.getElementById('heroCarouselWrapper').style.display = 'block';
    document.getElementById('carouselDots').style.display = 'flex';
    document.getElementById('catalog').style.display = 'block';
    document.getElementById('searchResultsTitle').style.display = 'none';
    document.getElementById('searchGrid').style.display = 'none';
    
    renderCatalog(movies);
}


function openCollectionView(collection) {
    const view = document.getElementById('collectionView');
    const hero = document.getElementById('collectionHero');
    const title = document.getElementById('collectionTitle');
    const grid = document.getElementById('collectionGrid');
    const backBtn = document.getElementById('backToMain');

    // Hide main content
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('carouselDots').style.display = 'none';
    document.getElementById('catalog').style.display = 'none';
    document.getElementById('searchResultsTitle').style.display = 'none';
    document.getElementById('searchGrid').style.display = 'none';

    // Setup Collection View
    const resolvedColHero = new URL(encodeURI(collection.heroImage), document.baseURI).href;
    hero.style.backgroundImage = `url("${resolvedColHero}")`;
    title.textContent = collection.title;
    
    grid.innerHTML = '';
    collection.movieIds.forEach(id => {
        const movie = movies.find(m => m.id === id);
        if (movie) {
            const img = document.createElement('img');
            img.className = 'poster';
            img.src = movie.poster;
            img.alt = movie.title;
            img.onclick = () => openModal(movie);
            grid.appendChild(img);
        }
    });

    view.style.display = 'block';
    backBtn.style.display = 'flex';
    window.scrollTo(0, 0);
}

function closeCollectionView() {
    document.getElementById('collectionView').style.display = 'none';
    document.getElementById('backToMain').style.display = 'none';
    resetSearch();
}

function closeModal() {
    document.getElementById('modal').classList.remove('active');
    document.body.style.overflow = 'auto';
    // Remove trailer se estiver ativo
    const frame = document.querySelector('.modal-trailer-frame');
    if (frame) frame.remove();
    trailerActive = false;
}

// Close modal on outside click
document.getElementById('modal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('modal')) {
        closeModal();
    }
});

function setupScroll() {
    window.addEventListener('scroll', () => {
        const header = document.querySelector('header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
}

// =========================================== //
// DRAG COM MOUSE NO CARROSSEL DE COLEÇÕES      //
// =========================================== //
function setupCollectionsDrag() {
    const el = document.querySelector('.collections-row');
    if (!el) return;

    let isDown = false;
    let startX;
    let scrollLeft;

    el.addEventListener('mousedown', (e) => {
        isDown = true;
        el.classList.add('is-dragging');
        startX = e.pageX - el.offsetLeft;
        scrollLeft = el.scrollLeft;
        e.preventDefault();
    });

    el.addEventListener('mouseleave', () => {
        isDown = false;
        el.classList.remove('is-dragging');
    });

    window.addEventListener('mouseup', () => {
        isDown = false;
        el.classList.remove('is-dragging');
    });

    el.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - el.offsetLeft;
        const walk = (x - startX) * 1.5;
        el.scrollLeft = scrollLeft - walk;
    });
}

// Chama após o catálogo renderizar (as coleções só existem depois do render)
const _origRenderCatalog = window.renderCatalog || null;
document.addEventListener('DOMContentLoaded', () => {
    // Observa quando a collections-row aparecer no DOM
    const observer = new MutationObserver(() => {
        const el = document.querySelector('.collections-row');
        if (el) {
            setupCollectionsDrag();
            observer.disconnect();
        }
    });
    observer.observe(document.getElementById('catalog'), { childList: true, subtree: true });
});
