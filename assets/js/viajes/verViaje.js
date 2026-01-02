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

    const img = document.querySelector(".flag-grande");

    if (travel.portada) {
        img.src = travel.portada;          // Base64 de la portada
    } else {
        img.src = "../assets/images/placeholder-trip.png"; // Imagen por defecto
    }

    img.alt = `Portada de ${travel.destino}`;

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