# 008. Catálogos accesibles, recibo del piloto y consulta de propuestas

## Decisión y alcance autorizado

La revisión manual detectó tres barreras: confusión entre solicitar el piloto y crear una cuenta; publicación de catálogos mediante JSON; y ausencia de una lista para volver a abrir propuestas. Se incorpora en development el diseño aprobado por la persona responsable del producto: formulario visual o plantilla de hoja de cálculo, revisión explícita antes de publicar, ayuda de incorporación y listado privado por espacio.

El recibo explica el folio y ofrece Crear cuenta e Iniciar sesión. El alta conserva el flujo de Cognito y exige confirmación del correo. Solicitud, cuenta y preselección siguen siendo pasos separados. No se activa correo automático de recepción ni contratación.

El formulario visual permite mantener productos, opciones y reglas sin editar identificadores técnicos o centavos. La importación inicial utiliza CSV UTF-8 compatible con Excel, con plantilla y ejemplo; no acepta directamente libros XLSX. Se debe guardar la hoja como CSV y revisar los errores y la vista previa. JSON queda como herramienta avanzada. Cambiar precios publica otra versión; no modifica snapshots emitidos.

El listado privado `/propuestas` abre los snapshots existentes de la organización autorizada. Incluye fecha, referencia, catálogo, versión e importe/moneda, estados de carga/error/vacío y continuación. El cursor queda ligado al espacio y al punto de lectura. Las propuestas antiguas se incluyen sin alterar su contenido.

## Diagnóstico de incorporación

La captura del rechazo por cuenta no demuestra caducidad. La lectura actual de AWS encontró la solicitud de revisión manual preseleccionada, vigente y sin vinculación. Invocar GET en el servicio real con el subject del contacto devuelve 200 y un espacio administrado; el subject del operador, cuyo correo no coincide, devuelve 404. Esta prueba IAM con envelopes sintéticos localiza el comportamiento del servicio y no sustituye la aceptación HTTP con JWT del navegador.

La interfaz debe explicar que la sesión actual no puede abrir la incorporación y ofrecer volver a comprobar o cambiar de cuenta cerrando también la sesión de Cognito. No muestra el correo, nombre u otros datos de la solicitud a una cuenta ajena. El servidor continúa exigiendo el correo vigente y verificado del contacto; un folio no es una autorización.

## IA: experimento y siguiente etapa

La primera ayuda disponible es un prompt copiable/descargable para adaptar una hoja al formato CSV. La aplicación no envía hojas automáticamente a un proveedor de IA. El usuario decide si usa otra herramienta y el importador valida el resultado antes de que pueda publicarse.

Se probó una conversión mínima con `amazon.nova-micro-v1:0` en Bedrock, únicamente con tres filas ficticias. La respuesta conservó los dos precios conocidos y excluyó el precio “Consultar”, pero mantuvo separadores de miles pese a pedir decimales normalizados. Los cinco controles del ensayo fueron JSON válido, dos precios con formato exacto, omisión del precio desconocido y aviso de pendiente: tres pasaron y dos fallaron por formato. Consumió 189 tokens de entrada y 107 de salida; la latencia informada fue 473 ms. Es un ensayo aislado, no una evaluación de calidad, costo medio ni carga comercial.

Un segundo ensayo utilizó el prompt real de `catalog-template.ts` y cuatro filas ficticias. Pasaron siete comprobaciones: bloque CSV, cabecera, ambos precios exactos sin separadores de miles, exclusión de precio desconocido y ambiguo, y pendientes separados del archivo. Consumió 809 tokens de entrada y 348 de salida, con 1576 ms informados. El CSV pasó también el importador y la validación del catálogo de la aplicación: dos productos, importes exactos de 450000 y 150050 centavos, sin publicar. La explicación del modelo llamó incorrectamente “separador decimal” a una coma de miles aunque el CSV resultó correcto. La evidencia refuerza la revisión humana y no autoriza interpretar el resultado como una garantía. Reporte local ignorado: `artifacts/catalog-ai-prompt-experiment.json`.

Una futura conversión integrada puede utilizar Bedrock: Amazon Nova admite documentos de hoja de cálculo, y Bedrock ofrece salidas estructuradas en modelos compatibles. Es necesario comprobar capacidades del modelo elegido, su región y permisos. Que una salida cumpla un esquema no acredita que los importes o las reglas sean correctos.

Fuentes primarias consultadas:

- [Comprensión de documentos de Amazon Nova](https://docs.aws.amazon.com/nova/latest/userguide/modalities-document.html).
- [Salidas estructuradas de Amazon Bedrock](https://docs.aws.amazon.com/bedrock/latest/userguide/structured-output.html).

Antes de ofrecer IA integrada: evaluar varias hojas sintéticas y autorizadas con formatos mexicanos, faltantes y entradas que intenten dar instrucciones; comparar el resultado con referencias; medir costo/latencia y fallos; aplicar límites de filas/tamaño/tokens, autorización y cuota por organización; tratar todo resultado como borrador y exigir revisión humana. No permitir que el modelo publique ni cambie precios por su cuenta.

Como hipótesis comercial, Esencial mantiene formulario, CSV y prompt; Equipo podría incluir un cupo pequeño de conversiones asistidas y Empresa un cupo mayor. Los cupos y el precio requieren la evaluación anterior. No se activan prestaciones IA de pago ni se modifican los límites operativos existentes; Stripe continúa pendiente.

## Verificación y límites

La entrega requiere pruebas del recibo y acceso, round-trip de importación con importes exactos, validación por fila, preservación de IDs/opciones/reglas al actualizar, publicación y snapshot, listado y paginación, y rechazo entre organizaciones. También requiere build Angular SSR, empaquetado, validación SAM, revisión del changeset de development y aceptación en AWS.

La primera consulta cronológica de propuestas utiliza Query por organización, proyección mínima, orden explícito y un presupuesto acotado; no recorre organizaciones ajenas ni presenta una consulta incompleta como completa. Para históricos que excedan el presupuesto se devuelve error y debe planificarse un índice temporal antes de prometer escala ilimitada.

La evidencia observada de esta entrega se registra en `docs/verificacion.md`. No se promueve a testing/main ni se toca infraestructura de otros proyectos.
