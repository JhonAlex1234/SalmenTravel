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
      uiAlert(
        "No hay suficiente espacio para guardar el viaje.\n\n" +
          "La imagen de portada ocupa demasiado espacio.\n" +
          "Por favor, prueba con otra imagen.",
        { title: "Sin espacio", type: "error" }
      );
    } else {
      console.error(error);
      uiAlert("Ha ocurrido un error inesperado al guardar el viaje.", {
        title: "Error",
        type: "error",
      });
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
    coverImageDataURL: null,
  },
};

const pad = (n) => (n < 10 ? `0${n}` : `${n}`);

const toKey = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const formatDayLabel = (date) => {
  const days = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  return `${days[date.getDay()]} ${pad(date.getDate())}/${pad(
    date.getMonth() + 1
  )}/${date.getFullYear()}`;
};

// Se mantiene la versión que normaliza a medianoche (del segundo)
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
      date: new Date(current),
    });
    current.setDate(current.getDate() + 1);
  }

  return result;
}

function normalizeUrl(url) {
  const u = String(url || "").trim();
  if (!u) return null;
  if (/^www\./i.test(u)) return "https://" + u;
  if (/^https?:\/\//i.test(u)) return u;
  if (/^[\w-]+\.[\w.-]+(\/.*)?$/i.test(u)) return "https://" + u;
  return null;
}

function linkifyToFragment(text) {
  const frag = document.createDocumentFragment();
  const str = String(text || "");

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

$("#destino").addEventListener("blur", buscarCiudad);

async function buscarCiudad() {
  const ciudad = $("#destino").value.trim();
  const select = $("#paisDestino");

  if (!ciudad) return;

  select.innerHTML = "<option>Buscando países...</option>";
  select.disabled = true;

  const res = await fetch(
    `https://api.openweathermap.org/geo/1.0/direct?q=${ciudad}&limit=10&appid=${API_KEY}`
  );

  resultadosGeo = await res.json();
  rellenarSelectPaises(resultadosGeo);
}

function rellenarSelectPaises(data) {
  const select = $("#paisDestino");
  select.innerHTML = "";
  select.disabled = false;

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "Selecciona un país";
  select.appendChild(defaultOption);

  const unique = new Map();
  data.forEach((item) => {
    if (!unique.has(item.country)) unique.set(item.country, item);
  });

  unique.forEach((item, code) => {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = item.state
      ? `${item.name}, ${item.state} (${code})`
      : `${item.name} (${code})`;
    select.appendChild(option);
  });
}

async function validateStepOne() {
  const destination = $("#destino").value.trim();
  const countryCode = $("#paisDestino").value;
  const startDate = new Date($("#fechaIda").value);
  const endDate = new Date($("#fechaVuelta").value);

  if (!destination || !countryCode || isNaN(startDate) || isNaN(endDate)) {
    await uiAlert("Rellena correctamente todos los campos.", {
      title: "Faltan datos",
      type: "warning",
    });
    return false;
  }

  if (endDate < startDate) {
    await uiAlert("La fecha de vuelta no puede ser anterior.", {
      title: "Fechas inválidas",
      type: "warning",
    });
    return false;
  }

  const seleccion = resultadosGeo.find((item) => item.country === countryCode);

  if (!seleccion) {
    await uiAlert("La ciudad no coincide con el país seleccionado.", {
      title: "Revisa el país",
      type: "warning",
    });
    return false;
  }

  state.trip.destination = destination;
  state.trip.country = countryCode;
  state.trip.lat = seleccion.lat;
  state.trip.lon = seleccion.lon;
  state.trip.startDate = startDate;
  state.trip.endDate = endDate;
  state.trip.days = getDateRange(startDate, endDate);
  state.trip.activities = {};

  state.trip.days.forEach((day) => {
    state.trip.activities[day.key] = [];
  });

  const select = $("#diaSelect");
  select.innerHTML = "";

  state.trip.days.forEach((day, i) => {
    const option = document.createElement("option");
    option.value = day.key;
    option.textContent = `Día ${i + 1}: ${day.label}`;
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
    img.src = "../assets/images/trash.png";
    img.alt = "Eliminar";
    btn.appendChild(img);

    btn.addEventListener("click", () => removeActivity(key, activity.id));

    li.append(left, btn);
    list.appendChild(li);
  });
}

function removeActivity(dayKey, activityId) {
  state.trip.activities[dayKey] = state.trip.activities[dayKey].filter(
    (activity) => activity.id !== activityId
  );

  renderActivitiesList();
}

async function addActivity() {
  const name = $("#activityName").value.trim();
  const start = $("#horaInicio").value;
  const end = $("#horaFin").value;
  const key = $("#diaSelect").value;

  if (!name) {
    await uiAlert("Escribe el nombre de la actividad.", {
      title: "Campo obligatorio",
      type: "warning",
    });
    return;
  }

  if (start && end && start >= end) {
    await uiAlert("La hora de final debe ser posterior a la de inicio.", {
      title: "Horas inválidas",
      type: "warning",
    });
    return;
  }

  const activity = {
    id: crypto.randomUUID?.() || String(Date.now() + Math.random()),
    name,
    start,
    end,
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

async function finishTrip() {
  const viajes = getTravels();

  viajes.push({
    id: crypto.randomUUID(),
    destino: state.trip.destination,
    pais: state.trip.country,
    lat: state.trip.lat,
    lon: state.trip.lon,
    fechaInicio: state.trip.startDate.toISOString(),
    fechaFin: state.trip.endDate.toISOString(),
    dias: state.trip.days.map((d) => d.key),
    actividades: state.trip.activities,
    portada: state.trip.coverImageDataURL || null,
    creadoEn: new Date().toISOString(),
  });

  if (!saveTravels(viajes)) return;

  await uiAlert("¡Viaje guardado!", { title: "Listo", type: "success" });
  window.location.href = "../viajes.html";
}

document.addEventListener("DOMContentLoaded", () => {
  const buttonBack = document.getElementById("buttonBack");

  const fechaIdaInput = document.getElementById("fechaIda");
  const fechaVueltaInput = document.getElementById("fechaVuelta");

  const datepickerOptions = {
    format: "yyyy-mm-dd",
    autohide: true,
    language: "es",
  };

  new Datepicker(fechaIdaInput, datepickerOptions);
  new Datepicker(fechaVueltaInput, datepickerOptions);

  buttonBack.addEventListener("click", (e) => {
    e.preventDefault();

    if (state.step === 1) window.location.href = "../viajes.html";
    else if (state.step === 2) showStep(1);
    else if (state.step === 3) showStep(2);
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