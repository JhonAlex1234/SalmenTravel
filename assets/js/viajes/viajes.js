document.addEventListener("DOMContentLoaded", showTravels);

function getTravels() {
  return JSON.parse(localStorage.getItem("viajes")) || [];
}

function saveTravels(travels) {
  localStorage.setItem("viajes", JSON.stringify(travels));
}

function formatDate(date) {
  return new Date(date).toLocaleDateString("es-ES");
}

function deleteTravel(id) {
  let viajes = getTravels();
  viajes = viajes.filter((v) => v.id !== id);
  saveTravels(viajes);
  showTravels();
}

function showParticularTravel(id) {
  localStorage.setItem("viajeSeleccionado", id);
  window.location.href = "viajes/verViaje.html";
}

function clearElement(el) {
  el.replaceChildren();
}

function createEmptyMessage() {
  const p = document.createElement("p");
  p.className = "empty-text";
  p.textContent = "No hay viajes programados, ¡anímate a viajar y crea uno!";
  return p;
}

function createActionButton(className, imgSrc, alt) {
  const btn = document.createElement("button");
  btn.className = className;

  const img = document.createElement("img");
  img.src = imgSrc;
  img.alt = alt;

  btn.appendChild(img);
  return btn;
}

function editTravel(id) {
  localStorage.setItem("viajeSeleccionado", String(id));
  window.location.href = "viajes/modificarViaje.html";
}


function createTravelRow(travel) {
  const travelBox = document.createElement("div");
  travelBox.classList.add("travel-row");

  // Destino (img + strong)
  const destino = document.createElement("div");
  destino.className = "destino";

  const flag = document.createElement("img");
  flag.className = "flag";
  flag.src = travel.portada || "assets/images/placeholder-trip.png";
  flag.alt = `Portada de ${travel.destino}`;

  const strong = document.createElement("strong");
  strong.textContent = travel.destino;

  destino.append(flag, strong);

  // Fechas
  const inicio = document.createElement("div");
  inicio.textContent = formatDate(travel.fechaInicio);

  const fin = document.createElement("div");
  fin.textContent = formatDate(travel.fechaFin);

  // Acciones
  const acciones = document.createElement("div");
  acciones.className = "acciones";

  const editBtn = createActionButton("btn-edit", "assets/images/pen.png", "Editar");
  const deleteBtn = createActionButton("btn-delete", "assets/images/trash.png", "Eliminar");

  // Listeners
  travelBox.addEventListener("click", () => showParticularTravel(travel.id));

  deleteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    deleteTravel(travel.id);
  });

  editBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        editTravel(travel.id);
    });

  acciones.append(editBtn, deleteBtn);

  // Montaje final
  travelBox.append(destino, inicio, fin, acciones);

  return travelBox;
}

function showTravels() {
  const container = document.querySelector(".InfoContenido");
  const travels = getTravels();

  clearElement(container);

  if (travels.length === 0) {
    container.appendChild(createEmptyMessage());
    return;
  }

  travels.forEach((travel) => {
    container.appendChild(createTravelRow(travel));
  });
}
