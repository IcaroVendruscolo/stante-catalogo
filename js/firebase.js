import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import {
    getAuth,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    sendPasswordResetEmail,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    doc,
    getDoc,
    setDoc,
    updateDoc,
    arrayUnion,
    arrayRemove,
    query,
    where,
    deleteDoc,
    getDocs
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

// Configuração do projeto Stante Catalogo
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
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

let currentChosenAvatar = '';
let userDocUnsubscribe = null;
let authMode = 'login'; // 'login' | 'signup'
window.loggedUser = null;

// Avatares padrão
const maxAvatars = [
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Jon&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Daenerys&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Rick&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Morty&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Sheldon&backgroundColor=1f2937",
    "https://api.dicebear.com/7.x/avataaars/svg?seed=Joel&backgroundColor=1f2937"
];

// ==========================================
// 1. TELA INICIAL DESLOGADA (GUEST HOME)
// ==========================================
function populateGuestWhatsNew() {
    const row = document.getElementById('guestWhatsNewRow');
    if (!row || !window.movies || window.movies.length === 0) return;

    // Seleciona os 5 últimos títulos com capa válida para "O que tem de novo?"
    const featuredIds = [115, 231, 138, 10, 1];
    const picked = [];
    featuredIds.forEach(id => {
        const m = window.movies.find(item => item.id === id);
        if (m) picked.push(m);
    });
    // Completa se faltar algum
    for (let i = window.movies.length - 1; i >= 0 && picked.length < 5; i--) {
        if (!picked.some(p => p.id === window.movies[i].id)) {
            picked.push(window.movies[i]);
        }
    }

    row.innerHTML = '';
    picked.slice(0, 5).forEach(movie => {
        const card = document.createElement('div');
        card.className = 'guest-poster-card';
        card.title = `${movie.title} (${movie.year}) — Faça login para ver a prateleira`;
        card.innerHTML = `
            <img src="${movie.poster}" alt="${movie.title}" loading="lazy">
            <div class="guest-poster-caption">
                <span class="guest-poster-title">${movie.title}</span>
                <span class="guest-poster-year">${movie.year}</span>
            </div>
        `;
        card.onclick = () => window.openAuthModal('login');
        row.appendChild(card);
    });
}

function populateGuestNews() {
    const list = document.getElementById('guestNewsList');
    if (!list || typeof newsPosts === 'undefined' || !Array.isArray(newsPosts)) return;

    list.innerHTML = '';
    newsPosts.forEach(post => {
        const card = document.createElement('article');
        card.className = 'guest-blog-card';
        card.onclick = () => window.openNewsReader(post);
        card.innerHTML = `
            <div class="guest-blog-thumb">
                <img src="${post.image}" alt="${post.title}" loading="lazy">
            </div>
            <div class="guest-blog-content">
                <span class="guest-blog-date">${post.date}</span>
                <h3 class="guest-blog-title">${post.title}</h3>
                <p class="guest-blog-excerpt">${post.excerpt} <span class="guest-blog-readmore">LEIA MAIS</span></p>
            </div>
        `;
        list.appendChild(card);
    });
}

window.openNewsReader = function(post) {
    const modal = document.getElementById('newsReaderModal');
    if (!modal || !post) return;
    document.getElementById('newsReaderImg').src = post.image;
    document.getElementById('newsReaderDate').textContent = post.date;
    document.getElementById('newsReaderTitle').textContent = post.title;
    document.getElementById('newsReaderContent').textContent = post.content;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
};

window.closeNewsReader = function() {
    const modal = document.getElementById('newsReaderModal');
    if (modal) modal.style.display = 'none';
    if (!window.loggedUser) document.body.style.overflow = 'auto';
};

document.getElementById('newsReaderModal')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('newsReaderModal')) {
        window.closeNewsReader();
    }
});

