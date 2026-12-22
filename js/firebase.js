import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, doc, updateDoc, arrayUnion, arrayRemove, query, where, deleteDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";


// SUAS CHAVES (Já coloquei as suas aqui)
const firebaseConfig = {
    apiKey: "AIzaSyATZMLWwEsKTFJ0P-aK7sp4X6d6LmO3v2I",
    authDomain: "stante-catalogo.firebaseapp.com",
    projectId: "stante-catalogo",
    storageBucket: "stante-catalogo.firebasestorage.app",
    messagingSenderId: "795178223311",
    appId: "1:795178223311:web:c6a2d3d058bb49c43d59ba",
    measurementId: "G-TK0NQ7GM7D"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let allProfiles = [];
let currentChosenAvatar = '';
window.loggedUser = null; 

// Avatares parecidos com a Max (podemos mudar as URLs depois por fotos reais de séries)
const maxAvatars = [
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Jon&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Daenerys&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Rick&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Morty&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Sheldon&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Joel&backgroundColor=1f2937"
];

// 1. ESCUTA AO VIVO DO FIREBASE
onSnapshot(collection(db, "profiles"), (snapshot) => {
    allProfiles = [];
    snapshot.forEach(doc => { allProfiles.push({ id: doc.id, ...doc.data() }); });

    if (allProfiles.length === 0) {
        // Cria o Standard se estiver vazio
        addDoc(collection(db, "profiles"), {
            name: "Standard", dob: "01/01/2000", avatar: maxAvatars[0]
        });
    } else {
        // NOVO: Atualiza os dados da "Minha Lista" silenciosamente na memória
        if (window.loggedUser) {
            const updatedUser = allProfiles.find(p => p.id === window.loggedUser.id);
            if (updatedUser) {
                window.loggedUser = updatedUser;
            }
        }

        // NOVO: Só "apaga" o site e desenha os avatares SE a tela de perfis já estiver aberta
        const profileScreen = document.getElementById('maxProfileScreen');
        if (profileScreen.style.display !== 'none') {
            renderMainScreen();
        }
    }
});


// 2. DESENHA A TELA INICIAL (Editar Perfis)
window.isEditMode = false; // Controle de estado da tela

window.exitEditMode = function() {
    window.isEditMode = false;
    renderMainScreen(); // Recarrega a tela no formato limpo
};
// NOVO: Função que liga a edição pela tela inicial
window.startEditMode = function() {
    window.isEditMode = true; // Liga o interruptor!
    renderMainScreen(); // Manda desenhar a tela de novo (agora com os lápis)
};

window.goToEditProfiles = function() {
    closeProfileMenu();
    window.isEditMode = true; // Liga o modo de edição
    
    document.body.style.overflow = 'hidden'; 
    document.querySelector('header').style.display = 'none';
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('catalog').style.display = 'none';
    document.getElementById('bottomNavBar').style.display = 'none';
    
    document.getElementById('maxProfileScreen').style.display = 'block';
    renderMainScreen(); 
};

// 2. DESENHA A TELA INICIAL (Editar Perfis)
function renderMainScreen() {
    const container = document.getElementById('maxProfilesContainer');
    container.innerHTML = '';

    document.body.style.overflow = 'hidden'; 
    document.querySelector('header').style.display = 'none';
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('catalog').style.display = 'none';

    // Alterna os visuais com base no modo
    document.getElementById('editProfilesHeader').style.display = window.isEditMode ? 'flex' : 'none';
    document.getElementById('whoIsWatchingTitle').style.display = window.isEditMode ? 'none' : 'block';
    
    // NOVO: Esconde o botão do canto direito se o modo de edição já estiver ligado
    document.getElementById('homeEditBtn').style.display = window.isEditMode ? 'none' : 'block';


    allProfiles.forEach(profile => {
        const card = document.createElement('div');
        card.className = 'max-profile-card';
        
        // MÁGICA DO LÁPIS: Só aparece se o modo de edição estiver ativado e escurece a foto
        let editBadge = '';
        let imageStyle = '';
        if (window.isEditMode) {
            editBadge = `<div class="profile-edit-overlay">✎</div>`;
            imageStyle = 'opacity: 0.5; border-color: #555;';
        }

        card.innerHTML = `
            <div class="max-avatar-wrapper">
                <img src="${profile.avatar}" class="max-avatar-img" style="${imageStyle}">
                ${editBadge}
            </div>
            <span class="max-profile-name">${profile.name}</span>
        `;
        
        card.onclick = () => {
            if (window.isEditMode) {
                // CHAMA A TELA DE EDIÇÃO COM OS DADOS DO USUÁRIO
                window.openEditProfileView(profile);
            } else {
                // Login Normal
                window.loggedUser = profile; 
                document.getElementById('maxProfileScreen').style.display = 'none'; 
                
                document.body.style.overflow = 'auto'; 
                document.querySelector('header').style.display = 'flex';
                document.getElementById('heroCarouselWrapper').style.display = 'block';
                document.getElementById('catalog').style.display = 'block';

                document.getElementById('bottomNavBar').style.display = 'flex';
                document.getElementById('bottomProfileImg').src = profile.avatar;
            }
        };
        container.appendChild(card);
    });

    document.querySelector('.max-add-container').style.display = (allProfiles.length >= 7) ? 'none' : 'flex';
}


// --- VARIÁVEL GLOBAL PARA SABER SE ESTAMOS EDITANDO ---
window.editingProfileId = null;

// --- FUNÇÕES DE NAVEGAÇÃO DE TELAS ---
window.openCreateView = function() {
    window.editingProfileId = null; // Avisa o sistema que é um perfil NOVO
    document.querySelector('#viewCreateProfile h2').textContent = "Criar perfil";
    
    document.getElementById('viewSelectProfiles').style.display = 'none';
    document.getElementById('viewCreateProfile').style.display = 'flex';
    
    // Reseta form
    document.getElementById('maxInputName').value = '';
    document.getElementById('inputDay').value = '';
    document.getElementById('inputMonth').value = '';
    document.getElementById('inputYear').value = '';
    document.getElementById('nameError').style.display = 'none';
    document.getElementById('deleteProfileBtn').style.display = 'none';

    
    currentChosenAvatar = maxAvatars[Math.floor(Math.random() * maxAvatars.length)]; 
    document.getElementById('creationAvatarImg').src = currentChosenAvatar;
};

window.openEditProfileView = function(profile) {
    window.editingProfileId = profile.id; // Avisa o sistema de QUEM estamos editando
    document.querySelector('#viewCreateProfile h2').textContent = "Editar perfil";
    
    document.getElementById('viewSelectProfiles').style.display = 'none';
    document.getElementById('viewCreateProfile').style.display = 'flex';
    document.getElementById('nameError').style.display = 'none';
    document.getElementById('deleteProfileBtn').style.display = 'block';

    
    // Preenche os campos com os dados antigos da pessoa
    document.getElementById('maxInputName').value = profile.name;
    if(profile.dob) {
        const parts = profile.dob.split('/');
        if(parts.length === 3) {
            document.getElementById('inputDay').value = parts[0];
            document.getElementById('inputMonth').value = parts[1];
            document.getElementById('inputYear').value = parts[2];
        }
    }
    
    currentChosenAvatar = profile.avatar;
    document.getElementById('creationAvatarImg').src = currentChosenAvatar;
};

window.backToSelect = function() {
    document.getElementById('viewCreateProfile').style.display = 'none';
    document.getElementById('viewSelectProfiles').style.display = 'flex';
};

window.openAvatarSelection = function() {
    document.getElementById('viewCreateProfile').style.display = 'none';
    document.getElementById('viewChooseAvatar').style.display = 'flex';
    
    const grid = document.getElementById('avatarGridContainer');
    grid.innerHTML = '';
    maxAvatars.forEach(url => {
        const img = document.createElement('img');
        img.src = url;
        img.className = 'max-grid-item';
        img.onclick = () => {
            currentChosenAvatar = url;
            document.getElementById('creationAvatarImg').src = url;
            closeAvatarSelection();
        };
        grid.appendChild(img);
    });
};

window.closeAvatarSelection = function() {
    document.getElementById('viewChooseAvatar').style.display = 'none';
    document.getElementById('viewCreateProfile').style.display = 'flex';
};

// --- SALVAR NO FIREBASE (CRIAR OU ATUALIZAR) ---
window.saveNewProfile = async function() {
    const name = document.getElementById('maxInputName').value.trim();
    const day = document.getElementById('inputDay').value;
    const month = document.getElementById('inputMonth').value;
    const year = document.getElementById('inputYear').value;

    if (name === '') return;

    // Verifica se o nome já existe (mas ignora se for o próprio perfil que está sendo editado)
    const nameExists = allProfiles.some(p => p.name.toLowerCase() === name.toLowerCase() && p.id !== window.editingProfileId);
    if (nameExists) {
        document.getElementById('nameError').style.display = 'block';
        return; 
    }

    const formattedDob = `${day}/${month}/${year}`;

    try {
        if (window.editingProfileId) {
            // === 1. ATUALIZA O PERFIL EXISTENTE ===
            await updateDoc(doc(db, "profiles", window.editingProfileId), {
                name: name,
                dob: formattedDob,
                avatar: currentChosenAvatar
            });

            // === 2. ATUALIZA TODOS OS COMENTÁRIOS DESTE USUÁRIO ===
            const q = query(collection(db, "reviews"), where("profileId", "==", window.editingProfileId));
            const querySnapshot = await getDocs(q);
            
            querySnapshot.forEach(async (reviewDoc) => {
                await updateDoc(doc(db, "reviews", reviewDoc.id), {
                    authorName: name,
                    avatar: currentChosenAvatar
                });
            });

            // === 3. ATUALIZA A FOTO NA BARRA INFERIOR (Se for você mesmo editando) ===
            if (window.loggedUser && window.loggedUser.id === window.editingProfileId) {
                document.getElementById('bottomProfileImg').src = currentChosenAvatar;
            }

        } else {
            // === CRIA UM NOVO PERFIL DO ZERO ===
            await addDoc(collection(db, "profiles"), {
                name: name,
                dob: formattedDob,
                avatar: currentChosenAvatar
            });
        }
        
        backToSelect(); 
    } catch (e) {
        console.error("Erro ao salvar perfil:", e);
    }
};
// --- DELETAR PERFIL E SEU HISTÓRICO ---
window.deleteCurrentProfile = async function() {
    if (!window.editingProfileId) return;
    
    // Pergunta de segurança para não deletar sem querer
    if (confirm("Tem certeza que deseja excluir este perfil? TODOS os comentários e a lista salvos por ele serão apagados para sempre.")) {
        try {
            // 1. FAXINA: Acha e deleta TODOS os comentários feitos por essa pessoa
            const q = query(collection(db, "reviews"), where("profileId", "==", window.editingProfileId));
            const querySnapshot = await getDocs(q);
            
            querySnapshot.forEach(async (reviewDoc) => {
                await deleteDoc(doc(db, "reviews", reviewDoc.id));
            });

            // 2. Deleta o perfil em si
            await deleteDoc(doc(db, "profiles", window.editingProfileId));

            // 3. Se a pessoa estiver apagando o próprio perfil logado, desloga ela
            if (window.loggedUser && window.loggedUser.id === window.editingProfileId) {
                window.loggedUser = null;
                document.querySelector('header').style.display = 'none';
                document.getElementById('heroCarouselWrapper').style.display = 'none';
                document.getElementById('catalog').style.display = 'none';
                document.getElementById('bottomNavBar').style.display = 'none';
                window.isEditMode = false;
            }

            // Volta para a tela de seleção de avatares
            backToSelect();
        } catch (e) {
            console.error("Erro ao deletar perfil: ", e);
            alert("Ocorreu um erro ao tentar deletar o perfil.");
        }
    }
};

// Botão visual "Pronto" (apenas estético por enquanto)
window.enterEditMode = function() {
    console.log("Modo de edição ativado");
};
  
// ==========================================
// LÓGICA: ROLETA DE FILMES E NOTAS (IMDb/RT)
// ==========================================

// 1. Botão do Cabeçalho
window.toggleRandom = function() {
    const container = document.getElementById('randomContainer');
    container.classList.toggle('expanded');
};

// 2. Mapeamento de Emojis para as Pílulas
const categoryEmojis = {
    "Terror Psicológico": "🧠", "Slasher": "🔪", "Sci-Fi": "👽", 
    "Comédia": "😂", "Romance": "❤️", "Ação": "💥", 
    "Aventura": "🗺️", "Life-Change Movies": "✨", "Animações": "🎨", 
    "Marvel": "🦸‍♂️", "DC": "🦇", "Infantil": "🧸"
};
let selectedRouletteCategories = [];

// 3. Abrir a Roleta
window.openRoulette = function() {
    document.getElementById('randomContainer').classList.remove('expanded');
    const modal = document.getElementById('rouletteModal');
    const grid = document.getElementById('rouletteCategoriesGrid');
    const drawBtn = document.getElementById('drawBtn');
    
    // Reseta seleções
    selectedRouletteCategories = [];
    grid.innerHTML = '';
    drawBtn.classList.remove('active');
    drawBtn.disabled = true;

    // Gera as pílulas baseadas nas categorias existentes
    categories.forEach(cat => {
        const pill = document.createElement('div');
        pill.className = 'category-pill';
        const emoji = categoryEmojis[cat] || "🎬";
        pill.innerHTML = `<span class="pill-icon">${emoji}</span> ${cat}`;
        
        pill.onclick = () => {
            pill.classList.toggle('selected');
            if (selectedRouletteCategories.includes(cat)) {
                selectedRouletteCategories = selectedRouletteCategories.filter(c => c !== cat);
            } else {
                selectedRouletteCategories.push(cat);
            }
            
            // Acende ou apaga o botão
            if (selectedRouletteCategories.length > 0) {
                drawBtn.classList.add('active');
                drawBtn.disabled = false;
            } else {
                drawBtn.classList.remove('active');
                drawBtn.disabled = true;
            }
        };
        grid.appendChild(pill);
    });

    modal.classList.add('active');
};

window.closeRoulette = function() {
    document.getElementById('rouletteModal').classList.remove('active');
};

// 4. O Sorteio e a Animação do DVD
window.startRouletteDraw = function() {
    if (selectedRouletteCategories.length === 0) return;
    
    closeRoulette();
    const dvdOverlay = document.getElementById('dvdLoading');
    const disc = document.getElementById('dvdDisc');
    
    // Mostra overlay e reseta classes do disco
    dvdOverlay.style.display = 'flex';
    disc.classList.remove('ejecting', 'spinning');
    void disc.offsetWidth; // Força reflow para reiniciar animação

    // Fase 1: disco ejetando da caixa (1.4s)
    disc.classList.add('ejecting');

    // Fase 2: após ejetar, fica girando continuamente
    setTimeout(() => {
        disc.classList.remove('ejecting');
        disc.classList.add('spinning');
    }, 1400);

    // Pega todos os filmes que batem com as categorias escolhidas
    let possibleMovies = window.movies.filter(m => {
        if (Array.isArray(m.category)) {
            return m.category.some(c => selectedRouletteCategories.includes(c));
        }
        return selectedRouletteCategories.includes(m.category);
    });
    if(possibleMovies.length === 0) possibleMovies = window.movies;

    const randomMovie = possibleMovies[Math.floor(Math.random() * possibleMovies.length)];

    // Espera 3s no total e abre o modal
    setTimeout(() => {
        disc.classList.remove('spinning');
        dvdOverlay.style.display = 'none';
        window.openModal(randomMovie);
    }, 3000);
};

// 5. Injetar as Notas Simuladas no Modal
// (Isso se conecta com a função openModal que já existe)
function injectRatings(movieId) {
    // Gerador fixo baseado no ID (para que a nota de um filme nunca mude ao fechar e abrir)
    // Se você quiser colocar nota real, basta adicionar imdb: "8.5" no array de filmes depois.
    const movie = window.movies.find(m => m.id === movieId);
    
    const fakeImdb = movie.imdb || ((movieId % 3) + 6 + (movieId % 10) / 10).toFixed(1); 
    const fakeRt = movie.rt || (60 + (movieId % 40)) + '%';

    document.getElementById('modalImdb').textContent = `⭐ ${fakeImdb}`;
    document.getElementById('modalRt').textContent = `${fakeRt}`;
}

// ==========================================
// LÓGICA: MINHA LISTA, REVIEWS E MENU PERFIL
// ==========================================
let currentOpenMovieId = null;
let currentRating = 0;
let reviewsUnsubscribe = null; // Guarda a escuta ao vivo

// 1. ABRIR MENU DE PERFIL (Disney+ Style)
window.openProfileMenu = function() {
    const list = document.getElementById('otherProfilesList');
    list.innerHTML = '';
    
    allProfiles.forEach(p => {
        if (p.id !== window.loggedUser.id) { // Não mostra você mesmo
            const pDiv = document.createElement('div');
            pDiv.className = 'menu-profile-item';
            pDiv.innerHTML = `<img src="${p.avatar}"><span>${p.name}</span>`;
            pDiv.onclick = () => {
                window.loggedUser = p;
                document.getElementById('bottomProfileImg').src = p.avatar;
                closeProfileMenu();
                window.resetSearch(); // Volta pra home pra atualizar a lista
            };
            list.appendChild(pDiv);
        }
    });
    document.getElementById('profileMenu').style.display = 'flex';
};

window.closeProfileMenu = function() {
    document.getElementById('profileMenu').style.display = 'none';
};

window.goToEditProfiles = function() {
    closeProfileMenu();
    // Esconde o site e chama a tela da Max
    document.body.style.overflow = 'hidden'; 
    document.querySelector('header').style.display = 'none';
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('catalog').style.display = 'none';
    document.getElementById('bottomNavBar').style.display = 'none';
    
    document.getElementById('maxProfileScreen').style.display = 'block';
    renderMainScreen(); // Recarrega os avatares grandes
};

// 2. LÓGICA DA MINHA LISTA
window.toggleMyList = async function() {
    if (!window.loggedUser) return;
    const profileRef = doc(db, "profiles", window.loggedUser.id);
    let myListArray = window.loggedUser.myList || [];
    
    if (myListArray.includes(currentOpenMovieId)) {
        // Remove
        await updateDoc(profileRef, { myList: arrayRemove(currentOpenMovieId) });
        document.getElementById('myListIcon').textContent = '+';
        window.loggedUser.myList = myListArray.filter(id => id !== currentOpenMovieId);
    } else {
        // Adiciona
        await updateDoc(profileRef, { myList: arrayUnion(currentOpenMovieId) });
        document.getElementById('myListIcon').textContent = '✓';
        window.loggedUser.myList.push(currentOpenMovieId);
    }
};

window.openMyListScreen = function() {
    closeProfileMenu();
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('carouselDots').style.display = 'none';
    document.getElementById('catalog').style.display = 'none';
    document.getElementById('searchResultsTitle').style.display = 'none';
    document.getElementById('searchGrid').style.display = 'none';

    const view = document.getElementById('myListView');
    const grid = document.getElementById('myListGrid');
    grid.innerHTML = '';

    let myListArray = window.loggedUser.myList || [];
    
    // Filtra os filmes sem repetir
    myListArray.forEach(id => {
        const movie = window.movies.find(m => m.id === id); // Usa o movies global
        if (movie) {
            const img = document.createElement('img');
            img.className = 'poster';
            img.src = movie.poster;
            img.onclick = () => window.openModal(movie);
            grid.appendChild(img);
        }
    });

    view.style.display = 'block';
    window.scrollTo(0, 0);
};

window.closeMyListScreen = function() {
    document.getElementById('myListView').style.display = 'none';
    window.resetSearch(); // Volta para o início
};

// ASSISTIDO — salva no Firebase igual à Minha Lista
window.toggleWatched = async function(movieId, wrapperEl, btnEl) {
    if (!window.loggedUser) return;
    const profileRef = doc(db, "profiles", window.loggedUser.id);
    const watchedArray = window.loggedUser.watched || [];

    if (watchedArray.includes(movieId)) {
        await updateDoc(profileRef, { watched: arrayRemove(movieId) });
        window.loggedUser.watched = watchedArray.filter(id => id !== movieId);
        wrapperEl.classList.remove('is-watched');
        btnEl.classList.remove('watched');
        btnEl.title = 'Marcar como assistido';
    } else {
        await updateDoc(profileRef, { watched: arrayUnion(movieId) });
        window.loggedUser.watched = [...watchedArray, movieId];
        wrapperEl.classList.add('is-watched');
        btnEl.classList.add('watched');
        btnEl.title = 'Marcar como não assistido';
    }
};

// 3. LÓGICA DO MODAL (Disney+ style)
let trailerActive = false;

window.toggleTrailer = function() {
    const hero = document.getElementById('modalHero');
    const playBtn = document.getElementById('modalPlayBtn');
    const movie = window.movies.find(m => m.id === currentOpenMovieId);
    if (!movie || !movie.trailer) return;

    if (trailerActive) {
        // Fecha o trailer
        const frame = hero.querySelector('.modal-trailer-frame');
        if (frame) frame.remove();
        trailerActive = false;
        playBtn.classList.remove('playing');
        playBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg> Trailer`;
    } else {
        // Abre o trailer
        const frame = document.createElement('iframe');
        frame.className = 'modal-trailer-frame';
        frame.src = movie.trailer + '?autoplay=1&rel=0';
        frame.allow = 'autoplay; fullscreen';
        frame.allowFullscreen = true;
        hero.appendChild(frame);
        trailerActive = true;
        playBtn.classList.add('playing');
        playBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> Fechar`;
    }
};

window.openModal = function(movie) {
    currentOpenMovieId = movie.id;
    trailerActive = false;
    const modal = document.getElementById('modal');

    // Remove trailer anterior se houver
    const oldFrame = document.querySelector('.modal-trailer-frame');
    if (oldFrame) oldFrame.remove();

    // Hero: usa heroImage se tiver, senão usa o poster
    const heroImg = document.getElementById('modalHeroImg');
    heroImg.src = movie.heroImage || movie.poster;

    // Botão trailer: mostra só se o filme tiver campo trailer
    const playBtn = document.getElementById('modalPlayBtn');
    playBtn.classList.remove('playing');
    playBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg> Trailer`;
    playBtn.style.display = movie.trailer ? 'flex' : 'none';

    // Dados textuais
    document.getElementById('modalTitle').textContent = movie.title;
    document.getElementById('modalYear').textContent = movie.year;
    document.getElementById('modalCategory').textContent = Array.isArray(movie.category) ? movie.category.join(', ') : movie.category;
    document.getElementById('modalDesc').textContent = movie.synopsis;
    document.getElementById('modalDirector').textContent = movie.director;
    document.getElementById('modalCast').textContent = movie.cast;
    document.getElementById('modalLocation').textContent = `📍 ${movie.location}`;

    injectRatings(movie.id);

    // Minha Lista
    let myListArray = window.loggedUser.myList || [];
    document.getElementById('myListIcon').textContent = myListArray.includes(movie.id) ? '✓' : '+';

    // Filmes relacionados (verifica se pertence a alguma coleção)
    const relatedSection = document.getElementById('modalRelated');
    const relatedRow = document.getElementById('modalRelatedRow');
    const relatedTitle = document.getElementById('modalRelatedTitle');
    relatedRow.innerHTML = '';

    const belongsTo = collections.find(c => c.movieIds.includes(movie.id));
    if (belongsTo && belongsTo.movieIds.length > 1) {
        relatedTitle.textContent = `Também em: ${belongsTo.title}`;
        belongsTo.movieIds.forEach(id => {
            const rel = window.movies.find(m => m.id === id);
            if (!rel) return;
            const item = document.createElement('div');
            item.className = 'modal-related-item' + (id === movie.id ? ' current' : '');
            item.innerHTML = `<img src="${rel.poster}" alt="${rel.title}" loading="lazy"><span>${rel.title}</span>`;
            item.onclick = () => window.openModal(rel);
            relatedRow.appendChild(item);
        });
        relatedSection.style.display = 'block';
    } else {
        relatedSection.style.display = 'none';
    }

    // Comentários
    if(window.cancelEditReview) window.cancelEditReview();
    window.editingReviewId = null;
    if(reviewsUnsubscribe) reviewsUnsubscribe();
    const q = query(collection(db, "reviews"), where("movieId", "==", movie.id));
    reviewsUnsubscribe = onSnapshot(q, (snapshot) => {
        const reviews = [];
        snapshot.forEach(d => reviews.push({ id: d.id, ...d.data() }));
        reviews.sort((a, b) => b.timestamp - a.timestamp);
        const listEl = document.getElementById('reviewsList');
        listEl.innerHTML = '';
        if(reviews.length === 0) {
            listEl.innerHTML = '<p style="color:#666;font-size:0.88rem;">Seja o primeiro a avaliar.</p>';
        } else {
            reviews.forEach(r => {
                const starsHTML = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
                let actionsHTML = '';
                if (window.loggedUser && r.profileId === window.loggedUser.id) {
                    actionsHTML = `<div class="review-actions">
                        <button onclick="window.editReview('${r.id}', '${r.text.replace(/'/g, "\\'")}', ${r.rating})">Editar</button>
                        <button onclick="window.deleteReview('${r.id}')">Excluir</button>
                    </div>`;
                }
                listEl.innerHTML += `
                    <div class="review-item">
                        <div class="review-header">
                            <img src="${r.avatar}" class="review-avatar">
                            <span class="review-author">${r.authorName}</span>
                            <span class="review-stars">${starsHTML}</span>
                            ${actionsHTML}
                        </div>
                        <div class="review-text">${r.text}</div>
                    </div>`;
            });
        }
    });

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
};

// Sistema das Estrelinhas
const stars = document.querySelectorAll('#starRating span');
stars.forEach(star => {
    star.onclick = function() { window.setStars(this.getAttribute('data-value')); };
});

window.setStars = function(value) {
    currentRating = parseInt(value);
    stars.forEach(s => {
        s.classList.toggle('active', parseInt(s.getAttribute('data-value')) <= currentRating);
    });
};

// --- FUNÇÕES DA CAIXA DE COMENTÁRIOS E EDIÇÃO ---
window.expandReviewBox = function() {
    document.getElementById('fakeReviewInput').style.display = 'none';
    document.getElementById('realReviewBox').style.display = 'flex';
    document.getElementById('reviewText').focus();
};

window.editReview = function(id, text, rating) {
    window.expandReviewBox(); // Abre a caixa automaticamente
    window.editingReviewId = id;
    document.getElementById('reviewText').value = text;
    window.setStars(rating);
    document.getElementById('submitReviewBtn').textContent = 'Salvar Edição';
};

window.cancelEditReview = function() {
    window.editingReviewId = null;
    const reviewInput = document.getElementById('reviewText');
    if(reviewInput) reviewInput.value = '';
    window.setStars(0);
    
    const submitBtn = document.getElementById('submitReviewBtn');
    if(submitBtn) submitBtn.textContent = 'Publicar';
    
    // Recolhe a caixa de volta para o modo minimalista
    const realBox = document.getElementById('realReviewBox');
    const fakeBox = document.getElementById('fakeReviewInput');
    if(realBox) realBox.style.display = 'none';
    if(fakeBox) {
        fakeBox.style.display = 'block';
        fakeBox.textContent = 'Adicione um comentário...';
    }
};

window.deleteReview = async function(id) {
    if(confirm("Tem certeza que deseja excluir esta avaliação?")) {
        await deleteDoc(doc(db, "reviews", id));
    }
};

window.submitReview = async function() {
    const text = document.getElementById('reviewText').value.trim();
    if (currentRating === 0 || text === '') {
        alert("Dê uma nota e escreva um comentário!");
        return;
    }

    try {
        if (window.editingReviewId) {
            // MODO ATUALIZAR
            await updateDoc(doc(db, "reviews", window.editingReviewId), {
                rating: currentRating,
                text: text
            });
        } else {
            // MODO CRIAR NOVO
            await addDoc(collection(db, "reviews"), {
                movieId: currentOpenMovieId,
                profileId: window.loggedUser.id,
                authorName: window.loggedUser.name,
                avatar: window.loggedUser.avatar,
                rating: currentRating,
                text: text,
                timestamp: Date.now() 
            });
        }
        
        // Limpa o campo após postar/editar
        window.cancelEditReview();
    } catch (e) { console.error("Erro ao processar review: ", e); }
};

// --- ANIMAÇÃO DA BARRA INFERIOR (LIQUID GLASS) ---
window.setActiveNav = function(clickedElement) {
    // Pega todos os itens da barra
    const allItems = document.querySelectorAll('.bottom-nav-item');
    
    // Remove a classe 'active' de todos eles (escondendo os textos)
    allItems.forEach(item => {
        item.classList.remove('active');
    });
    
    // Adiciona a classe 'active' apenas no botão que você acabou de clicar
    clickedElement.classList.add('active');
};

// Precisamos exportar o movies para o firebase usar
window.movies = movies;

