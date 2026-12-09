const form = document.querySelector("#login-form");
const errorElement = document.querySelector("#login-error");
const passwordInput = document.querySelector("#daily-password");

passwordInput.addEventListener("input", () => {
  passwordInput.value = passwordInput.value.toUpperCase().replace(/[^A-Z2-9]/g, "");
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorElement.textContent = "";

  const button = form.querySelector("button");
  button.disabled = true;

  try {
    const response = await fetch("/api/auth/worker/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workerName: document.querySelector("#worker-name").value,
        password: passwordInput.value,
      }),
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "No se pudo iniciar sesión");

    window.location.href = "/registro";
  } catch (error) {
    errorElement.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
