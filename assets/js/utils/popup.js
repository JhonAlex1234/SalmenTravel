// utils/popup.js
(() => {
    const POPUP_ID = "uiPopupOverlay";

    function buildPopupDOM() {
        // overlay
        const overlay = document.createElement("div");
        overlay.id = POPUP_ID;
        overlay.className = "ui-popup-overlay hidden";
        overlay.setAttribute("aria-hidden", "true");

        // card
        const card = document.createElement("div");
        card.className = "ui-popup-card";
        card.setAttribute("role", "dialog");
        card.setAttribute("aria-modal", "true");

        // title
        const title = document.createElement("h3");
        title.className = "ui-popup-title";
        title.id = "uiPopupTitle";
        title.textContent = "Aviso";
        card.setAttribute("aria-labelledby", title.id);

        // message
        const message = document.createElement("p");
        message.className = "ui-popup-message";
        message.textContent = "";

        // actions
        const actions = document.createElement("div");
        actions.className = "ui-popup-actions";

        const btnCancel = document.createElement("button");
        btnCancel.type = "button";
        btnCancel.className = "ui-popup-btn cancel hidden";
        btnCancel.textContent = "Cancelar";

        const btnOk = document.createElement("button");
        btnOk.type = "button";
        btnOk.className = "ui-popup-btn ok";
        btnOk.textContent = "Aceptar";

        actions.appendChild(btnCancel);
        actions.appendChild(btnOk);

        card.appendChild(title);
        card.appendChild(message);
        card.appendChild(actions);

        overlay.appendChild(card);
        document.body.appendChild(overlay);

        return { overlay, card, title, message, btnOk, btnCancel };
    }

    function ensurePopup() {
        const existing = document.getElementById(POPUP_ID);
        if (existing) {
            // Cachear referencias
            return {
                overlay: existing,
                card: existing.querySelector(".ui-popup-card"),
                title: existing.querySelector(".ui-popup-title"),
                message: existing.querySelector(".ui-popup-message"),
                btnOk: existing.querySelector(".ui-popup-btn.ok"),
                btnCancel: existing.querySelector(".ui-popup-btn.cancel"),
            };
        }
        return buildPopupDOM();
    }

    function openPopup({ title, message, type, mode, okText, cancelText, lockBackdrop, lockEsc }) {
        const ui = ensurePopup();

        ui.card.dataset.type = type || "info";
        ui.title.textContent = title || (mode === "confirm" ? "Confirmación" : "Aviso");
        ui.message.textContent = message || "";

        ui.btnOk.textContent = okText || "Aceptar";
        ui.btnCancel.textContent = cancelText || "Cancelar";

        if (mode === "confirm") ui.btnCancel.classList.remove("hidden");
        else ui.btnCancel.classList.add("hidden");

        // flags de cierre
        ui.overlay.dataset.lockBackdrop = lockBackdrop ? "1" : "0";
        ui.overlay.dataset.lockEsc = lockEsc ? "1" : "0";

        ui.overlay.classList.remove("hidden");
        ui.overlay.setAttribute("aria-hidden", "false");

        // focus
        setTimeout(() => ui.btnOk.focus(), 0);

        return ui;
    }

    function closePopup(ui) {
        ui.overlay.classList.add("hidden");
        ui.overlay.setAttribute("aria-hidden", "true");
    }

    // Cerrar al click fuera
    document.addEventListener("click", (e) => {
        const overlay = document.getElementById(POPUP_ID);
        if (!overlay || overlay.classList.contains("hidden")) return;

        if (e.target === overlay && overlay.dataset.lockBackdrop !== "1") {
            const ok = overlay.querySelector(".ui-popup-btn.ok");
            ok && ok.click();
        }
    });

    // Escape
    document.addEventListener("keydown", (e) => {
        const overlay = document.getElementById(POPUP_ID);
        if (!overlay || overlay.classList.contains("hidden")) return;

        if (e.key === "Escape" && overlay.dataset.lockEsc !== "1") {
            const cancel = overlay.querySelector(".ui-popup-btn.cancel:not(.hidden)");
            const ok = overlay.querySelector(".ui-popup-btn.ok");
            (cancel || ok) && (cancel || ok).click();
        }
    });

    // API
    window.uiAlert = (message, opts = {}) => {
        return new Promise((resolve) => {
            const ui = openPopup({
                title: opts.title,
                message,
                type: opts.type || "info",
                mode: "alert",
                okText: opts.okText || "Aceptar",
                lockBackdrop: !!opts.lockBackdrop,
                lockEsc: !!opts.lockEsc,
            });

            const onOk = () => {
                ui.btnOk.removeEventListener("click", onOk);
                closePopup(ui);
                resolve(true);
            };

            ui.btnOk.addEventListener("click", onOk);
        });
    };

    window.uiConfirm = (message, opts = {}) => {
        return new Promise((resolve) => {
            const ui = openPopup({
                title: opts.title,
                message,
                type: opts.type || "warning",
                mode: "confirm",
                okText: opts.okText || "Sí",
                cancelText: opts.cancelText || "Cancelar",
                lockBackdrop: !!opts.lockBackdrop,
                lockEsc: !!opts.lockEsc,
            });

            const cleanup = () => {
                ui.btnOk.removeEventListener("click", onOk);
                ui.btnCancel.removeEventListener("click", onCancel);
                closePopup(ui);
            };

            const onOk = () => { cleanup(); resolve(true); };
            const onCancel = () => { cleanup(); resolve(false); };

            ui.btnOk.addEventListener("click", onOk);
            ui.btnCancel.addEventListener("click", onCancel);
        });
    };
})();