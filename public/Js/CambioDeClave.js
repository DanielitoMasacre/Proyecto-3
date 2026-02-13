document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("cambioClaveForm");
  const toast = document.getElementById("toast");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const correo = document.getElementById("correo").value.trim();
    const nuevaPassword = document.getElementById("nuevaPassword").value.trim();

    if (!correo || !nuevaPassword) {
      mostrarToast("⚠️ Debes llenar todos los campos", "error");
      return;
    }

    try {
      const response = await fetch("/cambiar-clave", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo, nuevaPassword })
      });

      const result = await response.json();

      if (response.ok) {
        mostrarToast("✅ " + result.message, "success");
        setTimeout(() => {
          window.location.href = "/"; // redirige al login
        }, 2000);
      } else {
        mostrarToast("❌ " + result.message, "error");
      }
    } catch (error) {
      console.error(error);
      mostrarToast("❌ Error al conectar con el servidor", "error");
    }
  });

  function mostrarToast(mensaje, tipo) {
    toast.textContent = mensaje;
    toast.style.backgroundColor = tipo === "success" ? "#27ae60" : "#e74c3c";
    toast.className = "toast show";
    setTimeout(() => {
      toast.className = toast.className.replace("show", "");
    }, 3000);
  }
});