import type { AppLocale } from "@/lib/database.types";

export type Locale = AppLocale;

export function normalizeLocale(input: string | null | undefined): Locale | null {
  if (!input) return null;
  const lower = input.trim().toLowerCase();
  if (lower === "en" || lower.startsWith("en-")) return "en";
  if (lower === "es" || lower.startsWith("es-")) return "es";
  return null;
}

export interface TranslationDictionary {
  brand: {
    name: string;
    tagline: string;
  };
  langToggle: {
    ariaLabel: string;
  };
  share: {
    buttonLabel: string;
    shortLabel: string;
    shareTitle: string;
    shareText: string;
    sharedFeedback: string;
    copiedFeedback: string;
    errorFeedback: string;
    ariaLabel: string;
  };
  landing: {
    heroBadge: string;
    heroHeadline: string;
    heroSubheadline: string;
    ctaStartSession: string;
    ctaCreating: string;
    ctaHint: string;
    videoTitle: string;
    videoAudioNote: string;
    ccLabel: string;
    ccOff: string;
    ccEs: string;
    ccEn: string;
    howItWorksTitle: string;
    howItWorksSubtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    setupTip: string;
    faqTitle: string;
    faq1Q: string;
    faq1A: string;
    faq2Q: string;
    faq2A: string;
    faq3Q: string;
    faq3A: string;
    footerYoutubeNotice: string;
    footerYoutubeTerms: string;
    rateLimitFallback: string;
    createErrorFallback: string;
  };
  host: {
    backHome: string;
    backDashboard: string;
    queueButton: string;
    showQueueTitle: string;
    hideQueueTitle: string;
    qrButton: string;
    showQrTitle: string;
    hideQrTitle: string;
    expandVideo: string;
    expandVideoTitle: string;
    showPanels: string;
    showPanelsTitle: string;
    fullscreenEnter: string;
    fullscreenExit: string;
    fullscreenEnterTitle: string;
    fullscreenExitTitle: string;
    fullscreenUnsupported: string;
    fullscreenFailed: string;
    tvModeButton: string;
    tvModeEnterTitle: string;
    tvModeExitButton: string;
    tvModeExitTitle: string;
    tvModeScanLabel: string;
    tvModeCodeLabel: string;
    tvModeQueueTitle: string;
    tvModeMoreInQueue: string;
    tvModeControlsAria: string;
    tvModeRemoteHint: string;
    live: string;
    connecting: string;
    sessionEndedBadge: string;
    sessionEndedTitle: string;
    sessionEndedDescription: string;
    startNewSession: string;
    queueAriaLabel: string;
    queueHeading: string;
    shuffleTitle: string;
    shuffleAriaLabel: string;
    addButton: string;
    nowPlayingLabel: string;
    noSongPlaying: string;
    upNextHeading: string;
    emptyQueueBefore: string;
    emptyQueueAction: string;
    moveUpTitle: string;
    moveDownTitle: string;
    playNowTitle: string;
    removeTitle: string;
    historyHeading: string;
    historyEmpty: string;
    statusSkipped: string;
    statusPlayed: string;
    qrPanelAriaLabel: string;
    inQueueCount: string;
    searchAndAddButton: string;
    closeSessionButton: string;
    closingSession: string;
    closeSessionConfirm: string;
    sessionClosedToast: string;
    closeSessionError: string;
    singingNowBadge: string;
    standbyBadge: string;
    standbyHint: string;
    nextUpNeonLabel: string;
    nextUpEmptyLabel: string;
    nextUpEmptyPrompt: string;
    nextUpEmptyHint: string;
    pauseButton: string;
    resumeButton: string;
    nextButton: string;
    videoOnlyButton: string;
    searchModalTitle: string;
    closeSearchAriaLabel: string;
    whoIsSingingLabel: string;
    hostPlaceholder: string;
    guestFallback: string;
    hostFallback: string;
    defaultSessionName: string;
    toastAdvanceError: string;
    toastAdvanceNetworkError: string;
    toastVideoError: string;
    toastUpdateQueueError: string;
    toastUpdateQueueNetworkError: string;
    toastAddSongSuccess: string;
    toastAddSongError: string;
    toastAddSongNetworkError: string;
    toastShuffleSuccess: string;
    toastShuffleError: string;
    toastShuffleNetworkError: string;
    closeToastAriaLabel: string;
    unauthorizedTitle: string;
    unauthorizedBody: string;
    unauthorizedGuestCta: string;
    expiresInLabel: string;
    nowSingingOverlayLabel: string;
  };
  player: {
    loadingYoutube: string;
    readyTitle: string;
    readyBefore: string;
    readyAction: string;
    readyAfter: string;
    tapForAudio: string;
  };
  qrCard: {
    altPrefix: string;
    scanPrompt: string;
    copyLink: string;
    copied: string;
    copyError: string;
    regenerateQr: string;
    regenerateError: string;
    regenerateNetworkError: string;
    downloadPng: string;
  };
  search: {
    placeholder: string;
    searchButton: string;
    filterArtistAria: string;
    allArtists: string;
    filterGenreAria: string;
    allGenres: string;
    youtubeFoundNotice: string;
    searching: string;
    noResultsTitle: string;
    noResultsHint: string;
    addTitle: string;
    verifying: string;
    addedBadge: string;
    requestButton: string;
    searchError: string;
    networkError: string;
  };
  guest: {
    notFoundTitle: string;
    notFoundBefore: string;
    notFoundAfter: string;
    endedTitle: string;
    endedBody: string;
    live: string;
    connecting: string;
    nameLabel: string;
    namePlaceholder: string;
    nameRequiredHint: string;
    nameRequiredAlert: string;
    avatarLabel: string;
    avatarAutoHint: string;
    avatarRandomButton: string;
    nowPlayingLabel: string;
    tabRequestSong: string;
    tabLiveQueue: string;
    searchSectionAria: string;
    queueSectionAria: string;
    yourTurnBadge: string;
    noSongYet: string;
    waitingHeading: string;
    emptyQueue: string;
    yoursBadge: string;
    addedConfirmation: string;
    addErrorFallback: string;
    networkError: string;
    guestFallback: string;
  };
  dashboard: {
    greeting: string;
    adminSubtitle: string;
    hostSubtitle: string;
    manageUsersButton: string;
    newSessionTitle: string;
    newSessionSubtitle: string;
    sessionNameLabel: string;
    sessionNamePlaceholder: string;
    createButton: string;
    creatingButton: string;
    nameRequiredError: string;
    createErrorFallback: string;
    createConnectionError: string;
    createdSuccess: string;
    qrErrorFallback: string;
    qrConnectionError: string;
    closeErrorFallback: string;
    closeConnectionError: string;
    closedSuccess: string;
    copyError: string;
    activeHeading: string;
    noActiveTitle: string;
    noActiveBefore: string;
    noActiveAfter: string;
    activeBadge: string;
    publicBadge: string;
    createdOn: string;
    songInQueueSingular: string;
    songInQueuePlural: string;
    unknownLocation: string;
    unknownDevice: string;
    copied: string;
    copy: string;
    tvScreen: string;
    remoteControl: string;
    remoteControlTitle: string;
    qrButton: string;
    closeButton: string;
    confirmClosePrompt: string;
    confirmCloseButton: string;
    cancelButton: string;
    closingButton: string;
    closedHeading: string;
    codePrefix: string;
    closedOn: string;
    closedBadge: string;
    closeModalAria: string;
    goToHostScreen: string;
  };
  apiErrors: {
    rateLimitSessions: string;
    sessionExpired: string;
    sessionEnded: string;
    sessionNotFound: string;
    queueFull: string;
    guestsFull: string;
    unauthorizedHost: string;
  };
}

