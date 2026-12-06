const NETSHOP_URL = "https://www.netshop.co.mz/p/y4w6982p";
const PENDING_STARTED_KEY = "pendingPaymentStartedAt";
const FAVORITE_PHOTO_CARD_INDEXES = [1, 2, 4, 5];
const floatingNoteDefaults = {
  en: "There are a thousand ordinary moments that I would choose again.",
  pt: "Há milhares de momentos comuns que eu escolheria novamente."
};

const partnerDefaults = {
  mode: "partner",
  heroLabel: "Our story",
  heroTitle: "You.<br>Me.<br><em>Us.</em>",
  heroDescription: "A quiet little corner of the internet where our favorite days, places, photographs and memories get to stay.",
  startDate: "2025-01-01",
  favoriteSongTitle: "Our song",
  favoriteSongText: "Add the song that always brings you back to each other.",
  placeTitle: "Our place",
  placeText: "That one place that somehow feels different when you're together.",
  letterTitle: "To my favorite person,",
  letterText: "I don't think we ever realize we're living through a memory while it's happening.\n\nIt's usually something small - a conversation, a laugh in the car, a random photograph, an ordinary afternoon that somehow becomes one of the days we remember most.\n\nSo here's to all of those moments. The ones we've already had, and all the ones that haven't happened yet.",
  signature: "Always, me.",
  memories: []
};

const friendDefaults = {
  mode: "friend",
  heroLabel: "Our friendship",
  heroTitle: "You.<br>Me.<br><em>Us.</em>",
  heroDescription: "A quiet little corner of the internet where our favorite days, inside jokes, photographs and memories get to stay.",
  startDate: "2025-01-01",
  favoriteSongTitle: "Our anthem",
  favoriteSongText: "Add the song that always takes you back to the best memories.",
  placeTitle: "Our place",
  placeText: "That one place that somehow feels different when you're together.",
  letterTitle: "To my best friend,",
  letterText: "I don't think we ever realize we're living through a memory while it's happening.\n\nIt's usually something small - a voice note, a road trip, a random photograph, or an ordinary afternoon that somehow becomes unforgettable.\n\nSo here's to all of those moments. The ones we've already had, and all the ones that haven't happened yet.",
  signature: "Always, your friend.",
  memories: []
};

function blankDraft(mode = "partner") {
  const defaults = mode === "friend" ? friendDefaults : partnerDefaults;
  return { ...defaults, memories: [] };
}

let state = blankDraft();
let previewMode = false;
let paymentVerificationRunning = false;
let paidSession = false;
let paidPhone = "";
let paidDraftSaveQueue = Promise.resolve();

const translations = {
  en: {
    partner: "Partner", friend: "Best Friend", preview: "Preview Mode", publish: "Login", logout: "Log out",
    openingSmall: "A place for your moments", openingTitle: "Welcome to Nossa Vez.", openingSubtitle: "A collection of little moments.", openingButton: "OPEN",
    memories: "Memories", timeline: "Timeline", favorites: "Favorites", letter: "Letter",
    heroLabel: "Our story", heroDescription: "A quiet little corner of the internet where our favorite days, places, photographs and memories get to stay.",
    since: "Since", heroPhoto: "Change main photo", addMemory: "Add your first memory", favoriteChapter: "our favorite chapter",
    timeTogether: "Time together", counting: "And counting.", days: "DAYS", hours: "HOURS", minutes: "MINUTES", seconds: "SECONDS",
    photographs: "Photographs", littleMoments: "Little moments.", memoryDescription: "The photos that don't need an explanation. Add them, and write what you remember underneath.", addPhotos: "+ Add photographs",
    emptyTitle: "Your photographs will live here.", emptyText: "Add the first one above.", ourHistory: "Our history", beforeAfter: "Before & after.",
    timelineIntro: "Every relationship has moments that quietly change everything. This is where yours live.", littleThings: "The little things", ourFavorites: "Our favorites.",
    forYou: "For you", oneMore: "One more thing.", footer: "made for two.", songPlaceholder: "Spotify or YouTube link", placePlaceholder: "Place name or Google Maps link",
    reminder: "Anniversary / friendship reminder", reminderEmail1: "First email address", reminderEmail2: "Second email address",
    slug: "Name", publishTitle: "Create your memories page", publishHeading: "Create your memories page",
    oneTime: "One-time publishing", pay: "Pay with M-Pesa", verify: "I have paid - verify unlock", paymentNote: "Payment is confirmed securely before publishing. Never share PIN or payment credentials.",
    privateKeepsake: "Your memories",
    previewSite: "Preview the site", previewSiteNote: "Look around the sample without opening this private keepsake.", exitPreview: "Exit preview",
    print: "Download / Print Memories PDF", printShort: "Print / PDF", addPhoto: "Add photo", changePhoto: "Change photo",
    photoAdded: "Photo added.", photoUploadFallback: "Image storage is unavailable; using a compressed local image.",
    photoFailed: "Could not add this picture.", removePhoto: "Remove photo", published: "Published", loginTitle: "Log in to view your memories", loginButton: "Log in",
    loginNote: "Enter the name shown after ?p= in your link and the phone number used to pay.",
    createKeepsake: "Create a memories page instead", loginName: "Name", phoneNumber: "Phone number",
    loginFailed: "We couldn't find a confirmed payment for those details."
  },
  pt: {
    partner: "Parceiro", friend: "Melhor amigo", preview: "Modo prévia", publish: "Iniciar sessão", logout: "Terminar sessão",
    openingSmall: "Um lugar para os seus momentos", openingTitle: "Bem-vindos à Nossa Vez.", openingSubtitle: "Uma coleção de pequenos momentos.", openingButton: "ABRIR",
    memories: "Memórias", timeline: "Linha do tempo", favorites: "Favoritos", letter: "Carta",
    heroLabel: "A nossa história", heroDescription: "Um pequeno cantinho da internet onde os nossos dias, lugares, fotografias e memórias favoritos ficam guardados.",
    since: "Desde", heroPhoto: "Alterar foto principal", addMemory: "Adicione a primeira memória", favoriteChapter: "o nosso capítulo favorito",
    timeTogether: "Tempo juntos", counting: "E a contar.", days: "DIAS", hours: "HORAS", minutes: "MINUTOS", seconds: "SEGUNDOS",
    photographs: "Fotografias", littleMoments: "Pequenos momentos.", memoryDescription: "As fotografias que não precisam de explicação. Adicione-as e escreva o que lembra por baixo.", addPhotos: "+ Adicionar fotografias",
    emptyTitle: "As suas fotografias ficarão aqui.", emptyText: "Adicione a primeira acima.", ourHistory: "A nossa história", beforeAfter: "Antes e depois.",
    timelineIntro: "Toda relação tem momentos que mudam tudo. É aqui que os seus ficam.", littleThings: "As pequenas coisas", ourFavorites: "Os nossos favoritos.",
    forYou: "Para ti", oneMore: "Mais uma coisa.", footer: "feito para dois.", songPlaceholder: "Link do Spotify ou YouTube", placePlaceholder: "Nome do lugar ou link do Google Maps",
    reminder: "Lembrete de aniversário / amizade", reminderEmail1: "Primeiro endereço de email", reminderEmail2: "Segundo endereço de email",
    slug: "Nome", publishTitle: "Crie a sua página de memórias", publishHeading: "Crie a sua página de memórias",
    oneTime: "Pagamento único", pay: "Pagar com M-Pesa", verify: "Já paguei - verificar desbloqueio", paymentNote: "O pagamento só é confirmado com segurança antes da publicação. Nunca partilhe PIN ou dados de pagamento.",
    privateKeepsake: "As suas memórias",
    previewSite: "Pré-visualizar o site", previewSiteNote: "Veja o exemplo sem abrir esta recordação privada.", exitPreview: "Sair da prévia",
    print: "Descarregar / Imprimir recordação em PDF", printShort: "Imprimir / PDF", addPhoto: "Adicionar foto", changePhoto: "Alterar foto",
    photoAdded: "Foto adicionada.", photoUploadFallback: "O armazenamento de imagens está indisponível; será usada uma imagem comprimida local.",
    photoFailed: "Não foi possível adicionar esta imagem.", removePhoto: "Remover foto", published: "Publicado", loginTitle: "Inicie sessão para ver as suas memórias", loginButton: "Iniciar sessão",
    loginNote: "Introduza o nome depois de ?p= no link e o número de telefone usado no pagamento.",
    createKeepsake: "Criar uma página de memórias", loginName: "Nome", phoneNumber: "Número de telefone",
    loginFailed: "Não encontrámos um pagamento confirmado para estes dados."
  }
};

