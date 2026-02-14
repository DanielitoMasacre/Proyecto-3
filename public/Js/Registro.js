document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("registerForm");

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault(); // ✅ Evita que la página se recargue

      // Obtener los valores del formulario
      const nombre = document.getElementById("nombre").value.trim();
      const apellido = document.getElementById("apellido").value.trim();
      const username = document.getElementById("newUsername").value.trim();
      const correo = document.getElementById("correo").value.trim();
      const password = document.getElementById("newPassword").value;
      const nivel = document.getElementById("nivel").value;

      try {
        const response = await fetch("/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nombre, apellido, username, correo, password, nivel })
        });

        const data = await response.json();
        if (!response.ok) console.error("Error registro:", data);

        if (response.ok) {
          alert(data.message); // Puedes reemplazar esto por un toast animado
          window.location.href = "/"; // Redirige al login
        } else {
          alert("❌ " + data.message);
        }
      } catch (error) {
        alert("❌ Error al conectar con el servidor");
        console.error(error);
      }
    });
  }
});