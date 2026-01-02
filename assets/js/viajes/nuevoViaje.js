const STORAGE_KEY = "viajes";

function getTravels() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function saveTravels(travels) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(travels));
}

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const state = {
    step: 1,
    trip: {
        destination: "",
        country: "",
        startDate: null,
        endDate: null,
        days: [],
        activities: {},
        coverImage: null,
        coverImageDataURL: null
    }
};

// Date helpers
const pad = (n) => (n < 10 ? `0${n}` : `${n}`);

const toKey = (date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const formatDayLabel = (date) => {
    const days = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    return `${days[date.getDay()]} ${pad(date.getDate())}/${pad(
        date.getMonth() + 1
    )}/${date.getFullYear()}`;
};

function getDateRange(startDate, endDate) {
    const result = [];
    const current = new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate()
    );
    const end = new Date(
        endDate.getFullYear(),
        endDate.getMonth(),
        endDate.getDate()
    );

    while (current <= end) {
        result.push({
            key: toKey(current),
            label: formatDayLabel(current),
            date: new Date(current)
        });
        current.setDate(current.getDate() + 1);
    }

    return result;
}

function normalizeUrl(url) {
    const u = String(url || "").trim();
    if (!u) return null;
    // Si escriben "www.google.com" lo convertimos a https://www.google.com
    if (/^www\./i.test(u)) return "https://" + u;
    // Si ya trae http/https lo dejamos
    if (/^https?:\/\//i.test(u)) return u;
    // Si parece dominio (mdn, github, etc.), también lo convertimos
    if (/^[\w-]+\.[\w.-]+(\/.*)?$/i.test(u)) return "https://" + u;
    return null;
}

function linkifyToFragment(text) {
    const frag = document.createDocumentFragment();
    const str = String(text || "");

    // Detecta http(s)://..., www...., o dominio.tld/...
    const urlRegex = /((https?:\/\/|www\.)[^\s]+|[\w-]+\.[\w.-]+\/[^\s]*)/gi;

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

function showStep(step) {
    state.step = step;

    // Hide all steps and show current one
    $$(".step").forEach((el) => el.classList.add("hidden"));
    $$(".step-" + step).forEach((el) => el.classList.remove("hidden"));

    const title = document.getElementById("pageTitle");

    if (step === 1) {
        title.textContent = "Prepara tu viaje";
    } else if (step === 2) {
        title.textContent = "Añade actividades en tu viaje";
    } else if (step === 3) {
        title.textContent = "Añade tu portada";
    }

    const buttonBackText = document.getElementById("buttonBackText");

    if (step === 1) {
        buttonBackText.textContent = "Volver a tus viajes";
    } else {
        buttonBackText.textContent = "Volver a la página anterior";
    }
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

    // Save state
    state.trip.destination = destination;
    state.trip.country = country;
    state.trip.startDate = startDate;
    state.trip.endDate = endDate;
    state.trip.days = getDateRange(startDate, endDate);
    state.trip.activities = {};

    state.trip.days.forEach(
        (day) => (state.trip.activities[day.key] = [])
    );

    // Fill day selector
    const select = $("#diaSelect");
    select.replaceChildren();

    state.trip.days.forEach((day, index) => {
        const option = document.createElement("option");
        option.value = day.key;
        option.textContent = `Día ${index + 1}: ${day.label}`;
        select.appendChild(option);
    });

    return true;
}

function renderActivitiesList() {
    const key = $("#diaSelect").value;
    const list = $("#activitiesList");
    const emptyText = $("#emptyActivities");

    list.replaceChildren();

    const activities = state.trip.activities[key] ?? [];

    if (!activities.length) {
        emptyText.style.display = "block";
        return;
    }

    emptyText.style.display = "none";

    activities.forEach((activity) => {
        const li = document.createElement("li");
        li.className = "item-actividad";

        const left = document.createElement("span");

        const strong = document.createElement("strong");
        strong.appendChild(linkifyToFragment(activity.name));

        const timeText =
            activity.start && activity.end ? ` (${activity.start} - ${activity.end})` : "";

        const timeSpan = document.createElement("span");
        timeSpan.className = "text-small";
        timeSpan.textContent = timeText;

        left.append(strong, timeSpan);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.id = activity.id;

        const img = document.createElement("img");
        img.src = "/assets/images/trash.png";
        img.alt = "Eliminar";
        btn.appendChild(img);

        btn.addEventListener("click", () => removeActivity(key, activity.id));

        li.append(left, btn);
        list.appendChild(li);
    });
}



function removeActivity(dayKey, activityId) {
    state.trip.activities[dayKey] =
        state.trip.activities[dayKey].filter(
            (activity) => activity.id !== activityId
        );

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
        alert("La hora de final debe ser posterior a la de inicio.");
        return;
    }

    const activity = {
        id: crypto.randomUUID?.() || String(Date.now() + Math.random()),
        name,
        start,
        end
    };

    state.trip.activities[key].push(activity);

    $("#activityName").value = "";
    $("#horaInicio").value = "";
    $("#horaFin").value = "";

    renderActivitiesList();
}

function handleCoverChange(file) {
    if (!file) return;

    state.trip.coverImage = file;

    const reader = new FileReader();
    reader.onload = (e) => {
        state.trip.coverImageDataURL = e.target.result;
        $("#previewWrapper").src = e.target.result;
    };
    reader.readAsDataURL(file);
}


function finishTrip() {
    const trip = state.trip;

    const finalTrip = {
        id: crypto.randomUUID?.() || String(Date.now()),
        destino: trip.destination,
        pais: trip.country,
        fechaInicio: trip.startDate.toISOString(),
        fechaFin: trip.endDate.toISOString(),
        dias: trip.days.map(d => d.key),
        actividades: trip.activities,
        portada: trip.coverImageDataURL || null,
        creadoEn: new Date().toISOString()
    };

    // Load existing trips
    const viajes = getTravels();

    // Add a new trip
    viajes.push(finalTrip);

    // Save at localStorage
    saveTravels(viajes);

    alert("¡Viaje guardado!");
    window.location.href = "../viajes.html";
}


// ====== Events ======
document.addEventListener("DOMContentLoaded", () => {
    const buttonBack = document.getElementById("buttonBack");

    const fechaIdaInput = document.getElementById("fechaIda");
    const fechaVueltaInput = document.getElementById("fechaVuelta");

    const datepickerOptions = {
        format: "yyyy-mm-dd",
        autohide: true,
        language: "es"
    };

    new Datepicker(fechaIdaInput, datepickerOptions);
    new Datepicker(fechaVueltaInput, datepickerOptions);

    buttonBack.addEventListener("click", (e) => {
        e.preventDefault();

        if (state.step === 1) {
            window.location.href = "../viajes.html";
        } else if (state.step === 2) {
            showStep(1);
        } else if (state.step === 3) {
            showStep(2);
        }
    });

    $("#primeraPagina").addEventListener("click", () => {
        if (validateStepOne()) {
            showStep(2);
            renderActivitiesList();
        }
    });

    $("#diaSelect").addEventListener("change", renderActivitiesList);

    $("#addActivityButton").addEventListener("click", addActivity);

    $("#buttonForm2").addEventListener("click", () => {
        showStep(3);
    });

    $("#portada").addEventListener("change", (e) =>
        handleCoverChange(e.target.files?.[0])
    );

    $("#btnFinalizar").addEventListener("click", finishTrip);

    showStep(1);
});