function showGuestHome() {
    const guestScreen = document.getElementById('guestHomeScreen');
    if (guestScreen) guestScreen.style.display = 'block';

    // Esconde a interface interna do app
    const header = document.querySelector('header');
    if (header) header.style.display = 'none';
    ['heroCarouselWrapper', 'carouselDots', 'catalog', 'bottomNavBar', 'maxProfileScreen', 'profileMenu', 'myListView', 'watchedView', 'collectionView', 'statsView', 'viewToggleBtn'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    document.body.style.overflow = 'auto';
    populateGuestWhatsNew();
    populateGuestNews();
}

function showLoggedInApp(profileData) {
    const guestScreen = document.getElementById('guestHomeScreen');
    if (guestScreen) guestScreen.style.display = 'none';
    window.closeAuthModal();

    const maxProfileScreen = document.getElementById('maxProfileScreen');
    if (maxProfileScreen) maxProfileScreen.style.display = 'none';

    document.body.style.overflow = 'auto';
    const header = document.querySelector('header');
    if (header) header.style.display = 'flex';
    const hero = document.getElementById('heroCarouselWrapper');
    if (hero) hero.style.display = 'block';
    const dots = document.getElementById('carouselDots');
    if (dots) dots.style.display = 'flex';
    const catalog = document.getElementById('catalog');
    if (catalog) catalog.style.display = 'block';
    const bottomNav = document.getElementById('bottomNavBar');
    if (bottomNav) bottomNav.style.display = 'flex';

    const bottomImg = document.getElementById('bottomProfileImg');
    if (bottomImg && profileData?.avatar) {
        bottomImg.src = profileData.avatar;
    }

    if (typeof window.renderCatalog === 'function' && window.movies) {
        window.renderCatalog(window.movies);
    }
}

// ==========================================
// 2. MODAL DE AUTENTICAÇÃO (EMAIL + GOOGLE)
// ==========================================
window.openAuthModal = function(mode = 'login') {
    window.switchAuthTab(mode);
    const modal = document.getElementById('authModal');
    if (modal) modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
};

window.closeAuthModal = function() {
    const modal = document.getElementById('authModal');
    if (modal) modal.style.display = 'none';
    if (!window.loggedUser) {
        document.body.style.overflow = 'auto';
    }
    clearAuthMessages();
};

window.switchAuthTab = function(mode) {
    authMode = mode;
    const isSignup = mode === 'signup';

    document.getElementById('authTabLogin')?.classList.toggle('active', !isSignup);
    document.getElementById('authTabSignup')?.classList.toggle('active', isSignup);

    const nameGroup = document.getElementById('authNameGroup');
    if (nameGroup) nameGroup.style.display = isSignup ? 'flex' : 'none';

    const nameInput = document.getElementById('authNameInput');
    if (nameInput) nameInput.required = isSignup;

    const submitBtn = document.getElementById('authSubmitBtn');
    if (submitBtn) submitBtn.textContent = isSignup ? 'Criar Conta' : 'Entrar';

    const forgotBtn = document.getElementById('authForgotBtn');
    if (forgotBtn) forgotBtn.style.display = isSignup ? 'none' : 'block';

    const passInput = document.getElementById('authPasswordInput');
    if (passInput) passInput.autocomplete = isSignup ? 'new-password' : 'current-password';

    clearAuthMessages();
};

function clearAuthMessages() {
    const errEl = document.getElementById('authErrorMsg');
    const okEl = document.getElementById('authSuccessMsg');
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
    if (okEl) { okEl.style.display = 'none'; okEl.textContent = ''; }
}

function showAuthError(msg) {
    const errEl = document.getElementById('authErrorMsg');
    const okEl = document.getElementById('authSuccessMsg');
    if (okEl) okEl.style.display = 'none';
    if (errEl) {
        errEl.textContent = msg;
        errEl.style.display = 'block';
    }
}

function showAuthSuccess(msg) {
    const errEl = document.getElementById('authErrorMsg');
    const okEl = document.getElementById('authSuccessMsg');
    if (errEl) errEl.style.display = 'none';
    if (okEl) {
        okEl.textContent = msg;
        okEl.style.display = 'block';
    }
}

function translateFirebaseAuthError(code) {
    switch (code) {
        case 'auth/invalid-credential':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
            return 'E-mail ou senha incorretos.';
        case 'auth/email-already-in-use':
            return 'Este e-mail já está cadastrado. Tente fazer login.';
        case 'auth/weak-password':
            return 'A senha deve ter pelo menos 6 caracteres.';
        case 'auth/invalid-email':
            return 'Digite um endereço de e-mail válido.';
        case 'auth/popup-closed-by-user':
            return 'Login com Google cancelado.';
        case 'auth/too-many-requests':
            return 'Muitas tentativas. Aguarde alguns instantes e tente novamente.';
        default:
            return 'Não foi possível autenticar. Tente novamente.';
    }
}

window.handleAuthSubmit = async function(event) {
    event.preventDefault();
    clearAuthMessages();

    const email = document.getElementById('authEmailInput').value.trim();
    const password = document.getElementById('authPasswordInput').value;
    const name = document.getElementById('authNameInput').value.trim();
    const submitBtn = document.getElementById('authSubmitBtn');

    if (submitBtn) submitBtn.disabled = true;

    try {
        if (authMode === 'signup') {
            const cred = await createUserWithEmailAndPassword(auth, email, password);
            const displayName = name || email.split('@')[0];
            await updateProfile(cred.user, { displayName });

            const defaultAvatar = maxAvatars[Math.floor(Math.random() * maxAvatars.length)];
            // Cria a pasta privada do usuário em users/{uid}
            await setDoc(doc(db, "users", cred.user.uid), {
                uid: cred.user.uid,
                name: displayName,
                email: cred.user.email,
                dob: "",
                avatar: defaultAvatar,
                myList: [],
                watched: [],
                createdAt: Date.now()
            }, { merge: true });
        } else {
            await signInWithEmailAndPassword(auth, email, password);
        }
        document.getElementById('authForm')?.reset();
    } catch (err) {
        console.error("Erro na autenticação:", err);
        showAuthError(translateFirebaseAuthError(err.code));
    } finally {
        if (submitBtn) submitBtn.disabled = false;
    }
};

window.signInWithGoogle = async function() {
    clearAuthMessages();
    try {
        const result = await signInWithPopup(auth, googleProvider);
        const user = result.user;
        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
            // Cria a pasta privada do usuário em users/{uid} no primeiro login com Google
            await setDoc(userRef, {
                uid: user.uid,
                name: user.displayName || user.email.split('@')[0],
                email: user.email,
                dob: "",
                avatar: user.photoURL || maxAvatars[0],
                myList: [],
                watched: [],
                createdAt: Date.now()
            });
        }
    } catch (err) {
        console.error("Erro no login Google:", err);
        showAuthError(translateFirebaseAuthError(err.code));
    }
};

