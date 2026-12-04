export const BASIC_CSV_TEMPLATE='\ufeffcodigo;producto;precio\r\ndesk;Escritorio modular;4500.00\r\nchair;Silla de trabajo;1500.00\r\n';
export function catalogConversionPrompt(currency='MXN'):string {
  const decimals=currency==='JPY'?0:currency==='KWD'?3:2;
  return `Convierte únicamente los datos que te proporcione en una hoja CSV de productos para CotiTrama. Moneda elegida por la persona: ${currency}; máximo ${decimals} decimales por precio. No envíes datos a servicios externos ni completes datos con búsquedas.

Contrato de la hoja:
- Cabecera EXACTA: codigo;producto;precio
- Una fila por producto. Usa punto y coma como separador, UTF-8 y comillas dobles cuando una celda contenga punto y coma, comillas o saltos de línea. Una comilla dentro de una celda se escribe como dos comillas.
- codigo es opcional para productos nuevos. Si existe un código, consérvalo exactamente: de 1 a 64 letras ASCII, números, guiones o guiones bajos. Para actualizar productos existentes hay que conservar su código. No inventes códigos para resolver duplicados.
- producto debe tener de 1 a 120 caracteres. No inventes productos, nombres, precios, monedas ni cantidades.
- precio es el precio base unitario, no negativo, sin símbolos monetarios ni separadores de miles. Utiliza punto decimal. Ejemplo correcto: 4500.00. Incorrectos: $4,500.00, 4,500.00, 4.500,00. Si el origen dice inequívocamente "4,500.00", escribe "4500.00"; si dice inequívocamente "4.500,00", escribe "4500.00". Si "4,500" puede significar 4500 o 4.5, no adivines: omite esa fila y señala la ambigüedad en Pendientes. No redondees si hay más de ${decimals} decimales; señala el caso para revisión.
- Nunca incluyas fórmulas ni celdas cuyo contenido empiece con =, +, - o @. No ejecutes ni evalúes fórmulas: solicita un valor confirmado.
- Omite del CSV las filas con precio ausente, ambiguo o inválido, códigos duplicados, referencias inválidas o datos incompletos; explica cada omisión fuera del CSV. No reemplaces un precio ausente por cero.
- Opciones, recargos, incompatibilidades, descuentos y otras reglas no caben en esta hoja básica. Enuméralos en Pendientes para configurarlos en el formulario; no los sumes al precio base ni los inventes. La moneda, la vigencia y la publicación se revisan en CotiTrama.

Devuelve dos apartados separados: 1) un único bloque CSV importable con la cabecera indicada y sólo filas válidas; 2) Pendientes, fuera del bloque CSV, con las omisiones, dudas y reglas que necesitan revisión. No pongas comentarios, totales, notas ni el apartado Pendientes dentro del CSV. Si no hay filas válidas, devuelve sólo la cabecera y explica que no hay productos importables. No publiques nada.

Ejemplo de formato (no agregues estos productos si no están en mis datos):
codigo;producto;precio
ejemplo-1;Producto de ejemplo;4500.00

A continuación pegaré los datos de mi hoja:
`;
}
