const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const paypal = require("@paypal/checkout-server-sdk"); // 🔹 SDK de PayPal

const app = express();

// Middleware
app.use(express.json());

// ✅ Servir toda la carpeta public (incluye public_Html y uploads)
app.use(express.static(path.join(__dirname, "public")));

// Configuración de multer para subir imágenes
const storage = multer.diskStorage({
  destination: path.join(__dirname, "public/uploads"),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// Conexión a MongoDB
mongoose.connect("mongodb://127.0.0.1:27017/ferrestock")
  .then(() => console.log("✅ Conectado a MongoDB"))
  .catch(err => console.error("❌ Error de conexión:", err));

// Modelos
const User = require("./models/User");
const Product = require("./models/Product");

// --- RUTAS ESTÁTICAS PARA HTML ---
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

// --- REGISTRO ---
app.post("/register", async (req, res) => {
  try {
    const { nombre, apellido, username, correo, password, nivel } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      nombre,
      apellido,
      username,
      correo,
      password: hashedPassword,
      nivel: nivel || "usuario"
    });

    await newUser.save();
    res.status(201).json({ message: "Usuario registrado correctamente ✅" });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Error al registrar usuario ❌" });
  }
});

// --- LOGIN ---
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });

    if (!user) return res.status(400).json({ message: "Usuario no encontrado ❌" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Contraseña incorrecta ❌" });

    res.json({
      message: "Login exitoso 🎉",
      user: {
        nombre: user.nombre,
        apellido: user.apellido,
        username: user.username,
        correo: user.correo,
        nivel: user.nivel,
        edad: user.edad,
        fechaNacimiento: user.fechaNacimiento,
        pais: user.pais,
        telefono: user.telefono,
        sexo: user.sexo
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error en el login ❌" });
  }
});

// --- ACTUALIZAR PERFIL ---
app.put("/perfil/:username", async (req, res) => {
  try {
    const { edad, fechaNacimiento, pais, telefono, correo, sexo } = req.body;

    const user = await User.findOneAndUpdate(
      { username: req.params.username },
      { edad, fechaNacimiento, pais, telefono, correo, sexo },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado ❌" });
    }

    res.json({ message: "Perfil actualizado correctamente ✅", user });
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

    const user = await User.findOneAndUpdate(
      { correo },
      { password: hashedPassword },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "Correo no encontrado ❌" });
    }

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
    const imagen = req.file ? `/uploads/${req.file.filename}` : null;

    const nuevoProducto = new Product({
      nombre,
      descripcion,
      precio,
      cantidad,
      referencia,
      imagen
    });

    await nuevoProducto.save();
    res.status(201).json({ message: "Producto agregado correctamente ✅", producto: nuevoProducto });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Error al agregar producto ❌" });
  }
});

// --- LISTAR PRODUCTOS ---
app.get("/productos", async (req, res) => {
  try {
    const productos = await Product.find();
    res.json(productos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al obtener productos ❌" });
  }
});

// --- ACTUALIZAR PRODUCTO ---
app.put("/productos/:id", async (req, res) => {
  try {
    const { descripcion, precio, cantidad } = req.body;
    const producto = await Product.findByIdAndUpdate(
      req.params.id,
      { descripcion, precio, cantidad },
      { new: true }
    );
    res.json({ message: "Producto actualizado ✅", producto });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Error al actualizar producto ❌" });
  }
});

// --- ELIMINAR PRODUCTO ---
app.delete("/productos/:id", async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ message: "Producto eliminado ✅" });
  } catch (error) {
    console.error(error);
    res.status(400).json({ message: "Error al eliminar producto ❌" });
  }
});

// --- INTEGRACIÓN PAYPAL SANDBOX ---
let environment = new paypal.core.SandboxEnvironment(
  "AYWDgLGRYS4WAPnnNQxnh_X_xHHzemB2esxEb0b9MRfqxbld0dBrnslk8zY6Rw38yyA0CdMOCYMfvHIz", // Client ID
  "ECXoYVq35qIzCvxzfpQKRJlJKpFWkeUbXFovCayQH_dkIjq-GuhkYekRAnII4qVR1Dez4gd2xeNiX9lY"  // Secret
);
let client = new paypal.core.PayPalHttpClient(environment);

// Crear orden
app.post("/create-order", async (req, res) => {
  const total = parseFloat(req.body.total).toFixed(2); // 🔹 asegurar formato correcto
  const request = new paypal.orders.OrdersCreateRequest();
  request.prefer("return=representation");
  request.requestBody({
    intent: "CAPTURE",
    purchase_units: [{
      amount: {
        currency_code: "USD",
        value: String(total) // 🔹 siempre string con dos decimales
      }
    }]
  });

  try {
    const order = await client.execute(request);
    res.json({ id: order.result.id });
  } catch (err) {
    console.error("❌ Error al crear orden:", err);
    res.status(500).send("Error al crear orden ❌");
  }
});

// Capturar orden
app.post("/capture-order", async (req, res) => {
  const { orderID } = req.body;
  const request = new paypal.orders.OrdersCaptureRequest(orderID);
  request.requestBody({});

  try {
    const capture = await client.execute(request);
    res.json(capture.result);
  } catch (err) {
    console.error("❌ Error al capturar pago:", err);
    res.status(500).send("Error al capturar pago ❌");
  }
});

// --- INICIAR SERVIDOR ---
const PORT = 3000;
app.listen(PORT, () => console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`));