window.handlePasswordReset = async function() {
    const email = document.getElementById('authEmailInput').value.trim();
    if (!email) {
        showAuthError('Digite seu e-mail acima para receber o link de recuperação de senha.');
        return;
    }
    try {
        await sendPasswordResetEmail(auth, email);
        showAuthSuccess('E-mail de redefinição enviado! Verifique sua caixa de entrada.');
    } catch (err) {
        showAuthError(translateFirebaseAuthError(err.code));
    }
};

window.logoutUser = async function() {
    closeProfileMenu();
    try {
        await signOut(auth);
    } catch (err) {
        console.error("Erro ao sair:", err);
    }
};

// Fecha o modal de auth clicando fora do card
document.getElementById('authModal')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('authModal')) {
        window.closeAuthModal();
    }
});

// ==========================================
// 3. OBSERVADOR DE AUTENTICAÇÃO + FIRESTORE POR UID
// ==========================================
onAuthStateChanged(auth, async (firebaseUser) => {
    if (userDocUnsubscribe) {
        userDocUnsubscribe();
        userDocUnsubscribe = null;
    }

    if (!firebaseUser) {
        window.loggedUser = null;
        showGuestHome();
        return;
    }

    const userRef = doc(db, "users", firebaseUser.uid);

    // Garante que o documento privado users/{uid} exista
    try {
        const initialSnap = await getDoc(userRef);
        if (!initialSnap.exists()) {
            await setDoc(userRef, {
                uid: firebaseUser.uid,
                name: firebaseUser.displayName || (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'Usuário'),
                email: firebaseUser.email || '',
                dob: "",
                avatar: firebaseUser.photoURL || maxAvatars[0],
                myList: [],
                watched: [],
                createdAt: Date.now()
            });
        }
    } catch (err) {
        console.error("Erro ao verificar documento do usuário:", err);
    }

    // Escuta em tempo real SOMENTE a pasta privada users/{uid}
    let firstLoad = true;
    userDocUnsubscribe = onSnapshot(userRef, (docSnap) => {
        if (!docSnap.exists()) return;
        const data = docSnap.data();
        window.loggedUser = {
            id: firebaseUser.uid,
            uid: firebaseUser.uid,
            email: firebaseUser.email || data.email || '',
            ...data,
            myList: data.myList || [],
            watched: data.watched || []
        };

        const bottomImg = document.getElementById('bottomProfileImg');
        if (bottomImg && window.loggedUser.avatar) {
            bottomImg.src = window.loggedUser.avatar;
        }

        if (firstLoad) {
            firstLoad = false;
            showLoggedInApp(window.loggedUser);
        }
    }, (error) => {
        console.error("Erro ao escutar perfil do usuário:", error);
    });
});

