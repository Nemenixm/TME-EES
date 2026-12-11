const form = document.querySelector("#login-form");
const errorElement = document.querySelector("#login-error");
const passwordInput = document.querySelector("#daily-password");

passwordInput.addEventListener("input", () => {
  passwordInput.value = passwordInput.value.replace(/[^0-9]/g, "").slice(0,6);
});

let submitting = false, resuming = false, resumeTimer;
async function resumeSession() {
  if(submitting||resuming)return;
  resuming=true;clearTimeout(resumeTimer);
  try {
    const r=await fetch("/api/auth/me",{cache:"no-store"});
    if(submitting)return;
    if(!r.ok){if(r.status!==401)resumeTimer=setTimeout(resumeSession,2500);return;}
    const data=await r.json();
    if(!submitting&&data.session?.role==="worker") location.replace("/registro");
  } catch { if(!submitting)resumeTimer=setTimeout(resumeSession,2500); } finally {resuming=false;}
}
resumeSession();
window.addEventListener("online",resumeSession);
window.addEventListener("pageshow",e=>{if(e.persisted)resumeSession();});
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submitting = true;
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
    submitting = false;
    button.disabled = false;
  }
});
