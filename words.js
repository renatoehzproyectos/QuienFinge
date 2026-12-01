// Base de palabras. Añade más a cualquier categoría; "Mixto" las combina todas.
export const WORDS = {
  Objetos: ['Paraguas', 'Bolsa de maquillaje', 'Llaves', 'Mochila', 'Cepillo de dientes', 'Reloj', 'Lámpara', 'Tijeras', 'Almohada', 'Espejo', 'Gafas de sol', 'Billetera', 'Escoba', 'Silla', 'Candado', 'Termo', 'Peine', 'Toalla', 'Cuaderno', 'Bicicleta'],
  Comida: ['Helado', 'Pizza', 'Tortilla de patatas', 'Paella', 'Chocolate', 'Sandía', 'Empanada', 'Tacos', 'Pan tostado', 'Churros', 'Ensalada', 'Sopa', 'Hamburguesa', 'Palomitas', 'Queso', 'Galletas', 'Café', 'Sushi', 'Arepa', 'Flan'],
  Animales: ['Dinosaurio', 'Elefante', 'Pingüino', 'Jirafa', 'Delfín', 'Mariposa', 'Cocodrilo', 'Búho', 'Tortuga', 'Pulpo', 'Canguro', 'Loro', 'Caballo', 'Murciélago', 'Ardilla', 'Tiburón', 'Gato', 'Hormiga', 'Oso panda', 'Camello'],
  Lugares: ['Aeropuerto', 'Biblioteca', 'Playa', 'Hospital', 'Cine', 'Supermercado', 'Gimnasio', 'Museo', 'Estadio', 'Zoológico', 'Estación de tren', 'Parque de atracciones', 'Panadería', 'Escuela', 'Piscina', 'Montaña', 'Farmacia', 'Castillo', 'Desierto', 'Hotel'],
  Profesiones: ['Bombero', 'Astronauta', 'Payaso', 'Cocinero', 'Piloto', 'Dentista', 'Detective', 'Carpintero', 'Cartero', 'Mago', 'Veterinario', 'Peluquero', 'Arquitecto', 'Fotógrafo', 'Cantante', 'Jardinero', 'Mecánico', 'Pintor', 'Enfermera', 'Bibliotecario'],
  Tecnología: ['Auriculares', 'Teléfono móvil', 'Robot', 'Cargador', 'Videojuego', 'Ordenador portátil', 'Cámara de fotos', 'Altavoz', 'Teclado', 'Dron', 'Televisión', 'Wifi', 'Impresora', 'Reloj inteligente', 'Ratón', 'Satélite', 'Linterna', 'Mando a distancia', 'Pantalla', 'Batería'],
};

export const CATEGORIES = ['Mixto', ...Object.keys(WORDS)];

export function poolFor(category) {
  const all = Object.values(WORDS).flat();
  const list = category === 'Mixto' || !WORDS[category] ? all : WORDS[category];
  return [...new Set(list)];
}
