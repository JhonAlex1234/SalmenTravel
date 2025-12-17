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
    <img 
      class="flag"
      src="assets/CountryIcons/${element.pais}.png"
      alt="Bandera de ${element.pais}"
    >
    <strong>${element.destino}</strong>
  </div>

  <div>${formatDate(element.fechaInicio)}</div>
  <div>${formatDate(element.fechaFin)}</div>

  <div class="acciones">
    <button onclick="showParticularTravel('${element.id}')"><img src="assets/images/eye.png" alt="Ver"></button>
    <button><img src="assets/images/pen.png" alt="Editar"></button>
    <button onclick="eliminarViaje('${element.id}')">
      <img src="assets/images/trash.png" alt="Eliminar">
    </button>
  </div>
`;

        container.appendChild(travelBox);
    });
}

function showParticularTravel(id) {
    localStorage.setItem("viajeSeleccionado", id);
    window.location.href = "viajes/verViaje.html";
}

function eliminarViaje(id) {
    let viajes = getTravels();
    viajes = viajes.filter(v => v.id !== id);
    saveTravels(viajes);
    showTravels();
}