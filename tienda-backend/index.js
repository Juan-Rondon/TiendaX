import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

// Ruta de prueba
app.get('/api/productos', (req, res) => {
  res.json([
    { id: 1, nombre: 'Producto 1', precio: 100 },
    { id: 2, nombre: 'Producto 2', precio: 200 }
  ]);
});

app.listen(3000, () => {
  console.log('Servidor corriendo en http://localhost:3000');
});