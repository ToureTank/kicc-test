(() => {
  const input = document.getElementById("location-area");
  const details = document.querySelector(".location-details");
  let selectedLocation = "";

  input.addEventListener("input", () => {
    selectedLocation = input.value.trim().slice(0, 80);
  });

  details.addEventListener("toggle", () => {
    if (details.open) input.focus({ preventScroll: true });
  });

  window.getLocationLabel = () => selectedLocation || null;
  window.clearLocationLabel = () => {
    selectedLocation = "";
    input.value = "";
    details.open = false;
  };
})();
