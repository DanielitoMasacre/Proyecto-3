let carrito = JSON.parse(localStorage.getItem("carrito")) || [];

// --- LISTAR PRODUCTOS EN COMPRAS ---
async function cargarProductosCompras() {
  try {
    const response = await fetch("/productos");
    const productos = await response.json();

    const lista = document.getElementById("listaCompras");
    lista.innerHTML = "";

    productos.forEach(prod => {
      const card = document.createElement("div");
      card.classList.add("producto-card");

      card.innerHTML = `
        ${prod.imagen ? `<img src="${prod.imagen}" alt="${prod.nombre}" class="producto-img">` : ""}
        <h3 class="producto-nombre">${prod.nombre}</h3>
        <p class="producto-descripcion">${prod.descripcion}</p>
        <p class="producto-precio">USD$ ${prod.precio}</p>
        <p class="producto-cantidad">Cantidad disponible: ${prod.cantidad || "N/A"}</p>
        <p class="producto-referencia">Ref: ${prod.referencia || "N/A"}</p>
        <button class="btn-comprar">Comprar</button>
      `;

      // ✅ Lógica del botón "Comprar"
      const btnComprar = card.querySelector(".btn-comprar");
      btnComprar.addEventListener("click", () => {
        if (prod.cantidad > 0) {
          agregarAlCarrito(prod);
        } else {
          mostrarToast("Este producto está agotado ❌", "error");
        }
      });

      lista.appendChild(card);
    });
  } catch (error) {
    console.error("Error al cargar productos en compras:", error);
    mostrarToast("❌ No se pudieron cargar los productos", "error");
  }
}

// --- AGREGAR AL CARRITO ---
function agregarAlCarrito(producto) {
  carrito.push(producto);
  localStorage.setItem("carrito", JSON.stringify(carrito));
  mostrarToast(`🛒 ${producto.nombre} agregado al carrito`, "success");
  renderCarrito();
}

// --- RENDERIZAR CARRITO ---
function renderCarrito() {
  const carritoLista = document.getElementById("carritoLista");
  const carritoTotal = document.getElementById("carritoTotal");
  carritoLista.innerHTML = "";

  let totalPrecio = 0;

  carrito.forEach((prod, index) => {
    totalPrecio += parseFloat(prod.precio);

    const li = document.createElement("li");
    li.textContent = `${prod.nombre} - USD$ ${prod.precio}`;
    li.addEventListener("click", () => {
      carrito.splice(index, 1);
      localStorage.setItem("carrito", JSON.stringify(carrito));
      renderCarrito();
      mostrarToast(`❌ ${prod.nombre} eliminado del carrito`, "error");
    });
    carritoLista.appendChild(li);
  });

  carritoTotal.textContent = `Total: USD$ ${totalPrecio.toFixed(2)} (${carrito.length} productos)`;
}

// --- BOTÓN DE CERRAR SESIÓN Y CARRITO ---
document.addEventListener("DOMContentLoaded", () => {
  const logoutBtn = document.getElementById("logoutBtn");
  const carritoBtn = document.getElementById("carritoBtn");
  const cerrarCarritoBtn = document.getElementById("cerrarCarritoBtn");
  const carritoPanel = document.getElementById("carritoPanel");
  const finalizarCompraBtn = document.getElementById("finalizarCompraBtn");
  const vaciarCarritoBtn = document.getElementById("vaciarCarritoBtn");

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.clear();
      sessionStorage.clear();
      mostrarToast("👋 Sesión cerrada correctamente", "success");
      setTimeout(() => {
        window.location.href = "/";
      }, 2000);
    });
  }

  carritoBtn.addEventListener("click", () => {
    carritoPanel.classList.add("show");
    renderCarrito();
  });

  cerrarCarritoBtn.addEventListener("click", () => {
    carritoPanel.classList.remove("show");
  });

  // --- FINALIZAR COMPRA (actualiza inventario en backend) ---
  finalizarCompraBtn.addEventListener("click", async () => {
    if (carrito.length === 0) {
      mostrarToast("⚠️ Tu carrito está vacío", "error");
    } else {
      try {
        for (const prod of carrito) {
          await fetch(`/productos/${prod._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              cantidad: prod.cantidad - 1 // ✅ descontar 1 por cada compra
            })
          });
        }

        mostrarToast("✅ Compra finalizada, inventario actualizado", "success");

        carrito = [];
        localStorage.removeItem("carrito");
        renderCarrito();
        cargarProductosCompras(); // refrescar lista
      } catch (error) {
        console.error("Error al finalizar compra:", error);
        mostrarToast("❌ Error al actualizar inventario", "error");
      }
    }
  });

  // --- VACIAR CARRITO ---
  if (vaciarCarritoBtn) {
    vaciarCarritoBtn.addEventListener("click", () => {
      if (carrito.length === 0) {
        mostrarToast("⚠️ Tu carrito ya está vacío", "error");
      } else {
        carrito = [];
        localStorage.removeItem("carrito");
        renderCarrito();
        mostrarToast("🗑️ Carrito vaciado correctamente", "success");
      }
    });
  }

  // ✅ Llamar al cargar la página
  cargarProductosCompras();
});

// --- TOAST ANIMADO ---
function mostrarToast(mensaje, tipo) {
  let toast = document.getElementById("toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "toast";
    toast.className = "toast";
    document.body.appendChild(toast);
  }

  toast.textContent = mensaje;
  toast.style.backgroundColor = tipo === "success" ? "#27ae60" : "#e74c3c";
  toast.className = "toast show";

  setTimeout(() => {
    toast.className = toast.className.replace("show", "");
  }, 3000);
}
