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
  viajes = viajes.filter(v => v.id !== id);
  saveTravels(viajes);
  showTravels();
}

function showParticularTravel(id) {
  localStorage.setItem("viajeSeleccionado", id);
  window.location.href = "viajes/verViaje.html";
}

function showTravels() {
  const container = document.querySelector(".InfoContenido");
  const travels = getTravels();

  container.innerHTML = "";

  if (travels.length === 0) {
    container.innerHTML = `
    <p class="empty-text">
      No hay viajes programados, ¡anímate a viajar y crea uno!
    </p>
  `;
  }

  travels.forEach(element => {
    const travelBox = document.createElement("div");
    travelBox.classList.add("travel-row");

    travelBox.innerHTML = `
    <div class="destino">
      <img class="flag"
     src="${element.portada || 'assets/images/placeholder-trip.png'}"
     alt="Portada de ${element.destino}">
      <strong>${element.destino}</strong>
    </div>

    <div>${formatDate(element.fechaInicio)}</div>
    <div>${formatDate(element.fechaFin)}</div>

    <div class="acciones">
      <button class="btn-edit">
        <img src="assets/images/pen.png" alt="Editar">
      </button>

      <button class="btn-delete">
        <img src="assets/images/trash.png" alt="Eliminar">
      </button>
    </div>
  `;

    travelBox.addEventListener("click", () => {
      showParticularTravel(element.id);
    });

    const deleteBtn = travelBox.querySelector(".btn-delete");
    deleteBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteTravel(element.id);
    });

    container.appendChild(travelBox);
  });
};