if (!state.language) state.language = "en";

function saveDraft() {
  if (!paidSession) return;

  clearTimeout(saveDraft.serverTimer);
  saveDraft.serverTimer = setTimeout(() => {
    saveDraft.serverTimer = null;
    queuePaidDraftSave(state, paidPhone).catch((error) => {
      console.warn("Could not save paid keepsake:", error);
      showToast(error.message || "Could not save your keepsake.");
    });
  }, 800);
}

function queuePaidDraftSave(draft, phone) {
  const snapshot = JSON.parse(JSON.stringify(draft));
  const pendingSave = paidDraftSaveQueue
    .catch(() => {})
    .then(() => persistPaidDraft(snapshot, phone));
  paidDraftSaveQueue = pendingSave;
  return pendingSave;
}

function setLanguage(language) {
  state.language = language === "pt" ? "pt" : "en";

  if (state.mode === "friend") {
    if (state.language === "pt") {
      state.heroLabel = "A nossa amizade";
      state.heroDescription = "Um pequeno cantinho da internet onde os nossos dias, piadas internas, fotografias e memórias ficam guardados.";
      state.favoriteSongTitle = "O nosso hino";
      state.favoriteSongText = "Adicione a música que leva vocês de volta às melhores memórias.";
      state.placeTitle = "O nosso lugar";
      state.letterTitle = "Para o meu melhor amigo,";
      state.letterText = "Não acho que percebemos quando estamos a viver uma memória.\n\nNormalmente é algo pequeno - uma nota de voz, uma viagem, uma fotografia aleatória ou uma tarde comum que se torna inesquecível.\n\nPor todas essas ocasiões. Pelas que já tivemos e pelas que ainda estão por acontecer.";
      state.signature = "Sempre, o seu amigo.";
    } else {
      state.heroLabel = "Our friendship";
      state.heroDescription = friendDefaults.heroDescription;
      state.favoriteSongTitle = friendDefaults.favoriteSongTitle;
      state.favoriteSongText = friendDefaults.favoriteSongText;
      state.placeTitle = friendDefaults.placeTitle;
      state.letterTitle = friendDefaults.letterTitle;
      state.letterText = friendDefaults.letterText;
      state.signature = friendDefaults.signature;
    }
  } else if (state.language === "pt") {
    state.heroLabel = "A nossa história";
    state.heroDescription = "Um pequeno cantinho da internet onde os nossos dias, lugares, fotografias e memórias ficam guardados.";
    state.favoriteSongTitle = "A nossa música";
    state.favoriteSongText = "Adicione a música que sempre leva vocês um ao outro.";
    state.placeTitle = "O nosso lugar";
    state.letterTitle = "Para a pessoa preferida,";
    state.letterText = "Não acho que percebemos quando estamos a viver uma memória.\n\nNormalmente é algo pequeno - uma conversa, uma risada no carro, uma fotografia aleatória ou uma tarde comum que se torna inesquecível.\n\nPor todas essas ocasiões. Pelas que já tivemos e pelas que ainda estão por acontecer.";
    state.signature = "Sempre, eu.";
  } else {
    state.heroLabel = partnerDefaults.heroLabel;
    state.heroDescription = partnerDefaults.heroDescription;
    state.favoriteSongTitle = partnerDefaults.favoriteSongTitle;
    state.favoriteSongText = partnerDefaults.favoriteSongText;
    state.placeTitle = partnerDefaults.placeTitle;
    state.letterTitle = partnerDefaults.letterTitle;
    state.letterText = partnerDefaults.letterText;
    state.signature = partnerDefaults.signature;
  }

  saveDraft();
  applyDefaultsForMode();
  bindCoreEditableElements();
  applyLanguage();
}

