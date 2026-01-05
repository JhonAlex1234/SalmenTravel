const STORAGE_KEY = "viajes";
const API_KEY = "fde5b67aba20a2fc496754068b88aaf3";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* =========================
   LocalStorage helpers
   ========================= */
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

function isValidUrl(text) {
  try {
    new URL(text);
    return true;
  } catch {
    return false;
  }
}

/* =========================
   Autocompletado (OpenWeather Geo)
   ========================= */
let resultadosGeo = [];
let lastCityQuery = "";
let lastCountrySelection = "";

function setSelectLoading(text) {
  const select = $("#paisDestino");
  if (!select) return;

  select.replaceChildren();
  const opt = document.createElement("option");
  opt.value = "";
  opt.textContent = text;
  select.appendChild(opt);
  select.disabled = true;
}

function setSelectDefault() {
  const select = $("#paisDestino");
  if (!select) return;

  select.replaceChildren();
  const opt = document.createElement("option");
  opt.value = "";
  opt.textContent = "Selecciona un país";
  select.appendChild(opt);
  select.disabled = false;
}

async function buscarCiudad(forceCity) {
  const select = $("#paisDestino");
  if (!select) return;

  const ciudad = String(forceCity ?? $("#destino")?.value ?? "").trim();
  if (!ciudad) return;

  // Si ya consultaste esta ciudad y el select ya tiene opciones, no rehagas nada
  if (
    ciudad.toLowerCase() === lastCityQuery.toLowerCase() &&
    select.options.length > 1
  ) {
    return;
  }

  // Guarda selección actual (para restaurarla si se reconstruye)
  const previousSelection = select.value || lastCountrySelection || "";

  setSelectLoading("Buscando países...");

  try {
    const res = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(
        ciudad
      )}&limit=20&appid=${API_KEY}`
    );
    if (!res.ok) throw new Error("API error");

    resultadosGeo = await res.json();
    lastCityQuery = ciudad;

    rellenarSelectPaises(resultadosGeo);

    // Restaurar selección si sigue existiendo
    if (previousSelection) {
      select.value = previousSelection;
      if (select.value) lastCountrySelection = select.value;
    }
  } catch (err) {
    resultadosGeo = [];
    setSelectLoading("No se pudo cargar países");

    // popup bonito
    if (typeof uiAlert === "function") {
      await uiAlert("No se pudo conectar con la API para autocompletar países.", {
        title: "Error de conexión",
        type: "error",
      });
    } else {
      alert("No se pudo conectar con la API para autocompletar países.");
    }
  }
}

function rellenarSelectPaises(data) {
  const select = $("#paisDestino");
  if (!select) return;

  select.replaceChildren();
  select.disabled = false;

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "Selecciona un país";
  select.appendChild(defaultOption);

  if (!Array.isArray(data) || data.length === 0) return;

  const unique = new Map();
  data.forEach((item) => {
    if (item?.country && !unique.has(item.country)) unique.set(item.country, item);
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

/* =========================
   Date helpers
   ========================= */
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
      date: new Date(current),
    });
    current.setDate(current.getDate() + 1);
  }

  return result;
}

/* =========================
   Estado UI
   ========================= */
const uiState = {
  step: 1,
  tripId: null,
  original: null,
  originalDestino: "",
  originalPais: "",

  // snapshot robusto para detectar si el original tenía actividades
  originalActivitiesSnapshot: null,
  originalHadActivities: false,

  trip: {
    destination: "",
    country: "", // code (FR, ES...)
    lat: null,
    lon: null,
    startDate: null,
    endDate: null,
    days: [],
    activities: {},
    coverImageDataURL: null,
  },

  datepickerStart: null,
  datepickerEnd: null,
};

function showStep(step) {
  uiState.step = step;

  $$(".step").forEach((el) => el.classList.add("hidden"));
  $$(".step-" + step).forEach((el) => el.classList.remove("hidden"));

  const title = $("#pageTitle");
  if (title) {
    if (step === 1) title.textContent = "Modifica tu viaje";
    if (step === 2) title.textContent = "Modifica actividades de tu viaje";
    if (step === 3) title.textContent = "Modifica tu portada";
  }

  const backText = $("#buttonBackText");
  if (backText) {
    backText.textContent =
      step === 1 ? "Volver a tus viajes" : "Volver a la página anterior";
  }
}

/* =========================
   Actividades (UI)
   ========================= */
function fillDaySelect() {
  const select = $("#diaSelect");
  if (!select) return;

  select.replaceChildren();

  uiState.trip.days.forEach((day, index) => {
    const option = document.createElement("option");
    option.value = day.key;
    option.textContent = `Día ${index + 1}: ${day.label}`;
    select.appendChild(option);
  });
}

function renderActivitiesList() {
  const selectDia = $("#diaSelect");
  const list = $("#activitiesList");
  const emptyText = $("#emptyActivities");
  if (!selectDia || !list || !emptyText) return;

  const key = selectDia.value;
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
      activity.start && activity.end ? ` (${activity.start} - ${activity.end})` : "";
    timeSpan.textContent = timeText;

    left.append(nameNode, timeSpan);

    const btn = document.createElement("button");
    btn.type = "button";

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
  uiState.trip.activities[dayKey] = (uiState.trip.activities[dayKey] || []).filter(
    (a) => a.id !== activityId
  );
  renderActivitiesList();
}

async function addActivity() {
  const name = $("#activityName")?.value?.trim() ?? "";
  const start = $("#horaInicio")?.value ?? "";
  const end = $("#horaFin")?.value ?? "";
  const key = $("#diaSelect")?.value ?? "";

  if (!name) {
    if (typeof uiAlert === "function") {
      await uiAlert("Escribe el nombre de la actividad.", {
        title: "Campo obligatorio",
        type: "warning",
      });
    } else {
      alert("Escribe el nombre de la actividad.");
    }
    return;
  }

  if (start && end && start >= end) {
    if (typeof uiAlert === "function") {
      await uiAlert("La hora final debe ser posterior a la de inicio.", {
        title: "Horas inválidas",
        type: "warning",
      });
    } else {
      alert("La hora final debe ser posterior a la de inicio.");
    }
    return;
  }

  const activity = {
    id: crypto.randomUUID?.() || String(Date.now() + Math.random()),
    name,
    start,
    end,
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
    const prev = $("#previewWrapper");
    if (prev) prev.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

/* =========================
   Reglas del destino + normalización robusta
   ========================= */
function hasExistingActivities(tripActivities) {
  if (!tripActivities) return false;
  return Object.values(tripActivities).some(
    (arr) => Array.isArray(arr) && arr.length > 0
  );
}

function getRawActivities(travel) {
  return (
    travel?.actividades ??
    travel?.activities ??
    travel?.tripActivities ??
    travel?.plan ??
    {}
  );
}

function cloneActivities(obj) {
  return JSON.parse(JSON.stringify(obj || {}));
}

function destinationChanged() {
  const dest = ($("#destino")?.value ?? "").trim();
  const paisActual = (($("#paisDestino")?.value ?? "") + "").trim().toUpperCase();
  const paisOriginal = (uiState.originalPais ?? "").trim().toUpperCase();
  return dest !== uiState.originalDestino || paisActual !== paisOriginal;
}

async function validateStepOne() {
  const destination = ($("#destino")?.value ?? "").trim();
  const countryCode = $("#paisDestino")?.value ?? "";
  const startDateStr = $("#fechaIda")?.value ?? "";
  const endDateStr = $("#fechaVuelta")?.value ?? "";

  if (!destination || !countryCode || !startDateStr || !endDateStr) {
    if (typeof uiAlert === "function") {
      await uiAlert("Por favor, rellena destino, país y ambas fechas.", {
        title: "Faltan datos",
        type: "warning",
      });
    } else {
      alert("Por favor, rellena destino, país y ambas fechas.");
    }
    return false;
  }

  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  if (isNaN(startDate) || isNaN(endDate)) {
    if (typeof uiAlert === "function") {
      await uiAlert("Fechas no válidas.", { title: "Error", type: "error" });
    } else {
      alert("Fechas no válidas.");
    }
    return false;
  }

  if (endDate < startDate) {
    if (typeof uiAlert === "function") {
      await uiAlert("La fecha de vuelta no puede ser anterior a la de ida.", {
        title: "Fechas inválidas",
        type: "warning",
      });
    } else {
      alert("La fecha de vuelta no puede ser anterior a la de ida.");
    }
    return false;
  }

  // Asegurar resultados geo para validar coherencia ciudad-país
  if (
    !resultadosGeo.length ||
    destination.toLowerCase() !== lastCityQuery.toLowerCase()
  ) {
    await buscarCiudad(destination);
  }

  const seleccion = (resultadosGeo || []).find((item) => item?.country === countryCode);
  if (!seleccion) {
    if (typeof uiAlert === "function") {
      await uiAlert("La ciudad no coincide con el país seleccionado.", {
        title: "Revisa el país",
        type: "warning",
      });
    } else {
      alert("La ciudad no coincide con el país seleccionado.");
    }
    return false;
  }

  uiState.trip.destination = destination;
  uiState.trip.country = countryCode;
  uiState.trip.lat = seleccion.lat ?? null;
  uiState.trip.lon = seleccion.lon ?? null;
  uiState.trip.startDate = startDate;
  uiState.trip.endDate = endDate;

  // Recalcular días
  const newDays = getDateRange(startDate, endDate);

  // Mantener actividades por fecha (solo si la key existe)
  const prevActivities = uiState.trip.activities || {};
  const nextActivities = {};
  newDays.forEach((d) => {
    nextActivities[d.key] = Array.isArray(prevActivities[d.key])
      ? [...prevActivities[d.key]]
      : [];
  });

  uiState.trip.days = newDays;
  uiState.trip.activities = nextActivities;

  fillDaySelect();
  return true;
}

function clearAllActivities() {
  const cleared = {};
  uiState.trip.days.forEach((d) => (cleared[d.key] = []));
  uiState.trip.activities = cleared;
}

/* =========================
   Guardar cambios
   ========================= */
async function saveChanges() {
  const viajes = getTravels();
  const idx = viajes.findIndex((v) => String(v.id) === String(uiState.tripId));

  if (idx === -1) {
    if (typeof uiAlert === "function") {
      await uiAlert("No se encontró el viaje a modificar.", {
        title: "Error",
        type: "error",
      });
    } else {
      alert("No se encontró el viaje a modificar.");
    }
    return;
  }

  const updated = {
    ...viajes[idx],
    destino: uiState.trip.destination,
    pais: uiState.trip.country,
    lat: uiState.trip.lat ?? viajes[idx].lat ?? null,
    lon: uiState.trip.lon ?? viajes[idx].lon ?? null,
    fechaInicio: uiState.trip.startDate.toISOString(),
    fechaFin: uiState.trip.endDate.toISOString(),
    dias: uiState.trip.days.map((d) => d.key),
    actividades: uiState.trip.activities,
    portada: uiState.trip.coverImageDataURL ?? viajes[idx].portada ?? null,
    actualizadoEn: new Date().toISOString(),
  };

  viajes[idx] = updated;
  saveTravels(viajes);

  if (typeof uiAlert === "function") {
    await uiAlert("¡Cambios guardados!", { title: "Listo", type: "success" });
  } else {
    alert("¡Cambios guardados!");
  }

  window.location.href = "../viajes/verViaje.html";
}

/* =========================
   Cargar viaje existente
   ========================= */
async function loadTripToEdit() {
  const id = localStorage.getItem("viajeSeleccionado");
  if (!id) {
    window.location.href = "../viajes.html";
    return;
  }

  const viajes = getTravels();
  const travel = viajes.find((v) => String(v.id) === String(id));
  if (!travel) {
    window.location.href = "../viajes.html";
    return;
  }

  uiState.tripId = String(id);
  uiState.original = travel;

  const destinoGuardado = travel.destino ?? travel.destination ?? "";
  const paisGuardado = travel.pais ?? travel.country ?? ""; // puede ser ES/FR o un texto viejo

  uiState.originalDestino = destinoGuardado;
  uiState.originalPais = paisGuardado;

  // DESTINO input
  const inpDestino = $("#destino");
  if (inpDestino) inpDestino.value = destinoGuardado;

  // País select: lo poblamos según ciudad guardada
  setSelectDefault();
  if (destinoGuardado) {
    await buscarCiudad(destinoGuardado);

    // Intentar setear por "value" (código ISO)
    const selPais = $("#paisDestino");
    if (selPais) {
      selPais.value = paisGuardado || "";

      // Si no encaja (porque paisGuardado era texto), intentamos casar por el label
      if (!selPais.value && paisGuardado) {
        const opts = [...selPais.options];
        const match = opts.find((o) =>
          o.textContent.toUpperCase().includes(String(paisGuardado).toUpperCase())
        );
        if (match) selPais.value = match.value;
      }

      lastCountrySelection = selPais.value || "";
    }
  } else {
    const selPais = $("#paisDestino");
    if (selPais) selPais.disabled = true;
  }

  // Fechas
  const start = new Date(travel.fechaInicio);
  const end = new Date(travel.fechaFin);

  if (uiState.datepickerStart) uiState.datepickerStart.setDate(start, { render: true });
  else $("#fechaIda").value = toKey(start);

  if (uiState.datepickerEnd) uiState.datepickerEnd.setDate(end, { render: true });
  else $("#fechaVuelta").value = toKey(end);

  // Portada
  const portada = travel.portada ?? travel.coverImageDataURL ?? null;
  if (portada) {
    uiState.trip.coverImageDataURL = portada;
    const prev = $("#previewWrapper");
    if (prev) prev.src = portada;
  }

  // Set state trip base
  uiState.trip.destination = destinoGuardado;
  uiState.trip.country = $("#paisDestino")?.value || paisGuardado || "";
  uiState.trip.lat = travel.lat ?? null;
  uiState.trip.lon = travel.lon ?? null;
  uiState.trip.startDate = start;
  uiState.trip.endDate = end;
  uiState.trip.days = getDateRange(start, end);

  // Normalizar actividades venga de donde venga
  const rawActs = getRawActivities(travel);
  const normalized = {};
  uiState.trip.days.forEach((d) => {
    normalized[d.key] = Array.isArray(rawActs[d.key]) ? [...rawActs[d.key]] : [];
  });

  uiState.trip.activities = normalized;

  // Snapshot + flag (esto arregla el “a veces sí / a veces no”)
  uiState.originalActivitiesSnapshot = cloneActivities(normalized);
  uiState.originalHadActivities = hasExistingActivities(normalized);

  fillDaySelect();
}

/* =========================
   Events
   ========================= */
document.addEventListener("DOMContentLoaded", async () => {
  // Datepicker
  const datepickerOptions = {
    format: "yyyy-mm-dd",
    autohide: true,
    language: "es",
  };

  if (typeof Datepicker !== "undefined") {
    uiState.datepickerStart = new Datepicker($("#fechaIda"), datepickerOptions);
    uiState.datepickerEnd = new Datepicker($("#fechaVuelta"), datepickerOptions);
  }

  // IMPORTANTE: blur del destino (para autocompletar países sin romper selección)
  $("#destino")?.addEventListener("blur", async () => {
    const ciudadActual = ($("#destino")?.value ?? "").trim();
    if (!ciudadActual) return;

    if (
      ciudadActual.toLowerCase() === lastCityQuery.toLowerCase() &&
      ($("#paisDestino")?.options?.length ?? 0) > 1
    ) {
      return;
    }

    lastCountrySelection = $("#paisDestino")?.value || lastCountrySelection || "";
    await buscarCiudad(ciudadActual);
  });

  // Guardar selección manual
  $("#paisDestino")?.addEventListener("change", () => {
    lastCountrySelection = $("#paisDestino")?.value || "";
  });

  // Back
  $("#buttonBack")?.addEventListener("click", (e) => {
    e.preventDefault();
    if (uiState.step === 1) window.location.href = "../viajes.html";
    else if (uiState.step === 2) showStep(1);
    else if (uiState.step === 3) showStep(2);
  });

  await loadTripToEdit();
  showStep(1);

  // Siguiente página (Step 1 -> Step 2) con confirmación bonita
  $("#primeraPagina")?.addEventListener("click", async () => {
    const ok = await validateStepOne();
    if (!ok) return;

    const changed = destinationChanged();
    const hadActs = uiState.originalHadActivities;

    if (changed && hadActs) {
      // Confirmación bonita (uiConfirm)
      let confirmOk = true;

      if (typeof uiConfirm === "function") {
        confirmOk = await uiConfirm(
          "Si cambias el país o la ciudad, se borrarán todas las actividades del viaje y tendrás que crearlas de nuevo.\n\n¿Quieres continuar?",
          {
            title: "Cambiaste el destino",
            type: "warning",
            okText: "Continuar y borrar",
            cancelText: "Cancelar",
            lockBackdrop: true,
            lockEsc: true,
          }
        );
      } else {
        confirmOk = confirm(
          "Si cambias el país o la ciudad, se borrarán todas las actividades del viaje.\n\n¿Quieres continuar?"
        );
      }

      if (!confirmOk) {
        // Restaurar inputs
        $("#destino").value = uiState.originalDestino;

        await buscarCiudad(uiState.originalDestino);

        // intentar restaurar país original (si era código)
        const sel = $("#paisDestino");
        if (sel) {
          sel.value = uiState.originalPais || "";

          // si era texto, intentar casar
          if (!sel.value && uiState.originalPais) {
            const opts = [...sel.options];
            const match = opts.find((o) =>
              o.textContent.toUpperCase().includes(String(uiState.originalPais).toUpperCase())
            );
            if (match) sel.value = match.value;
          }

          lastCountrySelection = sel.value || "";
        }

        // Restaurar actividades (muy importante)
        uiState.trip.activities = cloneActivities(uiState.originalActivitiesSnapshot);
        fillDaySelect();
        renderActivitiesList();

        return;
      }

      // Confirmó: borrar todas las actividades
      clearAllActivities();
    }

    showStep(2);
    renderActivitiesList();
  });

  // Paso 2
  $("#diaSelect")?.addEventListener("change", renderActivitiesList);
  $("#addActivityButton")?.addEventListener("click", addActivity);
  $("#buttonForm2")?.addEventListener("click", () => showStep(3));

  // Paso 3
  $("#portada")?.addEventListener("change", (e) =>
    handleCoverChange(e.target.files?.[0])
  );

  $("#btnGuardar")?.addEventListener("click", saveChanges);
});