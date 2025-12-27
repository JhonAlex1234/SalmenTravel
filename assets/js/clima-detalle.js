// Se coge una api_key generada en la web del tiempo y se pone como constante en el código.
const API_KEY = "fde5b67aba20a2fc496754068b88aaf3";
const ciudad = "Madrid"; // luego será dinámica

// Como OpenWeather devuelve códigos de icono, se ha decidido asignarlos a cada uno
// de los iconos creados para seguir la temática de la web de SalmenTravel+.
const ICON_MAP = {
    "01d": "sol.png",
    "01n": "luna.png",
    "02d": "sol_nubes.png",
    "02n": "sol_nubes.png",
    "03d": "nubes.png",
    "03n": "nubes.png",
    "04d": "nubes.png",
    "04n": "nubes.png",
    "09d": "lluvia.png",
    "09n": "lluvia.png",
    "10d": "lluvia.png",
    "10n": "lluvia.png",
    "11d": "tormenta.png",
    "11n": "tormenta.png",
    "13d": "nieve.png",
    "13n": "nieve.png"
};

// Se llama a la función de "obtenerCoordenadas", ya que para llamar a la API del clima,
// se necesita la latitud y longitud del lugar donde quiera ir el usuario, por lo que la
// API a la que se llama en esta función devuelve ambas variables.
obtenerCoordenadas(ciudad);

// Esta función se encarga de conseguir las coordenadas de la ciudad a la que el usuario desea ir,
// haciendo fetch de la API correspondiente.
function obtenerCoordenadas(ciudad) {
  fetch(`https://api.openweathermap.org/geo/1.0/direct?q=${ciudad}&limit=1&appid=${API_KEY}`)
    .then(res => res.json())
    .then(data => {
      if (!data.length) return;

      const { lat, lon } = data[0];
      obtenerClimaHoy(lat, lon);
      obtenerProximosDias(lat, lon);
    })
    .catch(console.error);
}

/*************************************
 * CLIMA DE HOY
 *************************************/
function obtenerClimaHoy(lat, lon) {
    fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&lang=es&appid=${API_KEY}`
    )
        .then(res => res.json())
        .then(pintarClimaHoy)
        .catch(console.error);
}

function pintarClimaHoy(data) {
    const icono = document.querySelector(".hoy-icon");
    const temperatura = document.querySelector(".hoy-temp");
    const estado = document.querySelector(".hoy-estado");
    const fecha = document.querySelector(".hoy-fecha");

    const iconCode = data.weather[0].icon;
    const descripcion = data.weather[0].description;

    const min = Math.round(data.main.temp_min);
    const max = Math.round(data.main.temp_max);

    const iconFile = ICON_MAP[iconCode] || "nubes.png";

    icono.src = `assets/images/iconos/${iconFile}`;
    icono.alt = descripcion;

    temperatura.textContent = `${min}° - ${max}°`;
    estado.textContent = capitalizar(descripcion);

    const hoy = new Date();
    const fechaFormateada = hoy.toLocaleDateString("es-ES", {
        weekday: "long",
        day: "numeric",
        month: "long"
    });

    fecha.textContent = capitalizar(fechaFormateada);
}

/*************************************
 * PRÓXIMOS DÍAS 
 *************************************/
function obtenerProximosDias(lat, lon) {
  fetch(
    `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&lang=es&appid=${API_KEY}`
  )
    .then(res => res.json())
    .then(pintarProximosDias)
    .catch(console.error);
}

function pintarProximosDias(data) {
    const container = document.querySelector(".proximos-content");
    container.innerHTML = "";

    const hoyTexto = new Date().toDateString();
    const dias = [];
    const diasVistos = new Set();

    // Seleccionamos un solo registro por día (excluyendo hoy)
    for (const item of data.list) {
        const fecha = new Date(item.dt * 1000);
        const diaTexto = fecha.toDateString();

        if (diaTexto !== hoyTexto && !diasVistos.has(diaTexto)) {
            diasVistos.add(diaTexto);
            dias.push(item);
        }

        if (dias.length === 4) break;
    }

    dias.forEach(dia => {
        const fecha = new Date(dia.dt * 1000);
        const nombreDia = capitalizar(
            fecha.toLocaleDateString("es-ES", { weekday: "long" })
        );

        const descripcion = dia.weather[0].description;
        const iconFile = ICON_MAP[dia.weather[0].icon] || "nubes.png";

        // CARD
        const card = document.createElement("div");
        card.classList.add("dia-card");

        // LABEL
        const label = document.createElement("div");
        label.classList.add("dia-label");
        label.textContent = nombreDia;

        // INNER
        const inner = document.createElement("div");
        inner.classList.add("dia-card-inner");

        // ICONO
        const img = document.createElement("img");
        img.src = `assets/images/iconos/${iconFile}`;
        img.alt = descripcion;

        // ESTADO DEL CIELO
        const estado = document.createElement("p");
        estado.classList.add("dia-estado");
        estado.textContent = capitalizar(descripcion);

        // TEMPERATURA
        const temp = document.createElement("p");
        temp.classList.add("dia-temp");
        temp.textContent = `${Math.round(dia.main.temp_min)}° -  ${Math.round(dia.main.temp_max)}°`;

        // ENSAMBLAR
        inner.appendChild(img);
        inner.appendChild(estado);
        inner.appendChild(temp);

        card.appendChild(label);
        card.appendChild(inner);
        container.appendChild(card);
    });
}

// Función que se usa para hacer que la primera letra de un string esté en mayúscula.
function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