function applyLanguage() {
  const language = state.language === "pt" ? "pt" : "en";
  const text = translations[language];
  document.documentElement.lang = language === "pt" ? "pt-MZ" : "en";

  if (language === "pt") {
    if (["Our story", "Our friendship", "A nossa história", "A nossa amizade"].includes(state.heroLabel)) {
      state.heroLabel = state.mode === "friend" ? "A nossa amizade" : "A nossa história";
    }
    if ([partnerDefaults.heroDescription, friendDefaults.heroDescription].includes(state.heroDescription)) {
      state.heroDescription = state.mode === "friend"
        ? "Um pequeno cantinho da internet onde os nossos dias, piadas internas, fotografias e memórias ficam guardados."
        : "Um pequeno cantinho da internet onde os nossos dias, lugares, fotografias e memórias ficam guardados.";
    }
    if ([partnerDefaults.favoriteSongTitle, friendDefaults.favoriteSongTitle, "Our song", "Our anthem"].includes(state.favoriteSongTitle)) {
      state.favoriteSongTitle = state.mode === "friend" ? "O nosso hino" : "A nossa música";
    }
    if ([partnerDefaults.favoriteSongText, friendDefaults.favoriteSongText].includes(state.favoriteSongText)) {
      state.favoriteSongText = state.mode === "friend"
        ? "Adicione a música que leva vocês de volta às melhores memórias."
        : "Adicione a música que sempre leva vocês um ao outro.";
    }
    if ([partnerDefaults.placeTitle, friendDefaults.placeTitle, "Our place"].includes(state.placeTitle)) state.placeTitle = "O nosso lugar";
    if ([partnerDefaults.placeText, friendDefaults.placeText].includes(state.placeText)) {
      state.placeText = "Esse lugar que parece diferente quando vocês estão juntos.";
    }
    if ([partnerDefaults.letterTitle, friendDefaults.letterTitle, "To my favorite person,", "To my best friend,"].includes(state.letterTitle)) {
      state.letterTitle = state.mode === "friend" ? "Para o meu melhor amigo," : "Para a pessoa preferida,";
    }
    if ([partnerDefaults.letterText, friendDefaults.letterText].includes(state.letterText)) {
      state.letterText = state.mode === "friend"
        ? "Não acho que percebemos quando estamos a viver uma memória.\n\nNormalmente é algo pequeno - uma nota de voz, uma viagem, uma fotografia aleatória ou uma tarde comum que se torna inesquecível.\n\nPor todas essas ocasiões. Pelas que já tivemos e pelas que ainda estão por acontecer."
        : "Não acho que percebemos quando estamos a viver uma memória.\n\nNormalmente é algo pequeno - uma conversa, uma risada no carro, uma fotografia aleatória ou uma tarde comum que se torna inesquecível.\n\nPor todas essas ocasiões. Pelas que já tivemos e pelas que ainda estão por acontecer.";
    }
    if ([partnerDefaults.signature, friendDefaults.signature].includes(state.signature)) {
      state.signature = state.mode === "friend" ? "Sempre, o seu amigo." : "Sempre, eu.";
    }
  }

  const setText = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  };

  setText(".opening-small", text.openingSmall);
  setText(".envelope-paper", state.mode === "friend" ? (language === "pt" ? "A nossa amizade" : "Our friendship") : (language === "pt" ? "A nossa história" : "Our story"));
  setText(".opening-title", text.openingTitle);
  setText(".opening-subtitle", text.openingSubtitle);
  setText(".open-button", text.openingButton);

  setText(".nav-links a[href='#memories']", text.memories);
  setText(".nav-links a[href='#timeline']", text.timeline);
  setText(".nav-links a[href='#favorites']", text.favorites);
  setText(".nav-links a[href='#letter']", text.letter);
  setText(".nav-print-button", text.printShort);

  setText(".hero-label", state.heroLabel);
  setText(".letter h3", state.letterTitle);
  setText(".letter p", state.letterText);
  setText(".signature", state.signature);
  setText(".hero-description", state.heroDescription);
  setText(".hero-placeholder", text.addMemory);
  setText(".hero-caption", state.memories[0]?.caption || text.favoriteChapter);

  setText(".counter-section .eyebrow", text.timeTogether);
  setText(".counter-section .section-title", text.counting);
  const counterLabels = [text.days, text.hours, text.minutes, text.seconds];
  document.querySelectorAll(".counter-item span").forEach((element, index) => element.textContent = counterLabels[index]);

  setText(".memories .memories-header .eyebrow", text.photographs);
  setText(".memories .section-title", text.littleMoments);
  setText(".memories-description", text.memoryDescription);
  const addButtonText = document.querySelector(".add-button");
  if (addButtonText) addButtonText.childNodes[0].textContent = text.addPhotos;
  setText(".empty-gallery-title", text.emptyTitle);
  setText(".empty-gallery-text", text.emptyText);

  setText(".timeline-intro .eyebrow", text.ourHistory);
  setText(".timeline-intro .section-title", text.beforeAfter);
  setText(".timeline-intro > p", text.timelineIntro);

  if (!state.timeline_0_0) {
    const timelineData = language === "pt"
      ? [["JAN 2025", "O começo", "O dia em que a nossa história começou."], ["MAR 2025", "Primeiro encontro", "O dia em que tudo começou a sentir-se diferente."], ["JUL 2025", "Nossa primeira aventura", "Um lugar novo, juntos."], ["HOJE", "Ainda estamos a escrever", "Esperamos que existam muitos outros capítulos por vir."]]
      : [["JAN 2025", "The beginning", "The day our story started."], ["MAR 2025", "First date", "The day everything suddenly felt a little different."], ["JUL 2025", "Our first adventure", "Somewhere new, together."], ["TODAY", "Still writing it", "And hopefully there are many more chapters to come."]];
    document.querySelectorAll(".timeline-item").forEach((item, index) => {
      if (!state[`timeline_${index}_0`] && !state[`timeline_${index}_1`] && !state[`timeline_${index}_2`]) {
        item.querySelector(".timeline-date").textContent = timelineData[index][0];
        item.querySelector("h3").textContent = timelineData[index][1];
        item.querySelector("p").textContent = timelineData[index][2];
      }
    });
  }

  setText(".favorites-section > .container > .eyebrow", text.littleThings);
  setText(".favorites-section > .container > .section-title", text.ourFavorites);

  const favoriteSong = document.querySelector(".favorite:nth-child(1)");
  if (favoriteSong) {
    favoriteSong.querySelector("h3").textContent = state.favoriteSongTitle;
    favoriteSong.querySelector("p").textContent = state.favoriteSongText;
  }
  const favoritePlace = document.querySelector(".favorite:nth-child(2)");
  if (favoritePlace) {
    favoritePlace.querySelector("h3").textContent = state.placeTitle;
    favoritePlace.querySelector("p").textContent = state.placeText || favoritePlace.querySelector("p").textContent;
  }

  const extraFavorites = language === "pt"
    ? [["A nossa comida", "Porque pedir sempre o mesmo tornou-se tradição."], ["A piada privada", "Não faz sentido para mais ninguém."], ["O nosso filme", "Aquele que vocês já viram mais vezes do que o necessário."], ["O nosso sonho", "Algo que continua à espera em algum lugar do futuro."]]
    : [["Our food", "Because ordering the same thing every time became tradition."], ["Our inside joke", "Makes absolutely no sense to anyone else."], ["Our movie", "The one you've watched together more times than necessary."], ["Our dream", "Something that's still waiting somewhere in the future."]];
  document.querySelectorAll(".favorite").forEach((favorite, index) => {
    if (index >= 2 && index <= 5) {
      const keyIndex = index - 2;
      const heading = favorite.querySelector("h3");
      const paragraph = favorite.querySelector("p");
      if (!state[`favorite_${index}_0`]) heading.textContent = extraFavorites[keyIndex][0];
      if (!state[`favorite_${index}_1`]) paragraph.textContent = extraFavorites[keyIndex][1];
    }
  });
  setText(".letter-section .eyebrow", text.forYou);
  setText(".letter-section .section-title", text.oneMore);
  if (state.floatingNote === undefined || Object.values(floatingNoteDefaults).includes(state.floatingNote)) {
    state.floatingNote = floatingNoteDefaults[language];
  }
  setText(".floating-note", state.floatingNote);
  setText("footer", text.footer);

  const songInput = document.getElementById("songLink");
  if (songInput) songInput.placeholder = text.songPlaceholder;
  const placeInput = document.getElementById("placeInput");
  if (placeInput) placeInput.placeholder = text.placePlaceholder;
  document.querySelectorAll(".favorite-photo-control").forEach((control) => {
    const index = control.dataset.favoriteIndex;
    const label = control.querySelector("span");
    if (label) label.textContent = state[`favorite_${index}_image`] ? text.changePhoto : text.addPhoto;
  });
  const reminderLabel = document.querySelector(".reminder-panel label");
  if (reminderLabel) reminderLabel.childNodes[1].textContent = ` ${text.reminder}`;
  const reminderEmail1 = document.getElementById("reminderEmail1");
  if (reminderEmail1) reminderEmail1.placeholder = text.reminderEmail1;
  const reminderEmail2 = document.getElementById("reminderEmail2");
  if (reminderEmail2) reminderEmail2.placeholder = text.reminderEmail2;

  const modePartner = document.getElementById("modePartner");
  const modeFriend = document.getElementById("modeFriend");
  const previewToggle = document.querySelector(".preview-toggle span");
  const publishButton = document.getElementById("publishButton");
  if (modePartner) modePartner.textContent = text.partner;
  if (modeFriend) modeFriend.textContent = text.friend;
  if (previewToggle) previewToggle.textContent = previewMode ? text.exitPreview : text.preview;
  if (publishButton) publishButton.textContent = paidSession ? text.logout : text.publish;

  document.getElementById("langEn")?.classList.toggle("active", language === "en");
  document.getElementById("langPt")?.classList.toggle("active", language === "pt");

  const heroPhoto = document.querySelector(".hero-photo-button");
  if (heroPhoto) {
    Array.from(heroPhoto.childNodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) node.textContent = text.heroPhoto;
    });
  }

  const dateText = document.querySelector(".hero-date span:last-child");
  if (dateText) dateText.textContent = formattedDate(state.startDate);
}

function isPaid() {
  return paidSession;
}

function setPaid(value) {
  paidSession = value;
  document.body.classList.toggle("paid-session", value);
  document.body.classList.toggle("trial-mode", !value);
  if (!value) document.body.classList.remove("toolbar-visible");
  updateAccountButton();
}

function canPrintKeepsake() {
  return isPaid();
}

function updatePrintAccess() {
  const allowed = canPrintKeepsake();
  document.body.classList.toggle("print-authorized", allowed);
  const printButton = document.getElementById("printKeepsakeButton");
  if (printButton) printButton.hidden = !allowed;
}

function printKeepsake() {
  if (!canPrintKeepsake()) {
    showToast(state.language === "pt"
      ? "A impressão fica disponível após o pagamento ou ao abrir um link partilhado."
      : "Printing is available after payment or when you open a shared link.");
    return;
  }
  window.print();
}

function updateAccountButton() {
  const button = document.getElementById("publishButton");
  if (!button) return;
  const text = translations[state.language === "pt" ? "pt" : "en"];
  button.textContent = paidSession ? text.logout : text.publish;
  button.setAttribute("aria-label", button.textContent);
}

function formattedDate(dateString) {
  const language = state.language === "pt" ? "pt" : "en";
  if (!dateString) return language === "pt" ? "Desde 01 de janeiro de 2025" : "Since January 01, 2025";
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  const formatted = date.toLocaleDateString(language === "pt" ? "pt-MZ" : "en-US", { month: "long", day: "2-digit", year: "numeric" });
  return `${language === "pt" ? "Desde" : "Since"} ${formatted}`;
}

function bindEditable(selector, key, options = {}) {
  const element = document.querySelector(selector);
  if (!element) return;
  element.contentEditable = "true";
  element.spellcheck = true;
  element.classList.add("editable");

  const stored = state[key];
  if (stored !== undefined && !options.useHtml) {
    element.textContent = stored;
  } else if (stored !== undefined) {
    element.innerHTML = stored;
  }
  element.dataset.draftKey = key;
  if (options.useHtml) element.dataset.draftHtml = "true";

  element.addEventListener("input", () => {
    state[key] = options.useHtml ? element.innerHTML : element.textContent.trim();
    saveDraft();
  });
}

