require("dotenv").config();
const express = require("express");
const path = require("path");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const paypal = require("@paypal/checkout-server-sdk");

const { supabase } = require("./config/supabase");
const app = express();

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Multer en memoria para subir a Supabase Storage
const upload = multer({ storage: multer.memoryStorage() });

// Helper: mapear usuario de DB (snake_case) a respuesta API (camelCase)
function mapUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    nombre: user.nombre,
    apellido: user.apellido,
    username: user.username,
    correo: user.correo,
    nivel: user.nivel,
    edad: user.edad,
    fechaNacimiento: user.fecha_nacimiento,
    pais: user.pais,
    telefono: user.telefono,
    sexo: user.sexo
  };
}

// Helper: mapear producto de DB para incluir id
function mapProduct(prod) {
  if (!prod) return null;
  return { ...prod, id: prod.id };
}

// --- RUTAS ESTÁTICAS ---
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public/public_Html/Login-FerreStock.html"));
});
app.get("/Registro.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public/public_Html/Registro.html"));
});
app.get("/Compras.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public/public_Html/Compras.html"));
});
app.get("/CambioDeClave.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public/public_Html/CambioDeClave.html"));
});

// --- TEST SUPABASE (quitar en producción) ---
app.get("/test-supabase", async (req, res) => {
  try {
    const { data, error } = await supabase.from("users").select("id").limit(1);
    if (error) return res.json({ ok: false, error: error.message, code: error.code, details: error.details });
    res.json({ ok: true, message: "Supabase conectado correctamente" });
  } catch (e) {
    res.json({ ok: false, error: e.message });
  }
});

