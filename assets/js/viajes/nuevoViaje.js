const STORAGE_KEY = "viajes";
const API_KEY = "fde5b67aba20a2fc496754068b88aaf3";
let resultadosGeo = [];

function getTravels() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

function saveTravels(travels) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(travels));
        return true;
    } catch (error) {
        if (error.name === "QuotaExceededError") {
            alert(
                "No hay suficiente espacio para guardar el viaje.\n" +
                "La imagen de portada ocupa demasiado espacio.\n\n" +
                "Por favor, prueba con una imagen más pequeña o cambia la portada"
            );
        } else {
            alert("Ha ocurrido un error inesperado al guardar el viaje");
            console.error(error);
        }
        return false;
    }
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

// ====== Date helpers ======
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

function showStep(step) {
    state.step = step;

    $$(".step").forEach((el) => el.classList.add("hidden"));
    $$(".step-" + step).forEach((el) => el.classList.remove("hidden"));

    const title = document.getElementById("pageTitle");

    if (step === 1) title.textContent = "Prepara tu viaje";
    else if (step === 2) title.textContent = "Añade actividades en tu viaje";
    else if (step === 3) title.textContent = "Añade tu portada";

    const buttonBackText = document.getElementById("buttonBackText");
    buttonBackText.textContent =
        step === 1 ? "Volver a tus viajes" : "Volver a la página anterior";
}

/* =====================================================
   NUEVO: búsqueda de ciudad y relleno de países
===================================================== */

$("#destino").addEventListener("blur", buscarCiudad);

