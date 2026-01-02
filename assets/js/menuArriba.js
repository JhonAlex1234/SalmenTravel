const buttonHamburguer = document.querySelector("#hamburguer");
const buttonMenuClose = document.querySelector("#closeMenuButton");
const menu = document.querySelector("#menu");

buttonHamburguer.addEventListener("click", () => {
    menu.classList.add("show");
});

buttonMenuClose.addEventListener("click", () => {
    menu.classList.remove("show");
});