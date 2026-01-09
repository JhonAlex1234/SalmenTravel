// Al entrar al html cargar el viaje
document.addEventListener("DOMContentLoaded", cargarViaje);

// Clave en donde se guarda los viajes en el LocalStorage
const STORAGE_KEY = "viajes";

// Estado de la vista
const uiState = {
    travel: null,
    mode: "days",
    dayIndex: 0
};

// Función que carga el viaje seleccionado
function cargarViaje() {
    // Se lee el id del viaje seleccionado
    const id = localStorage.getItem("viajeSeleccionado");
    if (!id) return;    

    // Se busca el viaje con ese id en el LocalStorage
    const viajes = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const travel = viajes.find((v) => v.id === id);
    if (!travel) return;

    // Se guarda el viaje en el estado global de la pantalla
    uiState.travel = travel;

    // Mostramos los detalles del viaje

    // Mostramos el header del viaje
    showTravelHeader(travel);

    // Renderizamos la sección de la vista de días y actividades
    renderActivitiesSection();

    // Botones de editar y borrar viaje
    wireEditDeleteButtons(travel.id);

    // Conectar los EventListeners
    initActivityModalEvents();
}

// Cargamos el header con los datos del viaje
function showTravelHeader(travel) {
    // Colocamos la ciudad y país del destino
    document.querySelector(".tituloViaje").textContent =
        `Mi viaje a ${travel.destino} - ${capitalizar(travel.pais)}`;

    // Aquí pondremos la portada de viaje que ha seleccionado el usuario, en caso de no haber portada, ponemos nuestra mascota
    const img = document.querySelector(".flag-grande");
    img.src = travel.portada ? travel.portada : "../assets/images/SalmenTravelLogoNaranja.png";
    img.alt = `Portada de ${travel.destino}`;

    // Aquí colocamos las fechas dentro del contenedor en el formato de DÍA/MES/AÑO
    document.querySelector(".fechasViaje").textContent =
        `${formatDate(travel.fechaInicio)} - ${formatDate(travel.fechaFin)}`;

    document.querySelector(".ciudad").textContent = travel.destino;
}

// 
function renderActivitiesSection() {
    const container = document.getElementById("activitiesContent");
    if (!container || !uiState.travel) return;

    container.replaceChildren();

    if (uiState.mode === "days") {
        container.appendChild(buildDaysView(uiState.travel));
    } else {
        container.appendChild(buildDayDetailView(uiState.travel, uiState.dayIndex));
    }
}

/* VISTA 1: Cards de días */
function buildDaysView(travel) {
    const days = travel.dias || [];

    if (!days.length) {
        const p = document.createElement("p");
        p.className = "empty-text";
        p.textContent = "Este viaje aún no tiene días.";
        return p;
    }

    const wrapper = document.createElement("div");
    wrapper.className = "days-wrapper";

    const grid = document.createElement("div");
    grid.className = "days-grid";

    days.forEach((_, idx) => {
        const btn = document.createElement("button");
        btn.className = "day-card";
        btn.type = "button";
        btn.dataset.dayIndex = String(idx);

        const span = document.createElement("span");
        span.className = "day-card-title";
        span.textContent = `DÍA ${idx + 1}`;

        btn.appendChild(span);

        btn.addEventListener("click", () => {
            uiState.dayIndex = idx;
            uiState.mode = "day";
            renderActivitiesSection();
        });

        grid.appendChild(btn);
    });

    wrapper.appendChild(grid);
    return wrapper;
}