function bindTimeline() {
  document.querySelectorAll(".timeline-item").forEach((item, index) => {
    item.querySelectorAll(".timeline-date, .timeline-card h3, .timeline-card p").forEach((element, part) => {
      const key = `timeline_${index}_${part}`;
      element.contentEditable = "true";
      element.classList.add("editable");
      element.dataset.draftKey = key;
      if (state[key] !== undefined) element.textContent = state[key];
      element.addEventListener("input", () => {
        state[key] = element.textContent.trim();
        saveDraft();
      });
    });
  });
}

function bindFavorites() {
  document.querySelectorAll(".favorite").forEach((item, index) => {
    item.querySelectorAll("h3, p").forEach((element, part) => {
      if (index === 0 && part === 0) {
        element.textContent = state.favoriteSongTitle;
      }
      if (index === 0 && part === 1) element.textContent = state.favoriteSongText;

      const key = `favorite_${index}_${part}`;
      element.contentEditable = "true";
      element.classList.add("editable");
      element.dataset.draftKey = key;
      if (state[key] !== undefined) element.textContent = state[key];
      element.addEventListener("input", () => {
        state[key] = element.textContent.trim();
        if (index === 0 && part === 0) state.favoriteSongTitle = state[key];
        if (index === 0 && part === 1) state.favoriteSongText = state[key];
        saveDraft();
      });
    });
  });
}

function applyDefaultsForMode() {
  const defaults = state.mode === "friend" ? friendDefaults : partnerDefaults;
  Object.entries(defaults).forEach(([key, value]) => {
    if (state[key] === undefined) state[key] = value;
  });

  const heroLabel = document.querySelector(".hero-label");
  if (heroLabel) heroLabel.textContent = state.heroLabel;

  document.querySelector(".hero h1").innerHTML = state.heroTitle;
  document.querySelector(".hero-description").textContent = state.heroDescription;

  const dateText = document.querySelector(".hero-date span:last-child");
  if (dateText) dateText.textContent = formattedDate(state.startDate);

  const favoriteSong = document.querySelector(".favorite:nth-child(1)");
  if (favoriteSong) {
    favoriteSong.querySelector("h3").textContent = state.favoriteSongTitle;
    favoriteSong.querySelector("p").textContent = state.favoriteSongText;
  }

  const place = document.querySelector(".favorite:nth-child(2)");
  if (place && state.placeTitle) place.querySelector("h3").textContent = state.placeTitle;
  if (place && state.placeText) place.querySelector("p").textContent = state.placeText;

  const letterTitle = document.querySelector(".letter h3");
  if (letterTitle) letterTitle.textContent = state.letterTitle;

  const letterText = document.querySelector(".letter p");
  if (letterText) letterText.textContent = state.letterText;

  const signature = document.querySelector(".signature");
  if (signature) signature.textContent = state.signature;
}

function switchMode(mode) {
  const oldDefaults = state.mode === "friend" ? friendDefaults : partnerDefaults;
  const newDefaults = mode === "friend" ? friendDefaults : partnerDefaults;

  ["heroLabel", "heroTitle", "heroDescription", "favoriteSongTitle", "favoriteSongText", "placeTitle", "placeText", "letterTitle", "letterText", "signature"].forEach((key) => {
    if (!state[key] || state[key] === oldDefaults[key]) state[key] = newDefaults[key];
  });

  state.mode = mode;
  if (state.language === "pt") {
    state.heroLabel = mode === "friend" ? "A nossa amizade" : "A nossa história";
    state.heroDescription = mode === "friend"
      ? "Um pequeno cantinho da internet onde os nossos dias, piadas internas, fotografias e memórias ficam guardados."
      : "Um pequeno cantinho da internet onde os nossos dias, lugares, fotografias e memórias ficam guardados.";
    state.favoriteSongTitle = mode === "friend" ? "O nosso hino" : "A nossa música";
    state.favoriteSongText = mode === "friend" ? "Adicione a música que leva vocês de volta às melhores memórias." : "Adicione a música que sempre leva vocês um ao outro.";
    state.placeTitle = mode === "friend" ? "O nosso lugar" : "O nosso lugar";
    state.letterTitle = mode === "friend" ? "Para o meu melhor amigo," : "Para a pessoa preferida,";
    state.signature = mode === "friend" ? "Sempre, o seu amigo." : "Sempre, eu.";
  }
  saveDraft();
  applyDefaultsForMode();
  bindCoreEditableElements();
  updateModeToggle();
}

function updateModeToggle() {
  const partner = document.getElementById("modePartner");
  const friend = document.getElementById("modeFriend");
  if (partner) partner.classList.toggle("active", state.mode === "partner");
  if (friend) friend.classList.toggle("active", state.mode === "friend");
}

function bindCoreEditableElements() {
  bindEditable(".hero h1", "heroTitle", { useHtml: true });
  bindEditable(".hero-description", "heroDescription");
  bindEditable(".hero-label", "heroLabel");
  bindEditable(".letter h3", "letterTitle");
  bindEditable(".letter p", "letterText");
  bindEditable(".signature", "signature");
  bindTimeline();
  bindFavorites();

  const dateText = document.querySelector(".hero-date span:last-child");
  if (dateText) {
    dateText.classList.add("date-display");

    let dateInput = document.getElementById("relationshipDateInput");
    if (!dateInput) {
      dateInput = document.createElement("input");
      dateInput.id = "relationshipDateInput";
      dateInput.type = "date";
      dateInput.className = "relationship-date-input";
      dateInput.max = new Date().toISOString().slice(0, 10);
      dateText.parentElement.appendChild(dateInput);
    }

    dateInput.value = state.startDate || "2025-01-01";
    dateInput.setAttribute("aria-label", state.language === "pt" ? "Data em que começaram" : "Date you started");
    dateText.textContent = formattedDate(state.startDate);

    if (!dateInput.dataset.bound) {
      dateInput.dataset.bound = "true";
      dateInput.addEventListener("change", () => {
      if (!dateInput.value) return;
      const selected = new Date(`${dateInput.value}T00:00:00`);
      if (Number.isNaN(selected.getTime()) || selected.getTime() > Date.now()) {
        dateInput.value = state.startDate;
        showToast(state.language === "pt" ? "Escolha uma data válida." : "Choose a valid date.");
        return;
      }

      state.startDate = dateInput.value;
      dateText.textContent = formattedDate(state.startDate);
      saveDraft();
      updateCounter();
      });
    }
  }
}