// ==========================================
// 4. EDIÇÃO DO PRÓPRIO PERFIL (users/{uid})
// ==========================================
window.goToEditProfiles = function() {
    if (!window.loggedUser) return;
    closeProfileMenu();

    document.body.style.overflow = 'hidden';
    document.querySelector('header').style.display = 'none';
    document.getElementById('heroCarouselWrapper').style.display = 'none';
    document.getElementById('carouselDots').style.display = 'none';
    document.getElementById('catalog').style.display = 'none';
    document.getElementById('bottomNavBar').style.display = 'none';

    document.getElementById('maxProfileScreen').style.display = 'block';
    document.getElementById('viewSelectProfiles').style.display = 'none';
    document.getElementById('viewChooseAvatar').style.display = 'none';
    document.getElementById('viewCreateProfile').style.display = 'flex';

    document.querySelector('#viewCreateProfile h2').textContent = "Editar meu perfil";
    document.getElementById('nameError').style.display = 'none';
    document.getElementById('deleteProfileBtn').style.display = 'none';

    document.getElementById('maxInputName').value = window.loggedUser.name || '';
    document.getElementById('inputDay').value = '';
    document.getElementById('inputMonth').value = '';
    document.getElementById('inputYear').value = '';
    if (window.loggedUser.dob) {
        const parts = window.loggedUser.dob.split('/');
        if (parts.length === 3) {
            document.getElementById('inputDay').value = parts[0];
            document.getElementById('inputMonth').value = parts[1];
            document.getElementById('inputYear').value = parts[2];
        }
    }

    currentChosenAvatar = window.loggedUser.avatar || maxAvatars[0];
    document.getElementById('creationAvatarImg').src = currentChosenAvatar;
};

