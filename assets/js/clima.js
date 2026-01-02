// Aquí tengo que modificar el id, ya que desconozco cual es el id de cuando se añade un viaje.
const viajes = JSON.parse(localStorage.getItem("viajes")) || [];
const noViajes = document.getElementById("no-viajes");
const conViajes = document.getElementById("con-viajes");

if (viajes.length === 0) {
    noViajes.classList.remove("hidden");
    conViajes.classList.add("hidden");
} else {
    noViajes.classList.add("hidden");
    conViajes.classList.remove("hidden");
    pintarViajes(viajes);
}

function pintarViajes(viajes) {
    const lista = document.getElementById("viajesLista");
    lista.innerHTML = ""; // limpiar contenedor 

    viajes.forEach(viaje => {

        /* CARD */
        const card = document.createElement("div");
        card.classList.add("viaje-card");

        /* FECHAS */
        const fechas = document.createElement("div");
        fechas.classList.add("viaje-fechas", "pointer");
        fechas.textContent =
            `${formatDate(viaje.fechaInicio)} - ${formatDate(viaje.fechaFin)}`;

        /* CARD INNER */
        const inner = document.createElement("div");
        inner.classList.add("viaje-card-inner", "pointer");

        /* CONTENIDO */
        const contenido = document.createElement("div");
        contenido.classList.add("viaje-contenido", "pointer");

        /* FLAG / IMAGEN */
        const flagWrapper = document.createElement("div");
        flagWrapper.classList.add("viaje-flag", "pointer");

        const img = document.createElement("img");
        img.src = viaje.portada || "assets/images/placeholder-trip.png";
        img.alt = `Portada de ${viaje.destino}`;

        flagWrapper.appendChild(img);

        /* DESTINO */
        const titulo = document.createElement("h3");
        titulo.classList.add("viaje-destino", "pointer");
        titulo.textContent = viaje.destino;

        /* ENSAMBLAR */
        contenido.appendChild(flagWrapper);
        contenido.appendChild(titulo);

        inner.appendChild(contenido);

        card.appendChild(fechas);
        card.appendChild(inner);

        /* CLICK → clima-detalle */
        card.addEventListener("click", () => {
            localStorage.setItem(
                "destinoClima",
                JSON.stringify({
                    ciudad: viaje.destino,
                    pais: viaje.pais,
                    lat: viaje.lat,
                    lon: viaje.lon
                })
            );

            window.location.href = "clima-detalle.html";
        });

        lista.appendChild(card);
    });
}


function formatDate(date) {
    return new Date(date).toLocaleDateString("es-ES", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}