/* VISTA 2: Actividades del día */
function buildDayDetailView(travel, dayIndex) {
    const dayKey = (travel.dias || [])[dayIndex];
    const activitiesByDay = travel.actividades || {};
    const listData = activitiesByDay[dayKey] || [];

    const root = document.createElement("div");
    root.className = "day-detail";

    const inner = document.createElement("div");
    inner.className = "day-detail-inner row align-items-center g-2 g-md-3";

    // Flecha izq
    const prev = document.createElement("button");
    prev.className = "nav-arrow left col-auto";
    prev.type = "button";
    prev.dataset.nav = "prev";
    prev.setAttribute("aria-label", "Día anterior");
    prev.textContent = "‹";

    // Centro
    const center = document.createElement("div");
    center.className = "day-center col";

    const pill = document.createElement("div");
    pill.className = "day-title-pill";
    pill.textContent = `Actividades en el día ${dayIndex + 1}`;

    const listArea = document.createElement("div");
    listArea.className = "d-grid gap-3";

    const body = document.createElement("div");
    body.className = "day-panel-body";

    const ul = document.createElement("ul");
    ul.className = "list-group";

    if (!listData.length) {
        const p = document.createElement("p");
        p.className = "empty-text";
        p.textContent = "No hay actividades en este día.";
        ul.appendChild(p);
    } else {
        listData.forEach((a) => {
            const li = document.createElement("li");
            li.className = "list-group-item d-flex align-items-center justify-content-between gap-3";

            const name = document.createElement("span");
            name.className = "activity-name flex-grow-1";
            name.replaceChildren(linkifyToFragment(a.name || ""));
            name.addEventListener("click", (e) => {
                if (e.target.closest("a")) e.stopPropagation();
            });


            const time = document.createElement("span");
            time.className = "activity-time text-nowrap small opacity-75";
            time.textContent = (a.start && a.end) ? `${a.start} - ${a.end}` : "";

            const del = document.createElement("button");
            del.className = "activity-delete btn btn-link p-0";
            del.type = "button";
            del.dataset.id = a.id;
            del.title = "Eliminar";

            const img = document.createElement("img");
            img.src = "../assets/images/trash.png";
            img.alt = "Eliminar";
            del.appendChild(img);

            del.addEventListener("click", () => {
                const id = del.dataset.id;
                const dk = travel.dias[uiState.dayIndex];
                travel.actividades[dk] = (travel.actividades[dk] || []).filter((x) => x.id !== id);

                persistTravel(travel);
                renderActivitiesSection();
            });

            li.append(name, time, del);
            ul.appendChild(li);
        });
    }

    body.appendChild(ul);

    const addBtn = document.createElement("button");
    addBtn.className = "add-activity btn mx-auto d-inline-flex align-items-center gap-2";
    addBtn.type = "button";

    const plus = document.createElement("span");
    plus.className = "plus";
    plus.textContent = "+";

    addBtn.append(plus, document.createTextNode(" Añadir actividad"));
    addBtn.addEventListener("click", openActivityModal);

    listArea.append(body, addBtn);

    center.append(pill, listArea);

    // Flecha der
    const next = document.createElement("button");
    next.className = "nav-arrow right col-auto";
    next.type = "button";
    next.dataset.nav = "next";
    next.setAttribute("aria-label", "Día siguiente");
    next.textContent = "›";

    // Flechas: navegación
    [prev, next].forEach((btn) => {
        btn.addEventListener("click", () => {
            const dir = btn.dataset.nav;
            const max = (travel.dias || []).length - 1;

            if (dir === "prev") uiState.dayIndex = Math.max(0, uiState.dayIndex - 1);
            if (dir === "next") uiState.dayIndex = Math.min(max, uiState.dayIndex + 1);

            renderActivitiesSection();
        });
    });

    inner.append(prev, center, next);

    const back = document.createElement("button");
    back.className = "back-to-days";
    back.type = "button";
    back.textContent = "Volver a la lista de actividades";
    back.addEventListener("click", () => {
        uiState.mode = "days";
        renderActivitiesSection();
    });

    root.append(inner, back);
    return root;
}

/* Guardado + acciones */
function persistTravel(updatedTravel) {
    const viajes = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const idx = viajes.findIndex((v) => v.id === updatedTravel.id);
    if (idx === -1) return;
    viajes[idx] = updatedTravel;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(viajes));
    uiState.travel = updatedTravel;
}

function wireEditDeleteButtons(travelId) {
    const btnEdit = document.querySelector(".editar");
    const btnDelete = document.querySelector(".eliminar");

    btnEdit?.addEventListener("click", () => {
        window.location.href = "../viajes/modificarViaje.html";
    });


    btnDelete?.addEventListener("click", async () => {
        const ok = await uiConfirm("¿Seguro que quieres eliminar este viaje?", {
            title: "Eliminar viaje",
            type: "warning",
            okText: "Sí, eliminar",
            cancelText: "Cancelar"
        });

        if (!ok) return;

        const viajes = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        const filtered = viajes.filter((v) => v.id !== travelId);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));

        localStorage.removeItem("viajeSeleccionado");
        window.location.href = "../viajes.html";
    });
}

