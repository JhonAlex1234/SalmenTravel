const STORAGE_KEY = "viajes";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

function getTravels() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function saveTravels(travels) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(travels));
}

function isValidUrl(text) {
    try {
        new URL(text);
        return true;
    } catch {
        return false;
    }
}

// Date helpers
const pad = (n) => (n < 10 ? `0${n}` : `${n}`);
const toKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const formatDayLabel = (date) => {
    const days = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    return `${days[date.getDay()]} ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
};

function getDateRange(startDate, endDate) {
    const result = [];
    const current = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

    while (current <= end) {
        result.push({ key: toKey(current), label: formatDayLabel(current), date: new Date(current) });
        current.setDate(current.getDate() + 1);
    }
    return result;
}

// State
const uiState = {
    step: 1,
    tripId: null,
    original: null,
    originalDestino: "",
    originalPais: "",
    trip: {
        destination: "",
        country: "",
        startDate: null,
        endDate: null,
        days: [],
        activities: {},
        coverImageDataURL: null
    },
    pendingGoStep2: false,
    datepickerStart: null,
    datepickerEnd: null,
    confirmModal: null
};

function showStep(step) {
    uiState.step = step;

    $$(".step").forEach((el) => el.classList.add("hidden"));
    $$(".step-" + step).forEach((el) => el.classList.remove("hidden"));

    const title = $("#pageTitle");
    if (step === 1) title.textContent = "Modifica tu viaje";
    if (step === 2) title.textContent = "Modifica actividades de tu viaje";
    if (step === 3) title.textContent = "Modifica tu portada";

    const backText = $("#buttonBackText");
    backText.textContent = (step === 1) ? "Volver a tus viajes" : "Volver a la página anterior";
}

function fillDaySelect() {
    const select = $("#diaSelect");
    select.replaceChildren();

    uiState.trip.days.forEach((day, index) => {
        const option = document.createElement("option");
        option.value = day.key;
        option.textContent = `Día ${index + 1}: ${day.label}`;
        select.appendChild(option);
    });
}

function renderActivitiesList() {
    const key = $("#diaSelect").value;
    const list = $("#activitiesList");
    const emptyText = $("#emptyActivities");

    list.replaceChildren();

    const activities = uiState.trip.activities[key] ?? [];

    if (!activities.length) {
        emptyText.style.display = "block";
        return;
    }
    emptyText.style.display = "none";

    activities.forEach((activity) => {
        const li = document.createElement("li");
        li.className = "item-actividad";

        const left = document.createElement("span");

        let nameNode;
        if (isValidUrl(activity.name)) {
            const link = document.createElement("a");
            link.href = activity.name;
            link.textContent = activity.name;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.className = "activity-link";
            nameNode = link;
        } else {
            const strong = document.createElement("strong");
            strong.textContent = activity.name;
            nameNode = strong;
        }

        const timeSpan = document.createElement("span");
        timeSpan.className = "text-small";
        const timeText =
            (activity.start && activity.end)
                ? ` (${activity.start} - ${activity.end})`
                : "";
        timeSpan.textContent = timeText;

        left.append(nameNode, timeSpan);

        const btn = document.createElement("button");
        btn.type = "button";

        const img = document.createElement("img");
        img.src = "/assets/images/trash.png";
        img.alt = "Eliminar";
        btn.appendChild(img);

        btn.addEventListener("click", () =>
            removeActivity($("#diaSelect").value, activity.id)
        );

        li.append(left, btn);
        list.appendChild(li);
    });
}

function removeActivity(dayKey, activityId) {
    uiState.trip.activities[dayKey] = (uiState.trip.activities[dayKey] || []).filter(a => a.id !== activityId);
    renderActivitiesList();
}

function addActivity() {
    const name = $("#activityName").value.trim();
    const start = $("#horaInicio").value;
    const end = $("#horaFin").value;
    const key = $("#diaSelect").value;

    if (!name) {
        alert("Escribe el nombre de la actividad.");
        return;
    }

    if (start && end && start >= end) {
        alert("La hora final debe ser posterior a la de inicio.");
        return;
    }

    const activity = {
        id: crypto.randomUUID?.() || String(Date.now() + Math.random()),
        name,
        start,
        end
    };

    if (!uiState.trip.activities[key]) uiState.trip.activities[key] = [];
    uiState.trip.activities[key].push(activity);

    $("#activityName").value = "";
    $("#horaInicio").value = "";
    $("#horaFin").value = "";

    renderActivitiesList();
}

function handleCoverChange(file) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        uiState.trip.coverImageDataURL = e.target.result;
        $("#previewWrapper").src = e.target.result;
    };
    reader.readAsDataURL(file);
}

// Reglas del destino
function hasExistingActivities(tripActivities) {
    if (!tripActivities) return false;
    return Object.values(tripActivities).some(arr => Array.isArray(arr) && arr.length > 0);
}

function destinationChanged() {
    const dest = $("#destino").value.trim();
    const pais = $("#paisDestino").value.trim();
    return dest !== uiState.originalDestino || pais !== uiState.originalPais;
}

function validateStepOne() {
    const destination = $("#destino").value.trim();
    const country = $("#paisDestino").value.trim();
    const startDateStr = $("#fechaIda").value;
    const endDateStr = $("#fechaVuelta").value;

    if (!destination || !country || !startDateStr || !endDateStr) {
        alert("Por favor, rellena destino, país y ambas fechas.");
        return false;
    }

    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    if (isNaN(startDate) || isNaN(endDate)) {
        alert("Fechas no válidas.");
        return false;
    }
    if (endDate < startDate) {
        alert("La fecha de vuelta no puede ser anterior a la de ida.");
        return false;
    }

    uiState.trip.destination = destination;
    uiState.trip.country = country;
    uiState.trip.startDate = startDate;
    uiState.trip.endDate = endDate;

    // Recalcular días
    const newDays = getDateRange(startDate, endDate);

    // Mantener actividades por fecha
    const prevActivities = uiState.trip.activities || {};
    const nextActivities = {};

    newDays.forEach(d => {
        nextActivities[d.key] = Array.isArray(prevActivities[d.key]) ? [...prevActivities[d.key]] : [];
    });

    uiState.trip.days = newDays;
    uiState.trip.activities = nextActivities;

    fillDaySelect();
    return true;
}

function clearAllActivities() {
    const cleared = {};
    uiState.trip.days.forEach(d => cleared[d.key] = []);
    uiState.trip.activities = cleared;
}

// Guardar cambios
function saveChanges() {
    const viajes = getTravels();

    const idx = viajes.findIndex(v => String(v.id) === String(uiState.tripId));
    if (idx === -1) {
        alert("No se encontró el viaje a modificar.");
        return;
    }

    const updated = {
        ...viajes[idx],
        destino: uiState.trip.destination,
        pais: uiState.trip.country,
        fechaInicio: uiState.trip.startDate.toISOString(),
        fechaFin: uiState.trip.endDate.toISOString(),
        dias: uiState.trip.days.map(d => d.key),
        actividades: uiState.trip.activities,
        portada: uiState.trip.coverImageDataURL ?? viajes[idx].portada ?? null,
        actualizadoEn: new Date().toISOString()
    };

    viajes[idx] = updated;
    saveTravels(viajes);

    alert("¡Cambios guardados!");
    window.location.href = "../viajes/verViaje.html";
}

// Cargar viaje existente
function loadTripToEdit() {
    const id = localStorage.getItem("viajeSeleccionado");
    if (!id) {
        window.location.href = "../viajes.html";
        return;
    }

    const viajes = getTravels();

    const travel = viajes.find(v => String(v.id) === String(id));
    if (!travel) {
        window.location.href = "../viajes.html";
        return;
    }

    uiState.tripId = String(id);
    uiState.original = travel;

    const destinoGuardado = travel.destino ?? travel.destination ?? "";
    const paisGuardado = travel.pais ?? travel.country ?? "";

    uiState.originalDestino = destinoGuardado;
    uiState.originalPais = paisGuardado;

    $("#destino").value = destinoGuardado;
    $("#paisDestino").value = paisGuardado;

    const start = new Date(travel.fechaInicio);
    const end = new Date(travel.fechaFin);

    if (uiState.datepickerStart) uiState.datepickerStart.setDate(start, { render: true });
    else $("#fechaIda").value = toKey(start);

    if (uiState.datepickerEnd) uiState.datepickerEnd.setDate(end, { render: true });
    else $("#fechaVuelta").value = toKey(end);

    const portada = travel.portada ?? travel.coverImageDataURL ?? null;
    if (portada) {
        uiState.trip.coverImageDataURL = portada;
        $("#previewWrapper").src = portada;
    }

    uiState.trip.destination = destinoGuardado;
    uiState.trip.country = paisGuardado;
    uiState.trip.startDate = start;
    uiState.trip.endDate = end;
    uiState.trip.days = getDateRange(start, end);

    const act = travel.actividades ?? travel.activities ?? {};
    const normalized = {};
    uiState.trip.days.forEach(d => {
        normalized[d.key] = Array.isArray(act[d.key]) ? [...act[d.key]] : [];
    });
    uiState.trip.activities = normalized;

    fillDaySelect();
}

// Events
document.addEventListener("DOMContentLoaded", () => {
    const datepickerOptions = { format: "yyyy-mm-dd", autohide: true, language: "es" };
    uiState.datepickerStart = new Datepicker($("#fechaIda"), datepickerOptions);
    ;
    uiState.datepickerEnd = new Datepicker($("#fechaVuelta"), datepickerOptions);

    uiState.confirmModal = new bootstrap.Modal($("#confirmDestinoModal"));

    $("#buttonBack").addEventListener("click", (e) => {
        e.preventDefault();
        if (uiState.step === 1) window.location.href = "../viajes.html";
        else if (uiState.step === 2) showStep(1);
        else if (uiState.step === 3) showStep(2);
    });

    loadTripToEdit();
    showStep(1);

    $("#primeraPagina").addEventListener("click", () => {
        const ok = validateStepOne();
        if (!ok) return;

        const changed = destinationChanged();
        const hadActs = hasExistingActivities(uiState.original?.actividades ?? uiState.original?.activities);

        if (changed && hadActs) {
            uiState.pendingGoStep2 = true;
            uiState.confirmModal.show();
            return;
        }

        showStep(2);
        renderActivitiesList();
    });

    $("#btnCancelarCambioDestino").addEventListener("click", () => {
        $("#destino").value = uiState.originalDestino;
        $("#paisDestino").value = uiState.originalPais;
        uiState.pendingGoStep2 = false;
    });

    $("#btnConfirmarCambioDestino").addEventListener("click", () => {
        clearAllActivities();
        uiState.confirmModal.hide();

        if (uiState.pendingGoStep2) {
            uiState.pendingGoStep2 = false;
            showStep(2);
            renderActivitiesList();
        }
    });

    $("#diaSelect").addEventListener("change", renderActivitiesList);
    $("#addActivityButton").addEventListener("click", addActivity);
    $("#buttonForm2").addEventListener("click", () => showStep(3));

    $("#portada").addEventListener("change", (e) => handleCoverChange(e.target.files?.[0]));

    $("#btnGuardar").addEventListener("click", saveChanges);
});