export const DICTIONARY: Record<Locale, TranslationDictionary> = {
  es: {
    brand: {
      name: "Karaoke en Casa",
      tagline: "Fiesta en vivo",
    },
    langToggle: {
      ariaLabel: "Cambiar idioma",
    },
    share: {
      buttonLabel: "Compartir sesión",
      shortLabel: "Compartir",
      shareTitle: "Karaoke en Casa · {name}",
      shareText: "¡Únete al karaoke y pide tu canción! Código: {code}",
      sharedFeedback: "¡Sesión compartida!",
      copiedFeedback: "¡Enlace copiado!",
      errorFeedback: "No se pudo compartir ni copiar el enlace.",
      ariaLabel: "Compartir enlace de invitado de la sesión",
    },
    landing: {
      heroBadge: "Gratis · Sin registro · En tu navegador",
      heroHeadline: "El karaoke de tu fiesta, sin descargar nada",
      heroSubheadline:
        "Abre el escenario en tu TV o compu y deja que tus invitados pidan canciones desde su teléfono escaneando un código QR.",
      ctaStartSession: "Generar sesión",
      ctaCreating: "Creando tu fiesta...",
      ctaHint: "Un clic y listo · Sin cuenta ni tarjetas · Dura 12 horas",
      videoTitle: "Cómo funciona Karaoke en Casa",
      videoAudioNote: "Audio en español · Subtítulos ES / EN disponibles",
      ccLabel: "CC",
      ccOff: "Off",
      ccEs: "ES",
      ccEn: "EN",
      howItWorksTitle: "Cómo funciona",
      howItWorksSubtitle: "Listo para cantar en menos de un minuto.",
      step1Title: "1. Abre la pantalla principal",
      step1Desc:
        "Abre la app en tu TV o en una compu conectada al TV por HDMI y genera tu sesión.",
      step2Title: "2. Muestra el QR en la TV",
      step2Desc:
        "Tu sesión aparece al instante con un código QR grande listo para escanear desde el sofá.",
      step3Title: "3. Pidan desde su teléfono",
      step3Desc:
        "Tus invitados piden canciones desde su teléfono (el teléfono es para pedir; la TV/compu es la pantalla del karaoke).",
      setupTip:
        "Tip: lo más fácil es abrir la app en la TV o en una computadora conectada por HDMI; los teléfonos quedan para pedir canciones.",
      faqTitle: "Preguntas frecuentes",
      faq1Q: "¿Necesito descargar una app?",
      faq1A:
        "No. Funciona directo en el navegador de tu TV, computadora o teléfono.",
      faq2Q: "¿Cuesta algo?",
      faq2A: "Por ahora es gratis. Ábrela y pruébala con tus amigos.",
      faq3Q: "¿Qué canciones hay?",
      faq3A:
        "Todo el catálogo de karaoke de YouTube, verificado y listo para cantar.",
      footerYoutubeNotice: "Videos provistos gratis por YouTube.",
      footerYoutubeTerms: "Términos de servicio de YouTube",
      rateLimitFallback:
        "Has creado demasiadas sesiones en la última hora (máximo 5). Espera un momento e intenta de nuevo.",
      createErrorFallback: "No se pudo crear la sesión. Intenta de nuevo.",
    },
    host: {
      backHome: "Inicio",
      backDashboard: "Dashboard",
      queueButton: "Cola ({count})",
      showQueueTitle: "Mostrar cola",
      hideQueueTitle: "Recoger cola",
      qrButton: "QR",
      showQrTitle: "Mostrar QR",
      hideQrTitle: "Recoger QR",
      expandVideo: "Ampliar video",
      expandVideoTitle: "Recoger ambos paneles para ampliar el video",
      showPanels: "Mostrar paneles",
      showPanelsTitle: "Mostrar cola y QR",
      fullscreenEnter: "Pantalla completa",
      fullscreenExit: "Salir pantalla completa",
      fullscreenEnterTitle:
        "Ampliar app completa en la pantalla (oculta barra del navegador)",
      fullscreenExitTitle:
        "Salir de pantalla completa (mostrar barra del navegador)",
      fullscreenUnsupported:
        "Este navegador no permite activar pantalla completa automáticamente.",
      fullscreenFailed:
        "No se pudo cambiar a pantalla completa en este navegador.",
      tvModeButton: "Modo TV",
      tvModeEnterTitle:
        "Activar Modo TV para pantalla grande y control remoto (T)",
      tvModeExitButton: "Salir del Modo TV",
      tvModeExitTitle: "Salir del Modo TV (Esc / Atrás / T)",
      tvModeScanLabel: "Escanea y pide",
      tvModeCodeLabel: "Código",
      tvModeQueueTitle: "En cola ({count})",
      tvModeMoreInQueue: "+{count} más en cola",
      tvModeControlsAria: "Controles de Modo TV",
      tvModeRemoteHint: "Flechas + Enter · Esc para salir",
      live: "En vivo",
      connecting: "Conectando...",
      sessionEndedBadge: "Sesión terminada",
      sessionEndedTitle: "Sesión terminada",
      sessionEndedDescription:
        "Esta sesión ya cerró o cumplió su límite de 12 horas. Ya no se pueden agregar canciones ni unir nuevos invitados.",
      startNewSession: "Generar nueva sesión",
      queueAriaLabel: "Cola de canciones",
      queueHeading: "Cola ({count})",
      shuffleTitle: "Mezclar turnos al azar (sin repetir cantante seguido)",
      shuffleAriaLabel: "Mezclar cola por turnos justos",
      addButton: "Agregar",
      nowPlayingLabel: "Ahora suena",
      noSongPlaying: "Sin canción en reproducción",
      upNextHeading: "Siguientes ({count})",
      emptyQueueBefore: "La fila está vacía. Pide una canción desde el QR o pulsa ",
      emptyQueueAction: "+ Agregar",
      moveUpTitle: "Subir en la cola",
      moveDownTitle: "Bajar en la cola",
      playNowTitle: "Reproducir ahora",
      removeTitle: "Eliminar de la cola",
      historyHeading: "Ya sonaron ({count})",
      historyEmpty: "Todavía no ha terminado ninguna canción.",
      statusSkipped: "Saltada",
      statusPlayed: "Sonó",
      qrPanelAriaLabel: "Panel de sesión y código QR",
      inQueueCount: "{count} en cola",
      searchAndAddButton: "Buscar y agregar canción",
      closeSessionButton: "Cerrar sesión",
      closingSession: "Cerrando...",
      closeSessionConfirm:
        '¿Cerrar la sesión "{name}"? Los invitados verán "Sesión terminada" y ya no podrán agregar canciones.',
      sessionClosedToast: "Sesión cerrada correctamente.",
      closeSessionError: "No se pudo cerrar la sesión.",
      singingNowBadge: "Cantando ahora",
      standbyBadge: "En espera",
      standbyHint: "Agrega canciones desde el QR para iniciar el espectáculo.",
      nextUpNeonLabel: "¡Prepárate! Siguiente en cantar",
      nextUpEmptyLabel: "Siguiente turno libre",
      nextUpEmptyPrompt: "¿Quién se anima a cantar después?",
      nextUpEmptyHint: "Escanea el QR para pedir tu canción",
      pauseButton: "Pausar",
      resumeButton: "Reanudar",
      nextButton: "Siguiente",
      videoOnlyButton: "Solo video",
      searchModalTitle: "Agregar canción a la cola",
      closeSearchAriaLabel: "Cerrar buscador",
      whoIsSingingLabel: "¿Quién canta?",
      hostPlaceholder: "Anfitrión",
      guestFallback: "Invitado",
      hostFallback: "Anfitrión",
      defaultSessionName: "Fiesta Karaoke",
      toastAdvanceError: "No se pudo avanzar la cola.",
      toastAdvanceNetworkError: "Error de conexión al avanzar la cola.",
      toastVideoError:
        "El video falló en el reproductor (código {code}). Saltando automáticamente...",
      toastUpdateQueueError: "No se pudo actualizar la cola.",
      toastUpdateQueueNetworkError: "Error de conexión al modificar la cola.",
      toastAddSongSuccess: '"{title}" agregada a la cola (#{pos}).',
      toastAddSongError: "No se pudo agregar la canción.",
      toastAddSongNetworkError: "Error de conexión al agregar la canción.",
      toastShuffleSuccess: "Cola mezclada por turnos justos.",
      toastShuffleError: "No se pudo mezclar la cola.",
      toastShuffleNetworkError: "Error de conexión al mezclar la cola.",
      closeToastAriaLabel: "Cerrar aviso",
      unauthorizedTitle: "Pantalla reservada para el anfitrión",
      unauthorizedBody:
        "Esta sesión fue abierta desde otro navegador. Si eres invitado, entra desde la vista para pedir canciones.",
      unauthorizedGuestCta: "Ir a pedir canciones",
      expiresInLabel: "Activa hasta 12 h",
      nowSingingOverlayLabel: "Cantando ahora",
    },
    player: {
      loadingYoutube: "Cargando reproductor de YouTube...",
      readyTitle: "¡Listos para cantar!",
      readyBefore: "Escanea el código QR con tu celular o pulsa ",
      readyAction: "+ Agregar",
      readyAfter: " para encender el escenario.",
      tapForAudio: "Toca aquí para iniciar el audio",
    },
    qrCard: {
      altPrefix: "Código QR para la sesión",
      scanPrompt: "Escanea para pedir tu canción",
      copyLink: "Copiar enlace",
      copied: "¡Copiado!",
      copyError: "No se pudo copiar el enlace automáticamente.",
      regenerateQr: "Regenerar QR",
      regenerateError: "No se pudo regenerar el QR.",
      regenerateNetworkError: "Error de conexión al regenerar el QR.",
      downloadPng: "PNG",
    },
    search: {
      placeholder: "Busca canción o artista...",
      searchButton: "Buscar",
      filterArtistAria: "Filtrar por artista",
      allArtists: "Todos los artistas",
      filterGenreAria: "Filtrar por género",
      allGenres: "Todos los géneros",
      youtubeFoundNotice:
        "Se encontraron nuevas canciones desde YouTube y se guardaron en el catálogo.",
      searching: "Buscando canciones...",
      noResultsTitle: "No encontramos resultados",
      noResultsHint:
        "Escribe el nombre de una canción o artista arriba y pulsa Buscar.",
      addTitle: "Agregar a la cola",
      verifying: "Verificando...",
      addedBadge: "¡Lista!",
      requestButton: "Pedir",
      searchError: "No se pudo buscar en el catálogo.",
      networkError: "Error de conexión al buscar canciones.",
    },
    guest: {
      notFoundTitle: "Sesión no encontrada",
      notFoundBefore: "El código ",
      notFoundAfter:
        " no existe o el enlace es incorrecto. Pídele al anfitrión que te muestre el QR nuevamente.",
      endedTitle: "Sesión terminada",
      endedBody:
        "Gracias por cantar. Esta sesión ya cerró o cumplió su límite de 12 horas y no se pueden agregar más canciones.",
      live: "En vivo",
      connecting: "Conectando...",
      nameLabel: "Tu nombre para la fila *",
      namePlaceholder: "Ej. Carlos, Ana...",
      nameRequiredHint: "Escribe tu nombre para poder pedir canciones.",
      nameRequiredAlert: "Escribe tu nombre arriba antes de agregar una canción.",
      avatarLabel: "Elige tu avatar (opcional)",
      avatarAutoHint: "Si no eliges uno, te asignamos uno automáticamente.",
      avatarRandomButton: "Aleatorio",
      nowPlayingLabel: "Ahora suena",
      tabRequestSong: "Pedir canción",
      tabLiveQueue: "Cola en vivo ({count})",
      searchSectionAria: "Buscador de canciones",
      queueSectionAria: "Cola de reproducción",
      yourTurnBadge: "¡Te toca!",
      noSongYet: "Aún no suena ninguna canción.",
      waitingHeading: "En espera ({count})",
      emptyQueue: "No hay canciones en espera. ¡Sé el primero en pedir una!",
      yoursBadge: "Tuya",
      addedConfirmation: "¡Agregada! Eres el #{pos} en la fila",
      addErrorFallback: "No se pudo agregar la canción a la cola.",
      networkError: "Error de conexión. Intenta de nuevo.",
      guestFallback: "Invitado",
    },
    dashboard: {
      greeting: "Hola, {name}",
      adminSubtitle:
        "Vista de administrador: ves todas las sesiones activas (públicas y propias), su ubicación aproximada y puedes cerrar cualquiera.",
      hostSubtitle:
        "Administra tus fiestas de karaoke, playlists guardadas y comparte el QR con tus invitados.",
      manageUsersButton: "Administrar usuarios",
      newSessionTitle: "Nueva sesión de karaoke",
      newSessionSubtitle:
        "Crea una fiesta y obtén al instante el código QR y el enlace público para tus invitados.",
      sessionNameLabel: "Nombre de la sesión",
      sessionNamePlaceholder: "Ej. Cumpleaños de mamá, Noche de karaoke...",
      createButton: "Nueva sesión",
      creatingButton: "Creando...",
      nameRequiredError: "Escribe un nombre para tu fiesta o sesión.",
      createErrorFallback: "No se pudo crear la sesión.",
      createConnectionError: "Error de conexión al crear la sesión.",
      createdSuccess: 'Sesión "{name}" creada con código {code}.',
      qrErrorFallback: "No se pudo generar el código QR.",
      qrConnectionError: "Error de conexión al generar el código QR.",
      closeErrorFallback: "No se pudo cerrar la sesión.",
      closeConnectionError: "Error de conexión al cerrar la sesión.",
      closedSuccess: 'La sesión "{name}" fue cerrada.',
      copyError: "No se pudo copiar el enlace al portapapeles.",
      activeHeading: "Sesiones activas ({count})",
      noActiveTitle: "No hay ninguna fiesta activa en este momento",
      noActiveBefore: "Escribe un nombre arriba y pulsa",
      noActiveAfter: "para generar tu código QR.",
      activeBadge: "Activa",
      publicBadge: "Pública",
      createdOn: "Creada el {date}",
      songInQueueSingular: "canción en cola",
      songInQueuePlural: "canciones en cola",
      unknownLocation: "Ubicación desconocida",
      unknownDevice: "Dispositivo desconocido",
      copied: "Copiado",
      copy: "Copiar",
      tvScreen: "Pantalla TV",
      remoteControl: "Control",
      remoteControlTitle: "Controlar la TV desde tu celular",
      qrButton: "QR",
      closeButton: "Cerrar",
      confirmClosePrompt: "¿Cerrar sesión?",
      confirmCloseButton: "Confirmar",
      cancelButton: "Cancelar",
      closingButton: "Cerrando...",
      closedHeading: "Sesiones finalizadas ({count})",
      codePrefix: "Código",
      closedOn: "Cerrada el {date}",
      closedBadge: "Cerrada",
      closeModalAria: "Cerrar ventana",
      goToHostScreen: "Ir a la pantalla del anfitrión",
    },
    apiErrors: {
      rateLimitSessions:
        "Límite alcanzado: puedes crear máximo 5 sesiones por hora desde esta red. Intenta de nuevo más tarde.",
      sessionExpired: "Esta sesión terminó (límite de 12 horas alcanzado).",
      sessionEnded: "Esta sesión terminó.",
      sessionNotFound: "Sesión no encontrada.",
      queueFull:
        "La cola alcanzó el límite máximo de 100 canciones para esta sesión.",
      guestsFull:
        "Esta sesión alcanzó el límite máximo de 50 invitados distintos.",
      unauthorizedHost:
        "Solo el anfitrión que creó esta sesión puede realizar esta acción.",
    },
  },
  en: {
    brand: {
      name: "Karaoke at Home",
      tagline: "Live party",
    },
    langToggle: {
      ariaLabel: "Switch language",
    },
    share: {
      buttonLabel: "Share session",
      shortLabel: "Share",
      shareTitle: "Karaoke at Home · {name}",
      shareText: "Join the karaoke party and request your song! Code: {code}",
      sharedFeedback: "Session shared!",
      copiedFeedback: "Link copied!",
      errorFeedback: "Could not share or copy the link.",
      ariaLabel: "Share guest session link",
    },
    landing: {
      heroBadge: "Free · No sign-up · Right in your browser",
      heroHeadline: "Your party karaoke, nothing to download",
      heroSubheadline:
        "Open the stage on your TV or laptop and let guests request songs from their phones by scanning a QR code.",
      ctaStartSession: "Start a session",
      ctaCreating: "Starting your party...",
      ctaHint: "One click and go · No account needed · Active for 12 hours",
      videoTitle: "How Karaoke at Home works",
      videoAudioNote: "Audio in Spanish · ES / EN captions available",
      ccLabel: "CC",
      ccOff: "Off",
      ccEs: "ES",
      ccEn: "EN",
      howItWorksTitle: "How it works",
      howItWorksSubtitle: "Ready to sing in under a minute.",
      step1Title: "1. Open the main screen",
      step1Desc:
        "Open the app on your TV or a computer connected to your TV via HDMI and start your session.",
      step2Title: "2. Show the QR on your TV",
      step2Desc:
        "Your session launches right away with a large QR code ready to scan from the couch.",
      step3Title: "3. Guests request from their phones",
      step3Desc:
        "Your guests request songs from their phones (phones are for requesting; your TV/computer is the karaoke screen).",
      setupTip:
        "Tip: the easiest setup is opening the app on your TV or a computer connected via HDMI; phones stay for requesting songs.",
      faqTitle: "Frequently asked questions",
      faq1Q: "Do I need to download an app?",
      faq1A:
        "No. It runs directly in the browser on your TV, computer, or phone.",
      faq2Q: "Does it cost anything?",
      faq2A: "Free for now. Open it up and try it with your friends.",
      faq3Q: "What songs are available?",
      faq3A:
        "The entire YouTube karaoke catalog, verified and ready to sing.",
      footerYoutubeNotice: "Videos provided free by YouTube.",
      footerYoutubeTerms: "YouTube Terms of Service",
      rateLimitFallback:
        "You have created too many sessions in the last hour (max 5). Please wait a bit and try again.",
      createErrorFallback: "Could not start the session. Please try again.",
    },
    host: {
      backHome: "Home",
      backDashboard: "Dashboard",
      queueButton: "Queue ({count})",
      showQueueTitle: "Show queue",
      hideQueueTitle: "Hide queue",
      qrButton: "QR",
      showQrTitle: "Show QR",
      hideQrTitle: "Hide QR",
      expandVideo: "Expand video",
      expandVideoTitle: "Collapse both panels to expand the video",
      showPanels: "Show panels",
      showPanelsTitle: "Show queue and QR",
      fullscreenEnter: "Fullscreen",
      fullscreenExit: "Exit fullscreen",
      fullscreenEnterTitle:
        "Expand the full app to fullscreen (hides browser address bar)",
      fullscreenExitTitle:
        "Exit fullscreen (show browser address bar)",
      fullscreenUnsupported:
        "This browser does not support automatic fullscreen mode.",
      fullscreenFailed: "Could not toggle fullscreen in this browser.",
      tvModeButton: "TV Mode",
      tvModeEnterTitle: "Switch to TV Mode for big screen & remote control (T)",
      tvModeExitButton: "Exit TV Mode",
      tvModeExitTitle: "Exit TV Mode (Esc / Back / T)",
      tvModeScanLabel: "Scan to sing",
      tvModeCodeLabel: "Code",
      tvModeQueueTitle: "Up next ({count})",
      tvModeMoreInQueue: "+{count} more in queue",
      tvModeControlsAria: "TV Mode controls",
      tvModeRemoteHint: "Arrows + Enter · Esc to exit",
      live: "Live",
      connecting: "Connecting...",
      sessionEndedBadge: "Session ended",
      sessionEndedTitle: "Session ended",
      sessionEndedDescription:
        "This session was closed or reached its 12-hour limit. No new guests or songs can be added.",
      startNewSession: "Start a new session",
      queueAriaLabel: "Song queue",
      queueHeading: "Queue ({count})",
      shuffleTitle: "Shuffle turns fairly (no back-to-back repeats)",
      shuffleAriaLabel: "Shuffle queue fairly",
      addButton: "Add",
      nowPlayingLabel: "Now playing",
      noSongPlaying: "No song playing",
      upNextHeading: "Up next ({count})",
      emptyQueueBefore: "The queue is empty. Scan the QR or press ",
      emptyQueueAction: "+ Add",
      moveUpTitle: "Move up in queue",
      moveDownTitle: "Move down in queue",
      playNowTitle: "Play now",
      removeTitle: "Remove from queue",
      historyHeading: "Played ({count})",
      historyEmpty: "No songs have finished yet.",
      statusSkipped: "Skipped",
      statusPlayed: "Played",
      qrPanelAriaLabel: "Session panel and QR code",
      inQueueCount: "{count} in queue",
      searchAndAddButton: "Search & add song",
      closeSessionButton: "End session",
      closingSession: "Ending...",
      closeSessionConfirm:
        'End session "{name}"? Guests will see "Session ended" and can no longer add songs.',
      sessionClosedToast: "Session ended.",
      closeSessionError: "Could not end the session.",
      singingNowBadge: "Now singing",
      standbyBadge: "Standing by",
      standbyHint: "Add songs from the QR code to start the show.",
      nextUpNeonLabel: "Get ready! Up next",
      nextUpEmptyLabel: "Next spot open",
      nextUpEmptyPrompt: "Who is singing next?",
      nextUpEmptyHint: "Scan the QR code to request your song",
      pauseButton: "Pause",
      resumeButton: "Resume",
      nextButton: "Next",
      videoOnlyButton: "Video only",
      searchModalTitle: "Add song to queue",
      closeSearchAriaLabel: "Close search",
      whoIsSingingLabel: "Who is singing?",
      hostPlaceholder: "Host",
      guestFallback: "Guest",
      hostFallback: "Host",
      defaultSessionName: "Karaoke Party",
      toastAdvanceError: "Could not advance the queue.",
      toastAdvanceNetworkError: "Connection error while advancing the queue.",
      toastVideoError:
        "Video playback failed (error {code}). Skipping automatically...",
      toastUpdateQueueError: "Could not update the queue.",
      toastUpdateQueueNetworkError: "Connection error while updating the queue.",
      toastAddSongSuccess: '"{title}" added to queue (#{pos}).',
      toastAddSongError: "Could not add the song.",
      toastAddSongNetworkError: "Connection error while adding the song.",
      toastShuffleSuccess: "Queue shuffled fairly.",
      toastShuffleError: "Could not shuffle the queue.",
      toastShuffleNetworkError: "Connection error while shuffling the queue.",
      closeToastAriaLabel: "Dismiss notice",
      unauthorizedTitle: "Host screen reserved for the creator",
      unauthorizedBody:
        "This session was started on another browser. If you are a guest, open the song request screen instead.",
      unauthorizedGuestCta: "Go to song requests",
      expiresInLabel: "Active up to 12h",
      nowSingingOverlayLabel: "Now singing",
    },
    player: {
      loadingYoutube: "Loading YouTube player...",
      readyTitle: "Ready to sing!",
      readyBefore: "Scan the QR code with your phone or press ",
      readyAction: "+ Add",
      readyAfter: " to kick off the show.",
      tapForAudio: "Tap here to start audio",
    },
    qrCard: {
      altPrefix: "QR code for session",
      scanPrompt: "Scan to request your song",
      copyLink: "Copy link",
      copied: "Copied!",
      copyError: "Could not copy the link automatically.",
      regenerateQr: "Regenerate QR",
      regenerateError: "Could not regenerate QR.",
      regenerateNetworkError: "Connection error while regenerating QR.",
      downloadPng: "PNG",
    },
    search: {
      placeholder: "Search song or artist...",
      searchButton: "Search",
      filterArtistAria: "Filter by artist",
      allArtists: "All artists",
      filterGenreAria: "Filter by genre",
      allGenres: "All genres",
      youtubeFoundNotice:
        "New songs were found on YouTube and added to the catalog.",
      searching: "Searching songs...",
      noResultsTitle: "No results found",
      noResultsHint:
        "Type a song title or artist above and press Search.",
      addTitle: "Add to queue",
      verifying: "Verifying...",
      addedBadge: "Added!",
      requestButton: "Request",
      searchError: "Could not search the catalog.",
      networkError: "Connection error while searching songs.",
    },
    guest: {
      notFoundTitle: "Session not found",
      notFoundBefore: "The code ",
      notFoundAfter:
        " does not exist or the link is invalid. Ask the host to show the QR code again.",
      endedTitle: "Session ended",
      endedBody:
        "Thanks for singing! This session has closed or reached its 12-hour limit and can no longer accept songs.",
      live: "Live",
      connecting: "Connecting...",
      nameLabel: "Your name for the queue *",
      namePlaceholder: "e.g. Alex, Sofia...",
      nameRequiredHint: "Enter your name to request songs.",
      nameRequiredAlert: "Enter your name above before requesting a song.",
      avatarLabel: "Pick your avatar (optional)",
      avatarAutoHint: "Skip this and we'll pick one for you automatically.",
      avatarRandomButton: "Random",
      nowPlayingLabel: "Now playing",
      tabRequestSong: "Request song",
      tabLiveQueue: "Live queue ({count})",
      searchSectionAria: "Song search",
      queueSectionAria: "Live song queue",
      yourTurnBadge: "You're up!",
      noSongYet: "No song playing yet.",
      waitingHeading: "Up next ({count})",
      emptyQueue: "No songs waiting yet. Be the first to request one!",
      yoursBadge: "Yours",
      addedConfirmation: "Added! You're #{pos} in line",
      addErrorFallback: "Could not add the song to the queue.",
      networkError: "Connection error. Please try again.",
      guestFallback: "Guest",
    },
    dashboard: {
      greeting: "Hi, {name}",
      adminSubtitle:
        "Admin view: see all active sessions (public and owned), approximate location and device, and close any session.",
      hostSubtitle:
        "Manage your karaoke parties, saved playlists, and share the QR code with your guests.",
      manageUsersButton: "Manage users",
      newSessionTitle: "New karaoke session",
      newSessionSubtitle:
        "Start a party and instantly get the QR code and public link for your guests.",
      sessionNameLabel: "Session name",
      sessionNamePlaceholder: "e.g. Mom's birthday, Friday karaoke night...",
      createButton: "New session",
      creatingButton: "Creating...",
      nameRequiredError: "Enter a name for your party or session.",
      createErrorFallback: "Could not create session.",
      createConnectionError: "Connection error while creating the session.",
      createdSuccess: 'Session "{name}" created with code {code}.',
      qrErrorFallback: "Could not generate QR code.",
      qrConnectionError: "Connection error while generating QR code.",
      closeErrorFallback: "Could not close session.",
      closeConnectionError: "Connection error while closing the session.",
      closedSuccess: 'Session "{name}" was closed.',
      copyError: "Could not copy link to clipboard.",
      activeHeading: "Active sessions ({count})",
      noActiveTitle: "No active parties right now",
      noActiveBefore: "Enter a name above and click",
      noActiveAfter: "to generate your QR code.",
      activeBadge: "Active",
      publicBadge: "Public",
      createdOn: "Created {date}",
      songInQueueSingular: "song in queue",
      songInQueuePlural: "songs in queue",
      unknownLocation: "Unknown location",
      unknownDevice: "Unknown device",
      copied: "Copied",
      copy: "Copy",
      tvScreen: "TV Screen",
      remoteControl: "Remote",
      remoteControlTitle: "Control the TV from your phone",
      qrButton: "QR",
      closeButton: "Close",
      confirmClosePrompt: "Close session?",
      confirmCloseButton: "Confirm",
      cancelButton: "Cancel",
      closingButton: "Closing...",
      closedHeading: "Ended sessions ({count})",
      codePrefix: "Code",
      closedOn: "Closed {date}",
      closedBadge: "Closed",
      closeModalAria: "Close dialog",
      goToHostScreen: "Go to host screen",
    },
    apiErrors: {
      rateLimitSessions:
        "Rate limit reached: you can create up to 5 sessions per hour from this network. Please try again later.",
      sessionExpired: "This session has ended (12-hour limit reached).",
      sessionEnded: "This session has ended.",
      sessionNotFound: "Session not found.",
      queueFull:
        "The queue has reached the maximum limit of 100 songs for this session.",
      guestsFull:
        "This session has reached the maximum limit of 50 unique guests.",
      unauthorizedHost:
        "Only the host who created this session can perform this action.",
    },
  },
};

export function formatMessage(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`
  );
}

/**
 * Helper para respuestas API bilingües (detecta Accept-Language o query ?lang=).
 */
export function resolveRequestLocale(
  request: Request,
  explicitLang?: unknown
): Locale {
  if (typeof explicitLang === "string") {
    const parsed = normalizeLocale(explicitLang);
    if (parsed) return parsed;
  }
  try {
    const url = new URL(request.url);
    const paramLang = normalizeLocale(url.searchParams.get("lang"));
    if (paramLang) return paramLang;
  } catch {
    // Ignorar URL relativa
  }
  const header = request.headers.get("accept-language") || "";
  const firstTag = header.split(",")[0]?.trim();
  if (firstTag && firstTag.toLowerCase().startsWith("en")) {
    return "en";
  }
  return "es";
}