function normalizeUrl(url) {
    const u = String(url || "").trim();
    if (!u) return null;

    if (/^https?:\/\//i.test(u)) return u;
    if (/^www\./i.test(u)) return "https://" + u;

    // dominio.tld o dominio.tld/ruta
    if (/^[\w-]+\.[\w.-]+(\/[^\s]*)?$/i.test(u)) return "https://" + u;

    return null;
}

function linkifyToFragment(text) {
    const frag = document.createDocumentFragment();
    const str = String(text || "");

    // Detecta: https://..., http://..., www...., dominio.tld/...
    const urlRegex = /((https?:\/\/|www\.)[^\s]+|[\w-]+\.[\w.-]+(\/[^\s]*)?)/gi;

    let lastIndex = 0;
    let match;

    while ((match = urlRegex.exec(str)) !== null) {
        const start = match.index;
        const raw = match[0];

        if (start > lastIndex) {
            frag.appendChild(document.createTextNode(str.slice(lastIndex, start)));
        }

        const href = normalizeUrl(raw);

        if (href) {
            const a = document.createElement("a");
            a.href = href;
            a.textContent = raw;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            a.className = "activity-link";

            frag.appendChild(a);
        } else {
            frag.appendChild(document.createTextNode(raw));
        }

        lastIndex = start + raw.length;
    }

    if (lastIndex < str.length) {
        frag.appendChild(document.createTextNode(str.slice(lastIndex)));
    }

    return frag;
}

/* Utils */
function formatDate(date) {
    return new Date(date).toLocaleDateString("es-ES");
}

function capitalizar(texto) {
    if (!texto) return "";
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/* Modal */
let modalDayKey = null;

function openActivityModal() {
    const overlay = document.getElementById("activityModal");
    if (!overlay) return;

    const travel = uiState.travel;
    const dayKey = travel.dias[uiState.dayIndex];
    modalDayKey = dayKey;

    document.getElementById("modalActivityName").value = "";
    document.getElementById("modalHoraInicio").value = "";
    document.getElementById("modalHoraFin").value = "";

    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden", "false");

    setTimeout(() => document.getElementById("modalActivityName").focus(), 0);
    overlay.addEventListener("click", onOverlayClickOnce);
}

function closeActivityModal() {
    const overlay = document.getElementById("activityModal");
    if (!overlay) return;

    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");

    overlay.removeEventListener("click", onOverlayClickOnce);
    modalDayKey = null;
}

function onOverlayClickOnce(e) {
    if (e.target.id === "activityModal") closeActivityModal();
}

function initActivityModalEvents() {
    const overlay = document.getElementById("activityModal");
    if (!overlay) return;

    const btnCancel = document.getElementById("modalCancel");
    const btnSave = document.getElementById("modalSave");

    btnCancel.addEventListener("click", closeActivityModal);

    btnSave.addEventListener("click", async () => {
        const name = document.getElementById("modalActivityName").value.trim();
        const start = document.getElementById("modalHoraInicio").value;
        const end = document.getElementById("modalHoraFin").value;

        if (!name) {
            await uiAlert("Escribe el nombre de la actividad.", {
                title: "Campo obligatorio",
                type: "warning"
            });
            return;
        }

        if (start && end && start >= end) {
            await uiAlert("La hora final debe ser posterior a la de inicio.", {
                title: "Horas inválidas",
                type: "warning"
            });
            return;
        }

        const travel = uiState.travel;
        if (!travel.actividades) travel.actividades = {};
        if (!travel.actividades[modalDayKey]) travel.actividades[modalDayKey] = [];

        travel.actividades[modalDayKey].push({
            id: crypto.randomUUID?.() || String(Date.now() + Math.random()),
            name,
            start,
            end
        });

        persistTravel(travel);
        closeActivityModal();
        renderActivitiesSection();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            const isOpen = !document.getElementById("activityModal")?.classList.contains("hidden");
            if (isOpen) closeActivityModal();
        }
    });
}