// --- REGISTRO ---
app.post("/register", async (req, res) => {
  try {
    const { nombre, apellido, username, correo, password, nivel } = req.body;

    if (!username?.trim() || !correo?.trim() || !password) {
      return res.status(400).json({ message: "Usuario, correo y contraseña son obligatorios ❌" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const { data, error } = await supabase.from("users").insert({
      nombre: nombre || null,
      apellido: apellido || null,
      username: username.trim(),
      correo: correo.trim(),
      password: hashedPassword,
      nivel: nivel || "usuario"
    }).select().single();

    if (error) {
      if (error.code === "23505") return res.status(400).json({ message: "Username o correo ya existen ❌" });
      if (error.code === "42P01") return res.status(500).json({ message: "Tabla 'users' no existe. Ejecuta supabase/schema.sql en Supabase ❌" });
      if (error.code === "PGRST301" || error.message?.includes("Row Level Security")) return res.status(500).json({ message: "Revisa que uses SUPABASE_SERVICE_KEY (no anon) en .env ❌" });
      console.error("Supabase register error:", error);
      const msg = error.message || error.details || error.hint || "Error al registrar usuario";
      return res.status(400).json({ message: msg });
    }
    res.status(201).json({ message: "Usuario registrado correctamente ✅" });
  } catch (error) {
    console.error("Register error:", error);
    const msg = error.message || error.details || (typeof error === "object" ? JSON.stringify(error) : String(error));
    res.status(400).json({ message: msg || "Error al registrar usuario ❌" });
  }
});

// --- LOGIN ---
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const { data: user, error } = await supabase.from("users").select("*").eq("username", username).single();

    if (error || !user) return res.status(400).json({ message: "Usuario no encontrado ❌" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Contraseña incorrecta ❌" });

    res.json({ message: "Login exitoso 🎉", user: mapUser(user) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error en el login ❌" });
  }
});

// --- ACTUALIZAR PERFIL ---
app.put("/perfil/:username", async (req, res) => {
  try {
    const { edad, fechaNacimiento, pais, telefono, correo, sexo } = req.body;
    const updates = {
      edad: edad ? parseInt(edad) : null,
      fecha_nacimiento: fechaNacimiento || null,
      pais: pais || null,
      telefono: telefono || null,
      correo: correo || null,
      sexo: sexo || null
    };

    const { data: user, error } = await supabase
      .from("users")
      .update(updates)
      .eq("username", req.params.username)
      .select()
      .single();

    if (error || !user) return res.status(404).json({ message: "Usuario no encontrado ❌" });
    res.json({ message: "Perfil actualizado correctamente ✅", user: mapUser(user) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al actualizar perfil ❌" });
  }
});

// --- CAMBIAR CONTRASEÑA ---
app.put("/cambiar-clave", async (req, res) => {
  try {
    const { correo, nuevaPassword } = req.body;
    const hashedPassword = await bcrypt.hash(nuevaPassword, 10);

    const { data: user, error } = await supabase
      .from("users")
      .update({ password: hashedPassword })
      .eq("correo", correo)
      .select()
      .single();

    if (error || !user) return res.status(404).json({ message: "Correo no encontrado ❌" });
    res.json({ message: "Contraseña actualizada correctamente ✅" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al cambiar contraseña ❌" });
  }
});

// --- AGREGAR PRODUCTO ---
app.post("/productos", upload.single("imagen"), async (req, res) => {
  try {
    const { nombre, descripcion, precio, cantidad, referencia } = req.body;
    let imagenUrl = null;

    if (req.file) {
      const ext = path.extname(req.file.originalname) || ".jpg";
      const fileName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      const { data, error } = await supabase.storage
        .from("productos")
        .upload(fileName, req.file.buffer, { contentType: req.file.mimetype, upsert: false });

      if (!error) {
        const { data: urlData } = supabase.storage.from("productos").getPublicUrl(data.path);
        imagenUrl = urlData.publicUrl;
      }
    }

    const { data: producto, error } = await supabase.from("products").insert({
      nombre,
      descripcion,
      precio: parseFloat(precio),
      cantidad: parseInt(cantidad),
      referencia,
      imagen: imagenUrl
    }).select().single();

    if (error) throw error;
    res.status(201).json({ message: "Producto agregado correctamente ✅", producto: mapProduct(producto) });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Error al agregar producto ❌" });
  }
});

// --- LISTAR PRODUCTOS ---
app.get("/productos", async (req, res) => {
  try {
    const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener productos ❌" });
  }
});

// --- ACTUALIZAR PRODUCTO ---
app.put("/productos/:id", async (req, res) => {
  try {
    const { descripcion, precio, cantidad } = req.body;
    const updates = {};
    if (descripcion !== undefined) updates.descripcion = descripcion;
    if (precio !== undefined) updates.precio = parseFloat(precio);
    if (cantidad !== undefined) updates.cantidad = parseInt(cantidad);

    const { data, error } = await supabase
      .from("products")
      .update(updates)
      .eq("id", req.params.id)
      .select()
      .single();

    if (error || !data) return res.status(404).json({ message: "Producto no encontrado ❌" });
    res.json({ message: "Producto actualizado ✅", producto: mapProduct(data) });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Error al actualizar producto ❌" });
  }
});

// --- ELIMINAR PRODUCTO ---
app.delete("/productos/:id", async (req, res) => {
  try {
    const { error } = await supabase.from("products").delete().eq("id", req.params.id);
    if (error) throw error;
    res.json({ message: "Producto eliminado ✅" });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Error al eliminar producto ❌" });
  }
});

// --- PAYPAL ---
const paypalClientId = process.env.PAYPAL_CLIENT_ID;
const paypalSecret = process.env.PAYPAL_CLIENT_SECRET;
let paypalClient = null;
if (paypalClientId && paypalSecret) {
  const environment = new paypal.core.SandboxEnvironment(paypalClientId, paypalSecret);
  paypalClient = new paypal.core.PayPalHttpClient(environment);
}

app.post("/create-order", async (req, res) => {
  if (!paypalClient) return res.status(500).json({ message: "PayPal no configurado" });
  const total = parseFloat(req.body.total).toFixed(2);
  const request = new paypal.orders.OrdersCreateRequest();
  request.prefer("return=representation");
  request.requestBody({
    intent: "CAPTURE",
    purchase_units: [{ amount: { currency_code: "USD", value: String(total) } }]
  });
  try {
    const order = await paypalClient.execute(request);
    res.json({ id: order.result.id });
  } catch (err) {
    console.error("Error al crear orden:", err);
    res.status(500).send("Error al crear orden ❌");
  }
});

app.post("/capture-order", async (req, res) => {
  if (!paypalClient) return res.status(500).json({ message: "PayPal no configurado" });
  const { orderID } = req.body;
  const request = new paypal.orders.OrdersCaptureRequest(orderID);
  request.requestBody({});
  try {
    const capture = await paypalClient.execute(request);
    res.json(capture.result);
  } catch (err) {
    console.error("Error al capturar pago:", err);
    res.status(500).send("Error al capturar pago ❌");
  }
});

// --- INICIAR SERVIDOR ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor en http://localhost:${PORT}`);
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
    console.warn("⚠️ Configura SUPABASE_URL y SUPABASE_SERVICE_KEY en .env");
  }
});
