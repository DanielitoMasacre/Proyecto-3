document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("perfilForm");

  // Cargar datos del usuario desde localStorage
  const usuario = JSON.parse(localStorage.getItem("usuario"));
  if (!usuario) {
    alert("⚠️ No se encontró información del usuario. Redirigiendo al login...");
    window.location.href = "/";
    return;
  }

  // Prellenar campos si ya existen
  document.getElementById("correo").value = usuario.correo || "";
  document.getElementById("edad").value = usuario.edad || "";
  document.getElementById("fechaNacimiento").value = usuario.fechaNacimiento
    ? new Date(usuario.fechaNacimiento).toISOString().split("T")[0]
    : "";
  document.getElementById("pais").value = usuario.pais || "";
  document.getElementById("telefono").value = usuario.telefono || "";
  document.getElementById("sexo").value = usuario.sexo || "";

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const datos = {
      edad: document.getElementById("edad").value,
      fechaNacimiento: document.getElementById("fechaNacimiento").value,
      pais: document.getElementById("pais").value,
      telefono: document.getElementById("telefono").value,
      correo: document.getElementById("correo").value,
      sexo: document.getElementById("sexo").value
    };

    try {
      const response = await fetch(`/perfil/${usuario.username}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
      });

      const result = await response.json();

      if (response.ok) {
        alert("✅ Perfil actualizado correctamente");
        localStorage.setItem("usuario", JSON.stringify(result.user));
      } else {
        alert("❌ " + result.message);
      }
    } catch (error) {
      console.error(error);
      alert("❌ Error al conectar con el servidor");
    }
  });
});