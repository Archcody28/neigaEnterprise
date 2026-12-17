
import { API_BASE } from "./config.js";

let toastTimeout;

export function showToast({ name, price, image }) {
  const toast = document.getElementById("toast");
  if (!toast) return;

  const finalImage = image
    ? image.startsWith("http")
      ? image
      : `${API_BASE}${image.startsWith("/") ? "" : "/"}${image}`
    : "assets/images/placeholder.jpg";

  toast.innerHTML = `
    <div class="toast-inner">
      <img src="${finalImage}" class="toast-img" alt="${name}" />
      <div class="toast-info">
        <strong>${name}</strong>
        <span>$${price}</span>
      </div>
      <div class="toast-check">✓</div>
    </div>
  `;

  toast.classList.add("show");

  playSound();

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// Subtle notification sound
function playSound() {
  const audio = new Audio("assets/sounds/add.mp3");
  audio.volume = 0.2;
  audio.play().catch(() => {});
}