function compressImage(file, maxWidth = 1400, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const image = new Image();
      image.onload = () => {
        let width = image.width;
        let height = image.height;
        if (width > maxWidth) {
          height = Math.round(height * maxWidth / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      image.onerror = reject;
      image.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function renderGallery() {
  const gallery = document.getElementById("gallery");
  if (!gallery) return;
  gallery.innerHTML = "";

  if (!state.memories.length) {
    gallery.innerHTML = '<div class="empty-gallery"><div class="empty-gallery-title">Your photographs will live here.</div><div class="empty-gallery-text">Add the first one above.</div></div>';
    renderHero();
    return;
  }

  state.memories.forEach((memory, index) => {
    const card = document.createElement("article");
    card.className = "polaroid";
    card.innerHTML = `<div class="polaroid-image"><img src="${memory.image}" alt="Memory"></div><div class="caption" contenteditable="true">${escapeHtml(memory.caption || "")}</div><input class="memory-date" type="date" value="${memory.date || ""}" aria-label="Date of memory"><button class="delete" type="button" aria-label="Delete memory">×</button>`;

    card.querySelector(".polaroid-image").addEventListener("click", () => openModal(memory.image));
    card.querySelector(".caption").addEventListener("input", (event) => {
      state.memories[index].caption = event.target.textContent;
      saveDraft();
      renderHero();
    });
    card.querySelector(".memory-date").addEventListener("change", (event) => {
      state.memories[index].date = event.target.value;
      saveDraft();
    });
    card.querySelector(".delete").addEventListener("click", () => {
      state.memories.splice(index, 1);
      saveDraft();
      renderGallery();
    });
    gallery.appendChild(card);
  });
  renderHero();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[character]));
}

function renderHero() {
  const heroImage = document.getElementById("heroImage");
  if (!heroImage) return;
  if (!state.memories.length) {
    heroImage.innerHTML = '<div class="hero-placeholder">Add your first memory</div><div class="hero-caption">our favorite chapter</div>';
    return;
  }
  const first = state.memories[0];
  heroImage.innerHTML = `<img src="${first.image}" alt="Our favorite memory"><div class="hero-caption">${escapeHtml(first.caption || "our favorite chapter")}</div>`;
}

function openModal(src) {
  const modal = document.getElementById("modal");
  const modalImage = document.getElementById("modalImage");
  if (!modal || !modalImage) return;
  modalImage.src = src;
  modal.classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  const modal = document.getElementById("modal");
  if (!modal) return;
  modal.classList.remove("active");
  document.body.style.overflow = "";
}

function createEditorChrome() {
  const toolbar = document.createElement("div");
  toolbar.className = "editor-toolbar";
  toolbar.innerHTML = `
    <div class="language-switch" aria-label="Language">
      <button id="langEn" type="button">EN</button>
      <button id="langPt" type="button">PT</button>
    </div>
    <div class="mode-switch" aria-label="Relationship mode">
      <button id="modePartner" type="button">Partner</button>
      <button id="modeFriend" type="button">Best Friend</button>
    </div>
    <label class="preview-toggle"><input id="previewToggle" type="checkbox"> <span>Preview Mode</span></label>
    <button id="publishButton" class="publish-button" type="button">Log in</button>
  `;
  document.body.appendChild(toolbar);

  document.getElementById("langEn").addEventListener("click", () => setLanguage("en"));
  document.getElementById("langPt").addEventListener("click", () => setLanguage("pt"));
  document.getElementById("modePartner").addEventListener("click", () => switchMode("partner"));
  document.getElementById("modeFriend").addEventListener("click", () => switchMode("friend"));
  document.getElementById("previewToggle").addEventListener("change", (event) => setPreviewMode(event.target.checked));
  document.getElementById("publishButton").addEventListener("click", () => {
    if (paidSession) logout();
    else openLogin();
  });

  const heroVisual = document.querySelector(".hero-visual");
  if (heroVisual) {
    const label = document.createElement("label");
    label.className = "hero-photo-button";
    label.innerHTML = 'Change main photo<input id="heroPhotoInput" type="file" accept="image/*">';
    heroVisual.appendChild(label);
    document.getElementById("heroPhotoInput").addEventListener("change", async (event) => {
      const file = event.target.files[0];
      if (!file) return;
      try {
        const image = await compressImage(file);
        state.memories.unshift({ image, caption: "", date: new Date().toISOString().slice(0, 10) });
        saveDraft();
        renderGallery();
      } catch (_) { showToast("Could not read that image."); }
    });
  }

  updateModeToggle();
}

function setPreviewMode(enabled) {
  previewMode = enabled;
  document.body.classList.toggle("preview-mode", enabled);
  const toggle = document.getElementById("previewToggle");
  if (toggle) toggle.checked = enabled;
  const label = document.querySelector(".preview-toggle span");
  if (label) {
    const text = translations[state.language === "pt" ? "pt" : "en"];
    label.textContent = enabled ? text.exitPreview : text.preview;
  }
  document.querySelectorAll(".editable").forEach((element) => {
    element.contentEditable = enabled ? "false" : "true";
  });
  showToast(state.language === "pt"
    ? (enabled ? "Modo de prévia ativado" : "Modo de edição ativado")
    : (enabled ? "Preview mode on" : "Editing mode on"));
}

function openLogin() {
    const existing = document.getElementById("loginModal");
    if (existing) existing.remove();

    const text = translations[state.language === "pt" ? "pt" : "en"];
    const slugFromLink = new URLSearchParams(location.search).get("p") || "";
    const modal = document.createElement("div");
    modal.id = "loginModal";
    modal.className = "checkout-modal active";
    modal.innerHTML = `
      <div class="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="loginTitle">
        <button class="checkout-close" type="button" aria-label="Close">×</button>
        <div class="eyebrow">${text.privateKeepsake}</div>
        <h2 id="loginTitle">${text.loginTitle}</h2>
        <label>${text.loginName}<input id="loginSlug" value="${escapeHtml(slugFromLink)}" maxlength="48" autocomplete="username"></label>
        <label>${text.phoneNumber}<input id="loginPhone" type="tel" inputmode="tel" maxlength="16" autocomplete="tel"></label>
        <button id="loginSubmit" class="netshop-button" type="button">${text.loginButton}</button>
        <button id="newKeepsakeButton" class="check-payment-button" type="button">${text.createKeepsake}</button>
        <p class="payment-note">${text.loginNote}</p>
        <p id="loginError" class="login-error" role="status"></p>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector(".checkout-close").addEventListener("click", () => modal.remove());
    modal.querySelector("#newKeepsakeButton").addEventListener("click", () => {
      modal.remove();
      openCheckout();
    });
    modal.querySelector("#loginSubmit").addEventListener("click", async () => {
      const slug = normalizeSlug(modal.querySelector("#loginSlug").value);
      const phone = modal.querySelector("#loginPhone").value.trim();
      const submit = modal.querySelector("#loginSubmit");
      const errorMessage = modal.querySelector("#loginError");
      if (!slug || !phone) {
        errorMessage.textContent = text.loginFailed;
        return;
      }

      submit.disabled = true;
      errorMessage.textContent = "";
      try {
        const response = await fetch("/api/recover-payment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug, phone })
        });
        let result;
        try {
          result = await response.json();
        } catch {
          throw new Error(state.language === "pt"
            ? `O servidor de início de sessão devolveu uma resposta inválida (HTTP ${response.status}). Confirme se a API está publicada.`
            : `The login server returned an invalid response (HTTP ${response.status}). Check that the API is deployed.`);
        }
        if (!response.ok) throw new Error(result.error || `Login failed (${response.status}).`);
        if (!result.paid || !result.draft) {
          errorMessage.textContent = result.error || text.loginFailed;
          return;
        }

        paidPhone = phone;
        state = { ...blankDraft(), ...result.draft, slug };
        setPaid(true);
        modal.remove();
        setPreviewMode(false);
        renderDraftState();
        showToast(state.language === "pt" ? "Sessão iniciada." : "Logged in.");
      } catch (error) {
        console.warn("Keepsake login failed:", error);
        errorMessage.textContent = error instanceof TypeError
          ? (state.language === "pt"
            ? "Não foi possível contactar a API de início de sessão. Abra o site publicado ou execute-o com vercel dev."
            : "Could not reach the login API. Open the deployed site or run it with vercel dev.")
          : error.message || text.loginFailed;
      } finally {
        submit.disabled = false;
      }
    });
  }

  async function persistPaidDraft(draft, phone) {
    if (!phone || !draft.slug) throw new Error("Log in with the payment phone number before saving.");
    const response = await fetch("/api/save-paid-draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: draft.slug, phone, draft })
    });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      throw new Error(result.error || `Keepsake save failed (${response.status}).`);
    }
    return true;
  }

  async function logout() {
    if (!paidSession) return;

    const button = document.getElementById("publishButton");
    clearTimeout(saveDraft.serverTimer);
    saveDraft.serverTimer = null;
    document.body.inert = true;
    if (button) {
      button.disabled = true;
      button.textContent = state.language === "pt" ? "A guardar..." : "Saving...";
    }

    try {
      await queuePaidDraftSave(state, paidPhone);
      paidPhone = "";
      localStorage.removeItem("draft_page");
      localStorage.removeItem("published_page");
      setPaid(false);
      window.location.reload();
    } catch (error) {
      console.error("Could not save paid keepsake before logout:", error);
      document.body.inert = false;
      if (button) {
        button.disabled = false;
        updateAccountButton();
      }
      showToast(error.message || "Could not save your latest changes. You are still logged in.");
    }
  }

  function renderDraftState() {
    applyDefaultsForMode();
    document.querySelectorAll("[data-draft-key]").forEach((element) => {
      const key = element.dataset.draftKey;
      if (state[key] === undefined) return;
      if (element.dataset.draftHtml === "true") element.innerHTML = state[key];
      else element.textContent = state[key];
    });
    const dateText = document.querySelector(".hero-date span:last-child");
    if (dateText) dateText.textContent = formattedDate(state.startDate);
    const dateInput = document.getElementById("relationshipDateInput");
    if (dateInput) dateInput.value = state.startDate || "2025-01-01";
    const floatingNote = document.querySelector(".floating-note");
    if (floatingNote) floatingNote.textContent = state.floatingNote || floatingNoteDefaults[state.language === "pt" ? "pt" : "en"];
    const songLink = document.getElementById("songLink");
    if (songLink) songLink.value = state.songLink || "";
    const placeInput = document.getElementById("placeInput");
    if (placeInput) placeInput.value = state.placeLink || "";
    const reminderToggle = document.getElementById("reminderToggle");
    if (reminderToggle) reminderToggle.checked = !!state.reminderEnabled;
    ["reminderEmail1", "reminderEmail2"].forEach((id) => {
      const input = document.getElementById(id);
      if (input) input.value = state[id] || "";
    });
    applyLanguage();
    updateModeToggle();
    updatePrintAccess();
    updateCounter();
    renderGallery();
    renderFavoritePhotos();
    renderSongEmbed();
    renderPlacePreview();
}

function openCheckout() {
  const existing = document.getElementById("checkoutModal");
  if (existing) existing.remove();

  const modal = document.createElement("div");
  modal.id = "checkoutModal";
  modal.className = "checkout-modal active";
  modal.innerHTML = `
    <div class="checkout-panel" role="dialog" aria-modal="true" aria-labelledby="checkoutTitle">
      <button class="checkout-close" type="button" aria-label="Close">×</button>
      <div class="eyebrow">${state.language === "pt" ? "Guarde as suas memórias" : "Save your memories"}</div>
      <h2 id="checkoutTitle">${state.language === "pt" ? "Crie a sua página de memórias" : "Create your memories page"}</h2>
      <label>${state.language === "pt" ? "Nome" : "Name"}<input id="slugInput" value="${escapeHtml(state.slug || "")}" placeholder="ana-and-joao" maxlength="48"></label>
      <label>${state.language === "pt" ? "Número de telefone" : "Phone number"}<input id="phoneInput" type="tel" inputmode="tel" maxlength="16" placeholder="84 123 4567"></label>
      <div class="checkout-price"><strong>200 MZN</strong><span>${state.language === "pt" ? "Pagamento único" : "One-time publishing"}</span></div>
      <div id="checkoutProcessing" class="checkout-processing" hidden><span class="checkout-spinner"></span><div><strong>${state.language === "pt" ? "Aguarde um momento" : "Please wait"}</strong><small>${state.language === "pt" ? "Processando o pedido via M-Pesa..." : "Processing your M-Pesa payment request..."}</small></div></div>
      <button id="netshopButton" class="netshop-button" type="button">${state.language === "pt" ? "Pagar com M-Pesa" : "Pay with M-Pesa"}</button>
      <button id="existingAccountButton" class="check-payment-button" type="button">${state.language === "pt" ? "Já tem uma página? Iniciar sessão" : "Already have a page? Log in"}</button>
      <button id="checkPaymentButton" class="check-payment-button" type="button">${state.language === "pt" ? "Já paguei - verificar desbloqueio" : "I have paid - verify unlock"}</button>
      <p class="payment-note">${state.language === "pt" ? "O pagamento só é confirmado com segurança antes da publicação. Nunca partilhe PIN ou dados de pagamento." : "Payment is confirmed securely before publishing. Never share PIN or payment credentials."}</p>
    </div>`;
  document.body.appendChild(modal);

  modal.querySelector(".checkout-close").addEventListener("click", () => {
    modal.remove();
    if (paymentVerificationRunning) showPaymentStatus("pending");
  });
  modal.querySelector("#existingAccountButton").addEventListener("click", () => {
    modal.remove();
    openLogin();
  });
  modal.querySelector("#netshopButton").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const phone = document.getElementById("phoneInput").value.trim();
    const slug = normalizeSlug(document.getElementById("slugInput").value);
    if (!slug) {
      showToast(state.language === "pt" ? "Escolha um nome para a sua página." : "Choose a name for your page.");
      document.getElementById("slugInput").focus();
      return;
    }

    const phoneDigits = phone.replace(/\D/g, "");
    if (!/^((258)?8[45])[0-9]{7}$/.test(phoneDigits)) {
      showToast(state.language === "pt" ? "Introduza um número de telefone válido de Moçambique." : "Enter a valid Mozambique phone number.");
      document.getElementById("phoneInput").focus();
      return;
    }

    state.slug = slug;
    paidPhone = phone;

    button.disabled = true;
    button.textContent = state.language === "pt" ? "A iniciar M-Pesa..." : "Starting M-Pesa...";
    const processing = document.getElementById("checkoutProcessing");
    if (processing) processing.hidden = false;

    try {
      const response = await fetch("/api/create-charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, phone, draft: state })
      });
      const responseText = await response.text();
      let result = {};
      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch (_) {
        throw new Error(responseText
          ? `Payment API returned ${response.status}: ${responseText.slice(0, 180)}`
          : `Payment API returned ${response.status} without a response body.`);
      }

      if (!response.ok || !result.ok || !result.reference) {
        throw new Error(result.error || `Could not create payment charge (${response.status}).`);
      }

      if (result.paid) {
        state = { ...state, ...(result.draft || {}), slug };
        await unlockAfterPayment();
        return;
      }

      state.pendingPaymentReference = result.reference;
      state.pendingPaymentStartedAt = Date.now();
      localStorage.setItem("pendingPaymentReference", result.reference);
      localStorage.setItem(PENDING_STARTED_KEY, String(Date.now()));
      startAutomaticPaymentVerification(result.reference);
      modal.remove();
    } catch (error) {
      showToast(error.message);
      button.disabled = false;
      button.textContent = state.language === "pt" ? "Tentar novamente via M-Pesa" : "Try M-Pesa again";
      const processing = document.getElementById("checkoutProcessing");
      if (processing) processing.hidden = true;
    }
  });
  modal.querySelector("#checkPaymentButton").addEventListener("click", async () => {
    const slug = normalizeSlug(document.getElementById("slugInput").value);
    const phone = document.getElementById("phoneInput").value.trim();

    if (!slug || !phone) {
      showToast(state.language === "pt" ? "Introduza o nome e o número de telefone." : "Enter the name and phone number.");
      return;
    }

    showPaymentStatus("checking");

    try {
      const response = await fetch("/api/recover-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, phone })
      });
      const result = await response.json();

      if (result.paid) {
        state = { ...state, ...(result.draft || {}), slug };
        paidPhone = phone;
        await unlockAfterPayment();
      } else {
        showPaymentStatus("pending");
        showToast(state.language === "pt" ? "Pagamento ainda não confirmado para este número." : "Payment is not confirmed for this number yet.");
      }
    } catch (_) {
      showPaymentStatus("error");
    }
  });
}

function normalizeSlug(value) {
  return String(value || "").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,48);
}

async function copyTextToClipboard(value) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch (_) {
      // Fall through to the selection-based copy for restricted clipboard contexts.
    }
  }

  const field = document.createElement("textarea");
  field.value = value;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.top = "-1000px";
  document.body.appendChild(field);
  try {
    field.focus();
    field.select();
    if (!document.execCommand("copy")) throw new Error("Clipboard copy command was rejected.");
  } finally {
    field.remove();
  }
}

function enableSwipeToDismiss(panel) {
  let startX = 0;
  let startY = 0;
  let offsetX = 0;
  let activePointerId = null;
  let dragged = false;

  panel.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    startX = event.clientX;
    startY = event.clientY;
    offsetX = 0;
    dragged = false;
    activePointerId = event.pointerId;
    window.addEventListener("pointermove", movePanel);
    window.addEventListener("pointerup", finishSwipe);
    window.addEventListener("pointercancel", cancelSwipe);
  });

  const movePanel = (event) => {
    if (event.pointerId !== activePointerId) return;
    const offsetY = event.clientY - startY;
    offsetX = event.clientX - startX;
    if (Math.abs(offsetX) <= Math.abs(offsetY)) return;
    if (Math.abs(offsetX) < 8) return;
    dragged = true;
    panel.classList.add("is-dragging");
    event.preventDefault();
    panel.style.transform = `translateX(${offsetX}px)`;
    panel.style.opacity = String(Math.max(0.25, 1 - Math.abs(offsetX) / 240));
  };

  const removePointerListeners = () => {
    window.removeEventListener("pointermove", movePanel);
    window.removeEventListener("pointerup", finishSwipe);
    window.removeEventListener("pointercancel", cancelSwipe);
    activePointerId = null;
  };

  const suppressClickAfterSwipe = () => {
    const suppressClick = (event) => {
      if (panel.contains(event.target)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      window.removeEventListener("click", suppressClick, true);
      clearTimeout(suppressClick.timeout);
    };
    suppressClick.timeout = setTimeout(() => window.removeEventListener("click", suppressClick, true), 500);
    window.addEventListener("click", suppressClick, true);
  };

  function finishSwipe(event) {
    if (event.pointerId !== activePointerId) return;
    removePointerListeners();
    panel.classList.remove("is-dragging");
    if (dragged) suppressClickAfterSwipe();
    if (dragged && Math.abs(offsetX) >= 100) {
      panel.classList.add("is-dismissing");
      panel.style.transform = `translateX(${offsetX > 0 ? 120 : -120}%)`;
      panel.style.opacity = "0";
      setTimeout(() => panel.remove(), 240);
      return;
    }
    panel.style.transform = "";
    panel.style.opacity = "";
  }

  function cancelSwipe(event) {
    if (event.pointerId !== activePointerId) return;
    removePointerListeners();
    panel.classList.remove("is-dragging");
    panel.style.transform = "";
    panel.style.opacity = "";
  }
}

function bindFloatingNote() {
  const note = document.querySelector(".floating-note");
  if (!note) return;
  note.contentEditable = "true";
  note.spellcheck = true;
  note.classList.add("editable");
  note.dataset.draftKey = "floatingNote";
  if (state.floatingNote !== undefined) note.textContent = state.floatingNote;
  note.addEventListener("input", () => {
    state.floatingNote = note.textContent.trim();
    saveDraft();
  });
}

async function unlockAfterPayment() {
  state.slug = normalizeSlug(state.slug);
  if (!state.slug) state.slug = `keepsake-${Date.now().toString(36)}`;
  try {
    await persistPaidDraft(state, paidPhone);
  } catch (error) {
    console.error("Payment was confirmed but the keepsake could not be saved:", error);
    hidePaymentStatus();
    showToast(error.message || "Payment confirmed, but the keepsake could not be saved.");
    return;
  }

  hidePaymentStatus();
  setPaid(true);
  updatePrintAccess();
  localStorage.removeItem("pendingPaymentReference");
  localStorage.removeItem(PENDING_STARTED_KEY);
  state.pendingPaymentReference = null;
  state.pendingPaymentStartedAt = null;
  showPublishSuccess();
}

function showPublishSuccess() {
  const modal = document.getElementById("checkoutModal");
  if (modal) modal.remove();

  const shareUrl = `${location.origin}${location.pathname}?p=${encodeURIComponent(state.slug)}`;
  const panel = document.createElement("div");
  panel.className = "publish-success";
  panel.innerHTML = `
    <button class="publish-success-dismiss" type="button" aria-label="${state.language === "pt" ? "Fechar notificação" : "Dismiss notification"}">×</button>
    <div class="payment-success-heading"><span class="payment-success-check">✓</span><strong>${state.language === "pt" ? "Pagamento confirmado · Publicado" : "Payment confirmed · Published"}</strong></div>
    <a href="${shareUrl}" target="_blank">${shareUrl}</a>
    <div class="publish-success-actions"><button id="copyLinkButton" type="button">${state.language === "pt" ? "Copiar link" : "Copy link"}</button><button id="printButton" type="button">${state.language === "pt" ? "Imprimir / PDF" : "Print / PDF"}</button></div>`;
  document.body.appendChild(panel);
  document.getElementById("printButton").addEventListener("click", printKeepsake);
  panel.querySelector(".publish-success-dismiss").addEventListener("click", () => panel.remove());
  enableSwipeToDismiss(panel);
  document.getElementById("copyLinkButton").addEventListener("click", async (event) => {
    try {
      await copyTextToClipboard(shareUrl);
      showToast(state.language === "pt" ? "Link copiado." : "Link copied.");
    } catch (_) {
      showToast(state.language === "pt"
        ? "Não foi possível copiar. Selecione e copie o link acima."
        : "Could not copy the link. Select and copy the URL above.");
    }
  });
}

function showPaymentStatus(status) {
  let panel = document.getElementById("paymentStatus");
  if (!panel) {
    panel = document.createElement("div");
    panel.id = "paymentStatus";
    panel.className = "payment-status";
    document.body.appendChild(panel);
    enableSwipeToDismiss(panel);
  }

  const copy = {
    checking: state.language === "pt" ? "A confirmar pagamento..." : "Confirming payment...",
    pending: state.language === "pt" ? "Aguardando confirmação segura" : "Waiting for secure confirmation",
    error: state.language === "pt" ? "Não foi possível confirmar agora" : "Could not confirm payment yet"
  };

  panel.innerHTML = `<span class="payment-status-dot"></span><div><strong>${copy[status]}</strong><small>${state.language === "pt" ? "Mantenha esta página aberta até as suas memórias serem guardadas." : "Keep this page open until your memories are saved."}</small></div>`;
  panel.dataset.status = status;
}

function hidePaymentStatus() {
  document.getElementById("paymentStatus")?.remove();
}

function startAutomaticPaymentVerification(reference) {
  if (paymentVerificationRunning) return;
  if (!window.NetShopPayments) {
    showToast(state.language === "pt" ? "A verificação de pagamento não está disponível." : "Payment verification is unavailable.");
    return;
  }

  paymentVerificationRunning = true;
  showPaymentStatus("checking");
  window.NetShopPayments.pollUntilPaid(
    reference,
    async () => unlockAfterPayment(),
    (message) => {
      if (message !== "Checking payment...") showPaymentStatus("pending");
    }
  ).finally(() => {
    paymentVerificationRunning = false;
  });
}

function checkPaymentCallback() {
  const params = new URLSearchParams(location.search);
  const reference = params.get("reference") || params.get("tx_ref") || params.get("payment_id") || null;

  if ((params.get("payment") === "success" || reference) && reference) {
    startAutomaticPaymentVerification(reference);
  }

}

function setupFavoritesControls() {
  const songCard = document.querySelector(".favorite:nth-child(1)");
  const placeCard = document.querySelector(".favorite:nth-child(2)");

  if (songCard) {
    const box = document.createElement("div");
    box.className = "favorite-control";
    box.innerHTML = '<input id="songLink" type="url" placeholder="Spotify or YouTube link"><div id="songEmbed"></div>';
    songCard.appendChild(box);
    const input = box.querySelector("#songLink");
    input.value = state.songLink || "";
    input.addEventListener("change", () => {
      state.songLink = input.value.trim();
      saveDraft();
      renderSongEmbed();
    });
  }

  if (placeCard) {
    const box = document.createElement("div");
    box.className = "favorite-control";
    box.innerHTML = '<input id="placeInput" type="text" placeholder="Place name or Google Maps link"><a id="placeLink" target="_blank" rel="noopener"></a>';
    placeCard.appendChild(box);
    const input = box.querySelector("#placeInput");
    input.value = state.placeLink || "";
    input.addEventListener("input", () => {
      state.placeLink = input.value.trim();
      saveDraft();
      renderPlacePreview();
    });
  }

  const favoritesGrid = document.querySelector(".favorites-grid");
  if (favoritesGrid) {
    const reminder = document.createElement("div");
    reminder.className = "reminder-panel favorite-control";
    reminder.innerHTML = `<label><input id="reminderToggle" type="checkbox"> Anniversary / friendship reminder</label><div id="reminderFields"><input id="reminderEmail1" type="email" placeholder="First email address"><input id="reminderEmail2" type="email" placeholder="Second email address"></div>`;
    favoritesGrid.parentElement.appendChild(reminder);
    document.getElementById("reminderToggle").checked = !!state.reminderEnabled;
    document.getElementById("reminderEmail1").value = state.reminderEmail1 || "";
    document.getElementById("reminderEmail2").value = state.reminderEmail2 || "";

    document.getElementById("reminderToggle").addEventListener("change", (event) => {
      state.reminderEnabled = event.target.checked;
      saveDraft();
    });
    ["reminderEmail1", "reminderEmail2"].forEach((id) => {
      document.getElementById(id).addEventListener("input", (event) => {
        state[id] = event.target.value;
        saveDraft();
      });
    });
  }

  renderSongEmbed();
  renderPlacePreview();
}

function setupFavoritePhotoControls() {
  const favorites = document.querySelectorAll(".favorite");
  FAVORITE_PHOTO_CARD_INDEXES.forEach((index) => {
    const card = favorites[index];
    if (!card) return;

    const control = document.createElement("div");
    control.className = "favorite-photo-control";
    control.dataset.favoriteIndex = String(index);
    control.innerHTML = `<label class="favorite-photo-picker"><span></span><input id="favoritePhotoInput${index}" type="file" accept="image/*"></label>`;
    const preview = document.createElement("div");
    preview.className = "favorite-photo-preview";
    card.append(control, preview);

    const input = control.querySelector("input");
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        showToast(state.language === "pt" ? translations.pt.photoFailed : translations.en.photoFailed);
        input.value = "";
        return;
      }

      let image = null;
      try {
        image = image || await compressImage(file, 1000, 0.78);
        state[`favorite_${index}_image`] = image;
        saveDraft();
        renderFavoritePhotos();
        const copy = state.language === "pt" ? translations.pt : translations.en;
        showToast(copy.photoAdded);
      } catch (error) {
        console.warn("Could not process favorite photo:", error);
        const copy = state.language === "pt" ? translations.pt : translations.en;
        showToast(copy.photoFailed);
      } finally {
        input.value = "";
      }
    });
  });

  renderFavoritePhotos();
}

function renderFavoritePhotos() {
  const favorites = document.querySelectorAll(".favorite");
  FAVORITE_PHOTO_CARD_INDEXES.forEach((index) => {
    const card = favorites[index];
    const preview = card?.querySelector(".favorite-photo-preview");
    if (!card || !preview) return;

    const image = state[`favorite_${index}_image`];
    const title = card.querySelector("h3")?.textContent || "";
    if (!image) {
      preview.innerHTML = "";
      return;
    }

    const text = translations[state.language === "pt" ? "pt" : "en"];
    preview.innerHTML = `<figure class="favorite-photo"><img src="${escapeHtml(image)}" alt="${escapeHtml(title)}"><button class="favorite-photo-delete" type="button" aria-label="${text.removePhoto}" title="${text.removePhoto}">×</button></figure>`;
    preview.querySelector(".favorite-photo-delete").addEventListener("click", () => {
      state[`favorite_${index}_image`] = "";
      saveDraft();
      renderFavoritePhotos();
    });
  });
}

function spotifyEmbedUrl(link) {
  if (link.includes("open.spotify.com/")) {
    const clean = link.split("?")[0].replace("open.spotify.com", "open.spotify.com/embed");
    return clean;
  }
  return "";
}

function renderSongEmbed() {
  const target = document.getElementById("songEmbed");
  if (!target) return;
  const link = state.songLink || "";
  let html = "";
  if (link.includes("open.spotify.com")) {
    html = `<iframe title="Spotify player" src="${escapeHtml(spotifyEmbedUrl(link))}" allow="encrypted-media" loading="lazy"></iframe>`;
  } else {
    const match = link.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]+)/);
    if (match) html = `<iframe title="YouTube player" src="https://www.youtube-nocookie.com/embed/${match[1]}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  }
  target.innerHTML = html;
}

function renderPlacePreview() {
  const input = document.getElementById("placeInput");
  const link = document.getElementById("placeLink");
  if (!input || !link) return;
  const value = state.placeLink || "";
  const href = value.includes("http") ? value : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(value)}`;
  link.href = href;
  link.textContent = value ? `📍 ${value}` : "";
  link.classList.toggle("visible", !!value);
}

function showToast(message) {
  let toast = document.querySelector(".app-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "app-toast";
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

function updateCounter() {
  const start = new Date(`${state.startDate || "2025-01-01"}T00:00:00`);
  const difference = Math.max(0, Date.now() - start.getTime());
  const totalSeconds = Math.floor(difference / 1000);
  const values = {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60
  };
  Object.entries(values).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = id === "days" ? value : String(value).padStart(2, "0");
  });
}

function openSite() {
  const opening = document.getElementById("opening");
  const envelope = document.getElementById("envelope");
  const site = document.getElementById("site");
  if (!opening || !site) return;
  if (envelope) envelope.classList.add("open");
  setTimeout(() => {
    opening.classList.add("closed");
    site.classList.add("show");
  }, 850);
}

window.openSite = openSite;

function init() {
  localStorage.removeItem("draft_page");
  localStorage.removeItem("published_page");
  localStorage.removeItem("isPaid");
  localStorage.removeItem("couple_memories_v3");
  setPaid(false);
  applyDefaultsForMode();
  bindCoreEditableElements();
  bindFloatingNote();
  createEditorChrome();
  setupFavoritesControls();
  setupFavoritePhotoControls();
  setupExistingUploads();
  setupModal();
  setupHearts();
  renderGallery();
  applyLanguage();
  updatePrintAccess();
  document.getElementById("printKeepsakeButton").addEventListener("click", printKeepsake);
  updateAccountButton();
  let previousScrollY = window.scrollY;
  window.addEventListener("scroll", () => {
    const currentScrollY = window.scrollY;
    if (paidSession) {
      if (currentScrollY < previousScrollY && currentScrollY <= 80) {
        document.body.classList.add("toolbar-visible");
      } else if (currentScrollY > 80 || currentScrollY >= previousScrollY) {
        document.body.classList.remove("toolbar-visible");
      }
    }
    previousScrollY = currentScrollY;
  }, { passive: true });
  updateCounter();
  setInterval(updateCounter, 1000);
  checkPaymentCallback();

  const pendingReference = localStorage.getItem("pendingPaymentReference") || null;
  const callbackReference = new URLSearchParams(location.search).get("reference")
    || new URLSearchParams(location.search).get("tx_ref")
    || new URLSearchParams(location.search).get("payment_id");

  if (callbackReference && !isPaid()) {
    startAutomaticPaymentVerification(callbackReference);
  } else if (pendingReference && !isPaid()) {
    const startedAt = Number(localStorage.getItem(PENDING_STARTED_KEY) || 0);
    const isRecent = startedAt > 0 && Date.now() - startedAt < 6 * 60 * 60 * 1000;
    if (isRecent) startAutomaticPaymentVerification(pendingReference);
    else {
      localStorage.removeItem("pendingPaymentReference");
      localStorage.removeItem(PENDING_STARTED_KEY);
    }
  }

  if (!pendingReference && !callbackReference) {
    localStorage.removeItem("pendingPaymentReference");
    hidePaymentStatus();
  }
}

function setupExistingUploads() {
  const input = document.getElementById("photoInput");
  if (!input) return;
  input.addEventListener("change", async (event) => {
    const files = Array.from(event.target.files || []);
    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;
      try {
        const image = await compressImage(file);
        state.memories.push({ image, caption: "", date: new Date().toISOString().slice(0, 10) });
        saveDraft();
      } catch (_) { showToast("Could not process an image."); }
    }
    event.target.value = "";
    renderGallery();
  });
}

function setupModal() {
  const close = document.getElementById("modalClose");
  const modal = document.getElementById("modal");
  if (close) close.addEventListener("click", closeModal);
  if (modal) modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });
}

function setupHearts() {
  document.addEventListener("dblclick", (event) => {
    if (event.target.closest(".caption, [contenteditable='true'], input")) return;
    const heart = document.createElement("div");
    heart.className = "heart";
    heart.textContent = "♥";
    heart.style.left = `${event.clientX}px`;
    heart.style.top = `${event.clientY}px`;
    heart.style.fontSize = `${15 + Math.random() * 15}px`;
    document.body.appendChild(heart);
    setTimeout(() => heart.remove(), 4000);
  });
}

init();
