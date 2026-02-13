// --- AGREGAR PRODUCTO ---
const productoForm = document.getElementById("productoForm");
if (productoForm) {
  productoForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const nombre = document.getElementById("nombre").value.trim();
    const descripcion = document.getElementById("descripcion").value.trim();
    const precio = parseFloat(document.getElementById("precio").value);
    const cantidad = parseInt(document.getElementById("cantidad").value);
    const imagenFile = document.getElementById("imagen").files[0];

    // ✅ Validaciones básicas
    if (!nombre || !descripcion || isNaN(precio) || isNaN(cantidad) || cantidad < 1) {
      alert("Por favor completa todos los campos correctamente ❌");
      return;
    }

    // ✅ Generar referencia aleatoria de 7 dígitos
    const referencia = Math.floor(1000000 + Math.random() * 9000000);

    // Usamos FormData para enviar archivo + datos
    const formData = new FormData();
    formData.append("nombre", nombre);
    formData.append("descripcion", descripcion);
    formData.append("precio", precio);
    formData.append("cantidad", cantidad);
    formData.append("referencia", referencia);
    if (imagenFile) {
      formData.append("imagen", imagenFile);
    }

    try {
      const response = await fetch("/productos", {
        method: "POST",
        body: formData
      });

      const data = await response.json();
      console.log("Respuesta al agregar producto:", data);

      if (response.ok) {
        alert("Producto agregado correctamente ✅");
        cargarProductos(); // refrescar lista
        productoForm.reset(); // limpiar formulario
      } else {
        alert(`Error ❌: ${data.message}`);
      }
    } catch (error) {
      alert("Error de conexión con el servidor ❌");
      console.error(error);
    }
  });
}

// --- LISTAR PRODUCTOS ---
async function cargarProductos() {
  try {
    const response = await fetch("/productos");
    if (!response.ok) throw new Error("Error al obtener productos");

    const productos = await response.json();
    const lista = document.getElementById("listaProductos");
    lista.innerHTML = "";

    productos.forEach(prod => {
      const fila = document.createElement("tr");
      fila.innerHTML = `
        <td>${prod.nombre}</td>
        <td>${prod.descripcion}</td>
        <td>$${prod.precio}</td>
        <td>${prod.cantidad ?? "N/A"}</td>
        <td>${prod.referencia ?? "N/A"}</td>
        <td>${prod.imagen ? `<img src="${prod.imagen}" alt="${prod.nombre}" width="80">` : ""}</td>
      `;
      lista.appendChild(fila);
    });
  } catch (error) {
    console.error("Error al cargar productos:", error);
  }
}

// ✅ Llamar al cargar la página
cargarProductos();

// --- BOTÓN DE PERFIL ---
const perfilBtn = document.getElementById("perfilBtn");
if (perfilBtn) {
  perfilBtn.addEventListener("click", () => {
    // ✅ Redirige a la página de perfil
    window.location.href = "Perfil.html";
  });
}

// --- BOTÓN DE CERRAR SESIÓN ---
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", () => {
    localStorage.clear();
    window.location.href = "Login-FerreStock.html";
  });
}