window.backToSelect = function() {
    document.getElementById('viewCreateProfile').style.display = 'none';
    document.getElementById('maxProfileScreen').style.display = 'none';
    showLoggedInApp(window.loggedUser);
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

window.saveNewProfile = async function() {
    if (!window.loggedUser) return;

    const name = document.getElementById('maxInputName').value.trim();
    const day = document.getElementById('inputDay').value.trim();
    const month = document.getElementById('inputMonth').value.trim();
    const year = document.getElementById('inputYear').value.trim();

    if (name === '') return;

    const formattedDob = (day && month && year) ? `${day}/${month}/${year}` : '';

    try {
        const uid = window.loggedUser.uid;
        await updateDoc(doc(db, "users", uid), {
            name: name,
            dob: formattedDob,
            avatar: currentChosenAvatar
        });

        // Atualiza os comentários publicados por este usuário
        const q = query(collection(db, "reviews"), where("userId", "==", uid));
        const querySnapshot = await getDocs(q);
        querySnapshot.forEach(async (reviewDoc) => {
            await updateDoc(doc(db, "reviews", reviewDoc.id), {
                authorName: name,
                avatar: currentChosenAvatar
            });
        });

        document.getElementById('bottomProfileImg').src = currentChosenAvatar;
        backToSelect();
    } catch (e) {
        console.error("Erro ao salvar perfil:", e);
    }
};

// ==========================================
// 5. ROLETA DE FILMES E NOTAS (IMDb/RT)
// ==========================================
window.toggleRandom = function() {
    const container = document.getElementById('randomContainer');
    container.classList.toggle('expanded');
};

const categoryEmojis = {
    "Terror Psicológico": "🧠", "Slasher": "🔪", "Sci-Fi": "👽",
    "Comédia": "😂", "Romance": "❤️", "Ação": "💥",
    "Aventura": "🗺️", "Life-Change Movies": "✨", "Animações": "🎨",
    "Marvel": "🦸‍♂️", "DC": "🦇", "Infantil": "🧸"
};
let selectedRouletteCategories = [];

window.openRoulette = function() {
    document.getElementById('randomContainer').classList.remove('expanded');
    const modal = document.getElementById('rouletteModal');
    const grid = document.getElementById('rouletteCategoriesGrid');
    const drawBtn = document.getElementById('drawBtn');

    selectedRouletteCategories = [];
    grid.innerHTML = '';
    drawBtn.classList.remove('active');
    drawBtn.disabled = true;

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

window.startRouletteDraw = function() {
    if (selectedRouletteCategories.length === 0) return;

    closeRoulette();
    const dvdOverlay = document.getElementById('dvdLoading');
    const disc = document.getElementById('dvdDisc');

    dvdOverlay.style.display = 'flex';
    disc.classList.remove('ejecting', 'spinning');
    void disc.offsetWidth;

    disc.classList.add('ejecting');

    setTimeout(() => {
        disc.classList.remove('ejecting');
        disc.classList.add('spinning');
    }, 1400);

    let possibleMovies = window.movies.filter(m => {
        if (Array.isArray(m.category)) {
            return m.category.some(c => selectedRouletteCategories.includes(c));
        }
        return selectedRouletteCategories.includes(m.category);
    });
    if (possibleMovies.length === 0) possibleMovies = window.movies;

    const randomMovie = possibleMovies[Math.floor(Math.random() * possibleMovies.length)];

    setTimeout(() => {
        disc.classList.remove('spinning');
        dvdOverlay.style.display = 'none';
        window.openModal(randomMovie);
    }, 3000);
};

function injectRatings(movieId) {
    const movie = window.movies.find(m => m.id === movieId);
    const fakeImdb = movie.imdb || ((movieId % 3) + 6 + (movieId % 10) / 10).toFixed(1);
    const fakeRt = movie.rt || (60 + (movieId % 40)) + '%';

    document.getElementById('modalImdb').textContent = `${fakeImdb}`;
    document.getElementById('modalRt').textContent = `${fakeRt}`;
}

// ==========================================
// 6. MINHA LISTA, ASSISTIDOS, REVIEWS E MENU PERFIL
// ==========================================
let currentOpenMovieId = null;
let currentRating = 0;
let reviewsUnsubscribe = null;

window.openProfileMenu = function() {
    if (!window.loggedUser) {
        window.openAuthModal('login');
        return;
    }
    const avatarEl = document.getElementById('profileMenuAvatar');
    const nameEl = document.getElementById('profileMenuName');
    const emailEl = document.getElementById('profileMenuEmail');
    if (avatarEl) avatarEl.src = window.loggedUser.avatar || maxAvatars[0];
    if (nameEl) nameEl.textContent = window.loggedUser.name || 'Usuário';
    if (emailEl) emailEl.textContent = window.loggedUser.email || '';

    document.getElementById('profileMenu').style.display = 'flex';
};

window.closeProfileMenu = function() {
    document.getElementById('profileMenu').style.display = 'none';
};

window.toggleMyList = async function() {
    if (!window.loggedUser) return;
    const userRef = doc(db, "users", window.loggedUser.uid);
    let myListArray = window.loggedUser.myList || [];

    if (myListArray.includes(currentOpenMovieId)) {
        await updateDoc(userRef, { myList: arrayRemove(currentOpenMovieId) });
        document.getElementById('myListIcon').textContent = '+';
        window.loggedUser.myList = myListArray.filter(id => id !== currentOpenMovieId);
    } else {
        await updateDoc(userRef, { myList: arrayUnion(currentOpenMovieId) });
        document.getElementById('myListIcon').textContent = '✓';
        window.loggedUser.myList = [...myListArray, currentOpenMovieId];
    }
};

window.openMyListScreen = function() {
    if (!window.loggedUser) return;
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
    if (myListArray.length === 0) {
        grid.innerHTML = '<p style="color:#888;grid-column:1/-1;text-align:center;padding:40px 0;">Sua lista ainda está vazia. Adicione títulos clicando em "+ Minha Lista".</p>';
    } else {
        myListArray.forEach(id => {
            const movie = window.movies.find(m => m.id === id);
            if (movie) {
                const img = document.createElement('img');
                img.className = 'poster';
                img.src = movie.poster;
                img.onclick = () => window.openModal(movie);
                grid.appendChild(img);
            }
        });
    }

    view.style.display = 'block';
    window.scrollTo(0, 0);
};

window.closeMyListScreen = function() {
    document.getElementById('myListView').style.display = 'none';
    window.resetSearch();
};

window.toggleWatched = async function(movieId, wrapperEl, btnEl) {
    if (!window.loggedUser) return;
    const userRef = doc(db, "users", window.loggedUser.uid);
    const watchedArray = window.loggedUser.watched || [];

    if (watchedArray.includes(movieId)) {
        await updateDoc(userRef, { watched: arrayRemove(movieId) });
        window.loggedUser.watched = watchedArray.filter(id => id !== movieId);
        wrapperEl.classList.remove('is-watched');
        btnEl.classList.remove('watched');
        btnEl.title = 'Marcar como assistido';
    } else {
        await updateDoc(userRef, { watched: arrayUnion(movieId) });
        window.loggedUser.watched = [...watchedArray, movieId];
        wrapperEl.classList.add('is-watched');
        btnEl.classList.add('watched');
        btnEl.title = 'Marcar como não assistido';
    }
};

window.toggleModalWatched = async function() {
    if (!window.loggedUser || !currentOpenMovieId) return;
    const userRef = doc(db, "users", window.loggedUser.uid);
    const watchedArray = window.loggedUser.watched || [];
    const btn = document.getElementById('modalWatchedBtn');

    if (watchedArray.includes(currentOpenMovieId)) {
        await updateDoc(userRef, { watched: arrayRemove(currentOpenMovieId) });
        window.loggedUser.watched = watchedArray.filter(id => id !== currentOpenMovieId);
        if (btn) {
            btn.classList.remove('active');
            btn.textContent = 'Assistido';
        }
    } else {
        await updateDoc(userRef, { watched: arrayUnion(currentOpenMovieId) });
        window.loggedUser.watched = [...watchedArray, currentOpenMovieId];
        if (btn) {
            btn.classList.add('active');
            btn.textContent = '✓ Assistido';
        }
    }

    if (typeof window.renderCatalog === 'function' && window.movies) {
        window.renderCatalog(window.movies);
    }
};

function formatReviewDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return `${d.getDate()} de ${months[d.getMonth()]} de ${d.getFullYear()}`;
}

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// ==========================================
// 7. MODAL DO FILME E COMENTÁRIOS
// ==========================================
let trailerActive = false;

window.toggleTrailer = function() {
    const hero = document.getElementById('modalHero');
    const playBtn = document.getElementById('modalPlayBtn');
    const movie = window.movies.find(m => m.id === currentOpenMovieId);
    if (!movie) return;

    if (!movie.trailer) {
        const q = encodeURIComponent(`${movie.title} ${movie.year} trailer`);
        window.open(`https://www.youtube.com/results?search_query=${q}`, '_blank', 'noopener');
        return;
    }

    if (trailerActive) {
        const frame = hero.querySelector('.modal-trailer-frame');
        if (frame) frame.remove();
        trailerActive = false;
        playBtn.classList.remove('playing');
        playBtn.innerHTML = `<span class="modal-v2-play-circle"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg></span> Trailer`;
    } else {
        const frame = document.createElement('iframe');
        frame.className = 'modal-trailer-frame';
        frame.src = movie.trailer + '?autoplay=1&rel=0';
        frame.allow = 'autoplay; fullscreen';
        frame.allowFullscreen = true;
        hero.appendChild(frame);
        trailerActive = true;
        playBtn.classList.add('playing');
        playBtn.innerHTML = `<span class="modal-v2-play-circle">×</span> Fechar`;
    }
};

window.openModal = function(movie) {
    currentOpenMovieId = movie.id;
    trailerActive = false;
    const modal = document.getElementById('modal');

    const oldFrame = document.querySelector('.modal-trailer-frame');
    if (oldFrame) oldFrame.remove();

    // Retângulo maior na esquerda: capa/poster vertical do filme
    const heroImg = document.getElementById('modalHeroImg');
    heroImg.src = movie.poster || movie.heroImage;
    heroImg.alt = movie.title;

    // Botão Assistido
    const watchedBtn = document.getElementById('modalWatchedBtn');
    const isWatched = (window.loggedUser?.watched || []).includes(movie.id);
    if (watchedBtn) {
        watchedBtn.classList.toggle('active', isWatched);
        watchedBtn.textContent = isWatched ? '✓ Assistido' : 'Assistido';
    }

    // Botão Trailer (sempre presente conforme wireframe)
    const playBtn = document.getElementById('modalPlayBtn');
    playBtn.classList.remove('playing');
    playBtn.innerHTML = `<span class="modal-v2-play-circle"><svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="6,4 20,12 6,20"/></svg></span> Trailer`;

    // Dados textuais
    document.getElementById('modalTitle').textContent = movie.title;
    document.getElementById('modalYear').textContent = movie.year;
    document.getElementById('modalCategory').textContent = Array.isArray(movie.category) ? movie.category.join(', ') : movie.category;
    document.getElementById('modalDesc').textContent = movie.synopsis;
    document.getElementById('modalDirector').textContent = movie.director;
    document.getElementById('modalCast').textContent = movie.cast;
    document.getElementById('modalLocation').textContent = movie.location;

    injectRatings(movie.id);

    // Minha Lista
    let myListArray = window.loggedUser?.myList || [];
    document.getElementById('myListIcon').textContent = myListArray.includes(movie.id) ? '✓' : '+';

    // Seleção de filmes (cards sobrepostos com sombra; vazio se não fizer parte de nenhuma coleção)
    const relatedSection = document.getElementById('modalRelated');
    const relatedRow = document.getElementById('modalRelatedRow');
    const relatedTitle = document.getElementById('modalRelatedTitle');
    relatedRow.innerHTML = '';

    const belongsTo = collections.find(c => c.movieIds.includes(movie.id));
    if (belongsTo && belongsTo.movieIds.length > 1) {
        relatedTitle.textContent = belongsTo.title;
        belongsTo.movieIds.slice(0, 6).forEach((id, idx) => {
            const rel = window.movies.find(m => m.id === id);
            if (!rel) return;
            const card = document.createElement('div');
            card.className = 'modal-v2-stack-card' + (id === movie.id ? ' current' : '');
            card.style.zIndex = String(idx + 1);
            card.title = rel.title;
            card.innerHTML = `<img src="${rel.poster}" alt="${escapeHtml(rel.title)}" loading="lazy">`;
            card.onclick = () => window.openModal(rel);
            relatedRow.appendChild(card);
        });
        relatedSection.style.display = 'block';
    } else {
        relatedSection.style.display = 'none';
    }

    // Comentários \ Reviews (estilo Letterboxd / Doctoralia — visíveis a todos, editáveis só pelo autor logado)
    if (window.cancelEditReview) window.cancelEditReview();
    window.editingReviewId = null;
    if (reviewsUnsubscribe) reviewsUnsubscribe();
    const q = query(collection(db, "reviews"), where("movieId", "==", movie.id));
    reviewsUnsubscribe = onSnapshot(q, (snapshot) => {
        const reviews = [];
        snapshot.forEach(d => reviews.push({ id: d.id, ...d.data() }));
        reviews.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        const listEl = document.getElementById('reviewsList');
        listEl.innerHTML = '';
        if (reviews.length === 0) {
            listEl.innerHTML = '<p class="modal-v2-no-reviews">Nenhuma review ainda. Seja o primeiro a avaliar!</p>';
        } else {
            reviews.forEach(r => {
                const safeRating = Math.max(0, Math.min(5, parseInt(r.rating) || 0));
                const starsHTML = '★'.repeat(safeRating) + '<span class="star-empty">' + '★'.repeat(5 - safeRating) + '</span>';
                const dateStr = formatReviewDate(r.timestamp);
                const isOwner = window.loggedUser && (r.userId === window.loggedUser.uid || r.profileId === window.loggedUser.uid);

                const card = document.createElement('div');
                card.className = 'modal-v2-review-card';
                card.innerHTML = `
                    <img src="${r.avatar || maxAvatars[0]}" alt="${escapeHtml(r.authorName)}" class="modal-v2-review-avatar">
                    <div class="modal-v2-review-body">
                        <div class="modal-v2-review-top">
                            <span class="modal-v2-review-author">${escapeHtml(r.authorName)}</span>
                            <span class="modal-v2-review-date">${dateStr}</span>
                        </div>
                        <div class="modal-v2-review-stars">${starsHTML}</div>
                        <p class="modal-v2-review-text">${escapeHtml(r.text)}</p>
                    </div>
                `;

                if (isOwner) {
                    const actions = document.createElement('div');
                    actions.className = 'modal-v2-review-actions';

                    const editBtn = document.createElement('button');
                    editBtn.textContent = 'Editar';
                    editBtn.onclick = () => window.editReview(r.id, r.text, safeRating);

                    const delBtn = document.createElement('button');
                    delBtn.textContent = 'Excluir';
                    delBtn.onclick = () => window.deleteReview(r.id);

                    actions.appendChild(editBtn);
                    actions.appendChild(delBtn);
                    card.querySelector('.modal-v2-review-body').appendChild(actions);
                }

                listEl.appendChild(card);
            });
        }
    });

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
};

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

window.expandReviewBox = function() {
    document.getElementById('fakeReviewInput').style.display = 'none';
    document.getElementById('realReviewBox').style.display = 'flex';
    document.getElementById('reviewText').focus();
};

window.editReview = function(id, text, rating) {
    window.expandReviewBox();
    window.editingReviewId = id;
    document.getElementById('reviewText').value = text;
    window.setStars(rating);
    document.getElementById('submitReviewBtn').textContent = 'Salvar Edição';
};

window.cancelEditReview = function() {
    window.editingReviewId = null;
    const reviewInput = document.getElementById('reviewText');
    if (reviewInput) reviewInput.value = '';
    window.setStars(0);

    const submitBtn = document.getElementById('submitReviewBtn');
    if (submitBtn) submitBtn.textContent = 'Publicar';

    const realBox = document.getElementById('realReviewBox');
    const fakeBox = document.getElementById('fakeReviewInput');
    if (realBox) realBox.style.display = 'none';
    if (fakeBox) {
        fakeBox.style.display = 'inline-flex';
        fakeBox.textContent = '+ Avaliar';
    }
};

window.deleteReview = async function(id) {
    if (confirm("Tem certeza que deseja excluir esta avaliação?")) {
        await deleteDoc(doc(db, "reviews", id));
    }
};

window.submitReview = async function() {
    if (!window.loggedUser) return;
    const text = document.getElementById('reviewText').value.trim();
    if (currentRating === 0 || text === '') {
        alert("Dê uma nota e escreva um comentário!");
        return;
    }

    try {
        if (window.editingReviewId) {
            await updateDoc(doc(db, "reviews", window.editingReviewId), {
                rating: currentRating,
                text: text
            });
        } else {
            await addDoc(collection(db, "reviews"), {
                movieId: currentOpenMovieId,
                userId: window.loggedUser.uid,
                profileId: window.loggedUser.uid,
                authorName: window.loggedUser.name,
                avatar: window.loggedUser.avatar,
                rating: currentRating,
                text: text,
                timestamp: Date.now()
            });
        }
        window.cancelEditReview();
    } catch (e) {
        console.error("Erro ao processar review: ", e);
    }
};

window.setActiveNav = function(clickedElement) {
    const allItems = document.querySelectorAll('.bottom-nav-item');
    allItems.forEach(item => item.classList.remove('active'));
    clickedElement.classList.add('active');
};

// Exporta movies para acesso global e preenche "O que tem de novo?" e "Notícias"
window.movies = movies;
populateGuestWhatsNew();
populateGuestNews();
