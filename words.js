// Base de palabras en español de Chile, pensada para adultos. "Mixto" elige primero una categoría al azar y luego una palabra de ella.
// Añade más a cualquier categoría. Los "Años" sirven para que cada uno diga qué pasó ese año.
export const WORDS = {
  Años: ['2009', '2010', '2011', '2012', '2013', '2014', '2015', '2016', '2017', '2018', '2019', '2020', '2021', '2022'],
  Fútbol: ['Messi', 'Cristiano Ronaldo', 'Neymar', 'Mbappé', 'Maradona', 'Pelé', 'Alexis Sánchez', 'Arturo Vidal', 'Claudio Bravo', 'Gary Medel', 'Marcelo Bielsa', 'Iván Zamorano', 'Marcelo Salas', 'Zidane', 'Ronaldinho', 'Iniesta', 'Xavi', 'Benzema', 'Luis Suárez', 'James Rodríguez', 'Falcao', 'Haaland', 'Modric', 'Zlatan', 'Mundial de Sudáfrica', 'Mundial de Brasil', 'Mundial de Rusia', 'Mundial de Qatar', 'Copa América 2015', 'Copa América 2016', 'Champions League', 'Copa Libertadores', 'Real Madrid', 'Barcelona', 'Selección argentina', 'Selección chilena', 'Selección de Brasil', 'Clásico', 'VAR', 'Penal', 'Chilena', 'Gol olímpico', 'Hat-trick', 'Remontada', 'Final del Mundial', 'Camp Nou', 'Maracaná', 'Bernabéu', 'Estadio Nacional', 'Tanda de penales'],
  Marcas: ['Apple', 'Samsung', 'Nike', 'Adidas', 'Coca-Cola', 'McDonald\'s', 'Starbucks', 'Uber', 'Rappi', 'PedidosYa', 'Falabella', 'Lider', 'Jumbo', 'Sodimac', 'Copec', 'Entel', 'Movistar', 'Mercado Libre', 'Amazon', 'Tesla', 'Ferrari', 'Zara', 'IKEA', 'Google', 'Instagram', 'WhatsApp', 'Burger King', 'Pepsi', 'Cuenta RUT', 'Banco de Chile', 'Metro', 'Cabify', 'Easy', 'Paris', 'Ripley', 'Tricot', 'Colun', 'Soprole', 'Nestlé', 'Lipigas'],
  Chile: ['Completo', 'Palta', 'Sopaipillas', 'Empanada de pino', 'Mote con huesillo', 'Marraqueta', 'Cazuela', 'Pastel de choclo', 'Porotos con riendas', 'Charquicán', 'Once', 'Asado', 'Choripán', 'Humitas', 'Curanto', 'Anticuchos', 'Berlín', 'Calzones rotos', 'Manjar', 'Alfajor', 'Chorrillana', 'Machas a la parmesana', 'Pisco sour', 'Cola de mono', 'Terremoto', 'Pebre', 'Pan con palta', 'Cueca', 'Fiestas Patrias', 'Fonda', 'Volantín', 'Empanadas fritas', 'Cordillera de los Andes', 'Metro de Santiago', 'Micro', 'Santiago', 'Valparaíso', 'Viña del Mar', 'Torres del Paine', 'Isla de Pascua', 'Moai', 'Desierto de Atacama', 'Patagonia', 'Cerro San Cristóbal', 'Mercado Central', 'La Vega', 'Copihue', 'Huaso', 'Rodeo', 'Carabineros', 'Tarjeta Bip', 'Kiosco', 'Feria libre', 'Completo italiano', 'Lomito', 'Barros Luco', 'Arroz con leche', 'Leche asada', 'Tortilla de rescoldo', 'Pan amasado', 'Chancho en piedra', 'Ají', 'Merkén', 'La Roja', 'Volcán Villarrica', 'Chiloé', 'Palafitos', 'Lago Llanquihue', 'Carretera Austral', 'Pucón', 'La Serena', 'Concepción', 'Punta Arenas', 'San Pedro de Atacama', 'Cajón del Maipo', 'Cerro Santa Lucía', 'Costanera Center', 'Teletón', 'Festival de Viña', 'Pan de pascua', 'Viejito Pascuero', 'Estadio Nacional'],
  Comida: ['Helado', 'Pizza', 'Paella', 'Chocolate', 'Sandía', 'Empanada', 'Tacos', 'Tostadas', 'Churros', 'Ensalada', 'Sopa', 'Hamburguesa', 'Cabritas', 'Queso', 'Galletas', 'Café', 'Sushi', 'Flan', 'Tallarines', 'Arroz', 'Pollo asado', 'Papas fritas', 'Puré de papas', 'Lentejas', 'Porotos', 'Huevo frito', 'Jamón', 'Mantequilla', 'Mermelada', 'Yogurt', 'Leche', 'Cereal', 'Torta', 'Pastel', 'Dulces', 'Chicle', 'Manzana', 'Plátano', 'Naranja', 'Frutilla', 'Uva', 'Durazno', 'Limón', 'Piña', 'Cereza', 'Tomate', 'Zanahoria', 'Cebolla', 'Choclo', 'Lechuga', 'Zapallo', 'Pescado frito', 'Camarones', 'Salchicha', 'Milanesa', 'Lasaña', 'Panqueques', 'Waffles', 'Jugo', 'Bebida', 'Agua con gas', 'Té', 'Mayonesa', 'Ketchup', 'Mostaza', 'Sándwich', 'Nuggets', 'Brócoli', 'Maní', 'Nueces', 'Miel', 'Pan integral'],
};

export const CATEGORIES = ['Mixto', ...Object.keys(WORDS)];

// Devuelve la lista de palabras a usar. En "Mixto" se sortea una categoría para que
// los Años, el fútbol, etc. salgan tanto como las categorías grandes.
export function poolFor(category) {
  if (category === 'Mixto' || !WORDS[category]) {
    const keys = Object.keys(WORDS);
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return [...new Set(WORDS[keys[buf[0] % keys.length]])];
  }
  return [...new Set(WORDS[category])];
}
