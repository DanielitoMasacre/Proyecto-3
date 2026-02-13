// --- Función para mostrar toast animado ---
function mostrarToast(mensaje, tipo = "success") {
  const toast = document.getElementById("toast");
  toast.textContent = mensaje;

  // Cambiar color según tipo
  toast.style.backgroundColor = tipo === "success" ? "#27ae60" : "#e74c3c";

  toast.className = "toast show";

  // Ocultar después de 3 segundos
  setTimeout(() => {
    toast.className = toast.className.replace("show", "");
  }, 3000);
}

// --- Lógica de login ---
const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async function(event) {
    event.preventDefault(); // ✅ evita recargar la página

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value.trim();

    try {
      const response = await fetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();
      console.log("Respuesta del servidor:", data); // depuración

      if (response.ok) {
        // ✅ Guardar usuario en localStorage
        localStorage.setItem("usuario", JSON.stringify(data.user));

        // ✅ Mostrar toast bonito
        mostrarToast(`Bienvenido ${data.user.nombre}`, "success");

        // ✅ Redirigir según nivel
        setTimeout(() => {
          if (data.user.nivel === "admin") {
            window.location.href = "/public_Html/Admin.html";
          } else {
            window.location.href = "Compras.html";
          }
        }, 1500);
      } else {
        mostrarToast(`❌ ${data.message}`, "error");
      }
    } catch (error) {
      mostrarToast("Error de conexión con el servidor ❌", "error");
      console.error(error);
    }
  });
}