async function buscarCiudad() {
    const ciudad = $("#destino").value.trim();
    const select = $("#paisDestino");

    if (!ciudad) return;

    select.innerHTML = "<option value=''>Buscando países...</option>";
    select.disabled = true;

    const res = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${ciudad}&limit=10&appid=${API_KEY}`
    );

    const data = await res.json();

    if (!data.length) {
        alert("No se ha encontrado esa ciudad.");
        select.innerHTML = "<option value=''>Selecciona un país</option>";
        return;
    }

    resultadosGeo = data;
    rellenarSelectPaises(data);
}

function rellenarSelectPaises(data) {
    const select = $("#paisDestino");
    select.innerHTML = "";
    select.disabled = false;

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Selecciona un país";
    select.appendChild(defaultOption);

    const paisesUnicos = new Map();

    data.forEach(item => {
        if (!paisesUnicos.has(item.country)) {
            paisesUnicos.set(item.country, item);
        }
    });

    paisesUnicos.forEach((item, code) => {
        const option = document.createElement("option");
        option.value = code;
        option.textContent = item.state
            ? `${item.name}, ${item.state} (${code})`
            : `${item.name} (${code})`;
        select.appendChild(option);
    });
}

function nombrePais(code) {
    return new Intl.DisplayNames(["es"], { type: "region" }).of(code);
}

/* =====================================================
   VALIDACIÓN PASO 1 
===================================================== */

async function validateStepOne() {
    const destination = $("#destino").value.trim();
    const countryCode = $("#paisDestino").value;
    const startDateStr = $("#fechaIda").value;
    const endDateStr = $("#fechaVuelta").value;

    if (!destination || !countryCode || !startDateStr || !endDateStr) {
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

    const seleccion = resultadosGeo.find(item =>
        item.country === countryCode &&
        ciudadCoincide(item, destination)
    );


    if (!seleccion) {
        alert("La ciudad no coincide con el país seleccionado. Por favor, introduce exactamente el mismo nombre que sale en el país seleccionado");
        return false;
    }

    // Save state
    state.trip.destination = destination;
    state.trip.cityName = seleccion.name;
    state.trip.state = seleccion.state || null;
    state.trip.country = countryCode;
    state.trip.lat = seleccion.lat;
    state.trip.lon = seleccion.lon;
    state.trip.startDate = startDate;
    state.trip.endDate = endDate;
    state.trip.days = getDateRange(startDate, endDate);
    state.trip.activities = {};

    state.trip.days.forEach(
        (day) => (state.trip.activities[day.key] = [])
    );

    const select = $("#diaSelect");
    select.innerHTML = "";

    state.trip.days.forEach((day, index) => {
        const option = document.createElement("option");
        option.value = day.key;
        option.textContent = `Día ${index + 1}: ${day.label}`;
        select.appendChild(option);
    });

    return true;
}

function normalizar(texto) {
    return texto
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

function ciudadCoincide(item, entradaUsuario) {
    const entrada = normalizar(entradaUsuario);
    const name = normalizar(item.name || "");
    const state = normalizar(item.state || "");

    // Caso exacto
    if (name === entrada) return true;

    // Caso Palma de Mallorca → Palma + Balearic Islands
    if (
        entrada.includes(name) &&
        state &&
        entrada.includes(state)
    ) {
        return true;
    }

    return false;
}


function renderActivitiesList() {
    const key = $("#diaSelect").value;
    const list = $("#activitiesList");
    const emptyText = $("#emptyActivities");

    list.innerHTML = "";

    const activities = state.trip.activities[key] ?? [];

    if (!activities.length) {
        emptyText.style.display = "block";
        return;
    }

    emptyText.style.display = "none";

    activities.forEach((activity) => {
        // LI
        const li = document.createElement("li");
        li.classList.add("item-actividad");

        // CONTENEDOR TEXTO
        const textWrapper = document.createElement("span");

        // NOMBRE ACTIVIDAD
        const name = document.createElement("strong");
        name.textContent = activity.name;

        // HORAS
        const time = document.createElement("span");
        time.classList.add("text-small");

        if (activity.start && activity.end) {
            time.textContent = ` (${activity.start} - ${activity.end})`;
        }

        textWrapper.appendChild(name);
        textWrapper.appendChild(time);

        // BOTÓN ELIMINAR
        const button = document.createElement("button");
        button.type = "button";

        const img = document.createElement("img");
        img.src = "/assets/images/trash.png";
        img.alt = "Eliminar";

        button.appendChild(img);

        button.addEventListener("click", () => {
            removeActivity(key, activity.id);
        });

        // ENSAMBLAR LI
        li.appendChild(textWrapper);
        li.appendChild(button);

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
        lat: trip.lat,        
        lon: trip.lon,        
        fechaInicio: trip.startDate.toISOString(),
        fechaFin: trip.endDate.toISOString(),
        dias: trip.days.map(d => d.key),
        actividades: trip.activities,
        portada: trip.coverImageDataURL || null,
        creadoEn: new Date().toISOString()
    };

    const viajes = getTravels();
    viajes.push(finalTrip);
    const saved = saveTravels(viajes);

    if (!saved) return;

    alert("¡Viaje guardado!✈️");
    window.location.href = "../viajes.html";
}

// ====== Events ======
document.addEventListener("DOMContentLoaded", () => {
    const buttonBack = document.getElementById("buttonBack");

    new Datepicker($("#fechaIda"), { format: "yyyy-mm-dd", autohide: true, language: "es" });
    new Datepicker($("#fechaVuelta"), { format: "yyyy-mm-dd", autohide: true, language: "es" });

    buttonBack.addEventListener("click", (e) => {
        e.preventDefault();
        if (state.step === 1) window.location.href = "../viajes.html";
        else showStep(state.step - 1);
    });

    $("#primeraPagina").addEventListener("click", async () => {
        if (await validateStepOne()) {
            showStep(2);
            renderActivitiesList();
        }
    });

    $("#diaSelect").addEventListener("change", renderActivitiesList);
    $("#addActivityButton").addEventListener("click", addActivity);
    $("#buttonForm2").addEventListener("click", () => showStep(3));
    $("#portada").addEventListener("change", (e) =>
        handleCoverChange(e.target.files?.[0])
    );
    $("#btnFinalizar").addEventListener("click", finishTrip);

    showStep(1);
});