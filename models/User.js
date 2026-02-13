const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  nombre: String,
  apellido: String,
  username: { type: String, unique: true },
  correo: String,
  password: String,
  nivel: { type: String, default: "usuario" },
  edad: Number,
  fechaNacimiento: Date,
  pais: String,
  telefono: String,
  sexo: String
});

module.exports = mongoose.model("User", userSchema);