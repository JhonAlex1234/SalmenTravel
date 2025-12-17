document.addEventListener("DOMContentLoaded", cargarViaje);

function cargarViaje() {
    const id = localStorage.getItem("viajeSeleccionado");
    if (!id) return;

    const viajes = JSON.parse(localStorage.getItem("viajes")) || [];
    const travel = viajes.find(v => v.id === id);

    if (!travel) return;

    showTravel(travel);
}

function showTravel(travel) {
    document.querySelector(".tituloViaje").textContent =
        `Mi viaje a ${travel.destino} - ${capitalizar(travel.pais)}`;

    document.querySelector(".flag-grande").src =
        `/assets/CountryIcons/${travel.pais}.png`;

    document.querySelector(".fechasViaje").textContent =
        `${formatDate(travel.fechaInicio)} - ${formatDate(travel.fechaFin)}`;

    document.querySelector(".ciudad").textContent = travel.destino;
}

function formatDate(date) {
    return new Date(date).toLocaleDateString("es-ES");
}

function capitalizar(texto) {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}