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
        lista.innerHTML = "";

        viajes.forEach(viaje => {
            const card = document.createElement("div");
            card.classList.add("viaje-card");

            card.innerHTML = `
                <div class="viaje-fechas pointer">
                    ${viaje.fechaInicio} - ${viaje.fechaFin}
                </div>

                <div class="viaje-card-inner pointer">
                    <div class="viaje-contenido pointer">
                        <div class="viaje-flag pointer">
                            <img src="${viaje.bandera}" alt="imagen_usuario">
                        </div>
                        <h3 class="viaje-destino pointer">${viaje.destino}</h3>
                    </div>
                </div>
            `;

            // Cuando el usuario haga click sobre alguna de las tarjetas,
            // se le va a redirigir a la página del clima del lugar en concreto que
            // este quiere obtener información.
            card.addEventListener("click", () => {
                localStorage.setItem("destinoClima", viaje.destino);
                window.location.href = "clima-detalle.html";
            });

            lista.appendChild(card);
        });
    }