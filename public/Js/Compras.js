let carrito = JSON.parse(localStorage.getItem("carrito")) || [];

// --- MODAL ---
function showModal(mensaje, tipo = "success") {
  const overlay = document.getElementById("modalOverlay");
  const iconEl = document.getElementById("modalIcon");
  const msgEl = document.getElementById("modalMensaje");
  const btn = document.getElementById("modalBtn");

  iconEl.textContent = tipo === "success" ? "✓" : "!";
  iconEl.className = "modal-icon " + tipo;
  msgEl.textContent = mensaje;
  overlay.classList.add("active");

  const close = () => overlay.classList.remove("active");
  btn.onclick = close;
  overlay.onclick = (e) => e.target === overlay && close();
}
if (typeof window !== "undefined") {
  window.showModal = showModal;
  window.limpiarCarritoTrasPago = () => {
    carrito = [];
    localStorage.removeItem("carrito");
    renderCarrito();
    cargarProductosCompras();
  };
}

// --- TOAST ---
function mostrarToast(mensaje, tipo = "success") {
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
  setTimeout(() => toast.classList.remove("show"), 2500);
}

// --- SKELETON LOADING ---
function mostrarSkeleton(cantidad = 6) {
  const lista = document.getElementById("listaCompras");
  lista.innerHTML = "";
  for (let i = 0; i < cantidad; i++) {
    const card = document.createElement("div");
    card.className = "producto-card skeleton-card";
    card.innerHTML = `<div class="skeleton-img"></div><div class="skeleton-line"></div><div class="skeleton-line short"></div><div class="skeleton-btn"></div>`;
    lista.appendChild(card);
  }
}

// --- CARGAR PRODUCTOS (optimizado: DocumentFragment + batch) ---
async function cargarProductosCompras() {
  const lista = document.getElementById("listaCompras");
  mostrarSkeleton();

  try {
    const response = await fetch("/productos");
    const productos = await response.json();

    const fragment = document.createDocumentFragment();
    productos.forEach((prod, i) => {
      const card = document.createElement("div");
      card.className = "producto-card";
      card.style.animationDelay = `${i * 0.05}s`;
      card.innerHTML = `
        ${prod.imagen ? `<img src="${prod.imagen}" alt="${prod.nombre}" class="producto-img" loading="lazy">` : '<div class="producto-img placeholder"></div>'}
        <h3 class="producto-nombre">${escapeHtml(prod.nombre)}</h3>
        <p class="producto-descripcion">${escapeHtml(prod.descripcion)}</p>
        <p class="producto-precio">USD$ ${Number(prod.precio).toFixed(2)}</p>
        <p class="producto-cantidad">Disponible: ${prod.cantidad ?? "N/A"}</p>
        <button class="btn-comprar" ${prod.cantidad <= 0 ? "disabled" : ""}>Comprar</button>
      `;
      const btn = card.querySelector(".btn-comprar");
      btn.addEventListener("click", () => {
        if (prod.cantidad > 0) agregarAlCarrito(prod);
        else mostrarToast("Producto agotado", "error");
      });
      fragment.appendChild(card);
    });

    lista.innerHTML = "";
    lista.appendChild(fragment);
  } catch (error) {
    lista.innerHTML = '<p class="error-msg">No se pudieron cargar los productos</p>';
    mostrarToast("Error al cargar productos", "error");
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// --- AGREGAR AL CARRITO ---
function agregarAlCarrito(producto) {
  carrito.push(producto);
  localStorage.setItem("carrito", JSON.stringify(carrito));
  mostrarToast(`${producto.nombre} agregado al carrito`, "success");
  renderCarrito();
}

// --- RENDERIZAR CARRITO ---
function renderCarrito() {
  const carritoLista = document.getElementById("carritoLista");
  const carritoTotal = document.getElementById("carritoTotal");
  const badge = document.getElementById("carritoBadge");
  if (badge) badge.textContent = carrito.length;

  carritoLista.innerHTML = "";
  let totalPrecio = 0;

  carrito.forEach((prod, index) => {
    totalPrecio += parseFloat(prod.precio);
    const li = document.createElement("li");
    li.textContent = `${prod.nombre} - USD$ ${Number(prod.precio).toFixed(2)}`;
    li.addEventListener("click", () => {
      carrito.splice(index, 1);
      localStorage.setItem("carrito", JSON.stringify(carrito));
      renderCarrito();
      mostrarToast(`${prod.nombre} eliminado`, "error");
    });
    carritoLista.appendChild(li);
  });

  carritoTotal.textContent = `Total: USD$ ${totalPrecio.toFixed(2)} (${carrito.length} productos)`;
}

// --- FINALIZAR COMPRA (optimizado: Promise.all + agrupación) ---
async function finalizarCompra() {
  if (carrito.length === 0) {
    mostrarToast("Tu carrito está vacío", "error");
    return;
  }
  const finalizarBtn = document.getElementById("finalizarCompraBtn");
  finalizarBtn.disabled = true;
  finalizarBtn.textContent = "Procesando...";

  try {
    const agrupados = {};
    carrito.forEach(p => {
      if (!agrupados[p.id]) agrupados[p.id] = { ...p, count: 0 };
      agrupados[p.id].count++;
    });

    const updates = Object.values(agrupados).map(({ id, cantidad, count }) =>
      fetch(`/productos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cantidad: Math.max(0, cantidad - count) })
      })
    );

    await Promise.all(updates);

    carrito = [];
    localStorage.removeItem("carrito");
    renderCarrito();
    cargarProductosCompras();
    showModal("Compra finalizada. Inventario actualizado.", "success");
  } catch (error) {
    showModal("Error al actualizar inventario", "error");
  } finally {
    finalizarBtn.disabled = false;
    finalizarBtn.textContent = "Finalizar compra";
  }
}

// --- DOM READY ---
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
      mostrarToast("Sesión cerrada");
      setTimeout(() => window.location.href = "/", 800);
    });
  }

  carritoBtn?.addEventListener("click", () => {
    carritoPanel.classList.add("show");
    renderCarrito();
  });

  cerrarCarritoBtn?.addEventListener("click", () => carritoPanel.classList.remove("show"));

  finalizarCompraBtn?.addEventListener("click", finalizarCompra);

  vaciarCarritoBtn?.addEventListener("click", () => {
    if (carrito.length === 0) {
      mostrarToast("Carrito vacío", "error");
    } else {
      carrito = [];
      localStorage.removeItem("carrito");
      renderCarrito();
      mostrarToast("Carrito vaciado");
    }
  });

  renderCarrito();
  cargarProductosCompras();
});
