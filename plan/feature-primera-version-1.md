---
goal: Primera versión de CotiTrama
version: '1.7'
date_created: 2026-11-17
date_updated: 2026-11-19
status: 'In Progress'
tags: [feature, microservices, aws, angular, ssr]
---

# Primera versión de CotiTrama

El producto pasa de una base de salud a un flujo comercial reproducible. Se mantiene el identificador histórico del repositorio para continuidad remota. [Diseño y nombre](../docs/architecture/002-cotitrama-producto.md).

## Requisitos y límites

- **REQ-001** Publicar catálogo v1 → configurar → revisar desglose → emitir → publicar v2 → reabrir propuesta original sin cambios.
- **REQ-002** Arquitectura de microservicios en AWS: Web SSR, Catálogos, Cotizaciones, Equipo e identidad y Salud en Lambdas separadas. Tablas y roles por dominio; comunicación mediante contratos. El trigger de Incorporación inicializa la tabla propia del dominio de identidad.
- **REQ-003** Frontend Angular standalone, rutas lazy, SignalStore por flujo y HttpClient tipado, servido por Lambda mediante Angular SSR/Express/serverless-http. CloudFront OAC/IAM protege el origen Web.
- **REQ-004** Subdominios de lynxpardelle.com: cotitrama-dev, cotitrama-test y cotitrama para development, testing y production. DNS/TLS por infraestructura; no modificar nameservers ni aliases del portafolio.
- **REQ-005** Instrumentar el piloto por organización, con tiempo activo estimado, tamaño de muestra y ausentes explícitos, emisiones diarias y correcciones declaradas. No presentar fixtures sintéticos como mediciones humanas ni inferir ahorro, demanda o errores resueltos.
- **REQ-006** Preparar la convocatoria y recibir interés de organizaciones mediante formulario público independiente del registro. Consentimiento de contacto, datos mínimos, recibo sin PII y acceso privado IAM para revisión; sin selección, correo, cuenta o cobro automáticos.
- **SEC-001** Cognito Authorization Code + PKCE; JWT verificado por API Gateway para identificar el `sub`. Equipo resuelve organización y rol actuales en su tabla propia mediante invocación IAM. `X-Organization-Id` selecciona un espacio únicamente si el servidor confirma pertenencia; los grupos del JWT no son autoridad de rol. Accesos a recursos comerciales ajenos devuelven 404. Demo sólo local y sintética.
- **CON-001** Revisiones y snapshots inmutables, emisión idempotente y conflicto al cambiar el contenido de una clave ya usada.
- **CON-002** Importes BigInt serializados como cadenas de unidades menores, cantidades enteras, reglas/moneda/redondeo explícitos. Backend decide los importes.
- **OPS-001** Toda elevación sigue development → testing → main. Cambios locales no son promoción ni despliegue.

## Implementación

| Tarea | Alcance | Estado |
| --- | --- | --- |
| **TASK-001** Motor de reglas | `services/quoting/domain/price.mjs`: validación de revisiones, opciones/cantidades, prioridad, descuentos/recargos y redondeo. Casos sintéticos, límites e invariantes monetarias. | Verificada localmente (19/11/2026) |
| **TASK-002** Catálogos y Cotizaciones | Handlers HTTP, repositorios de memoria/AWS, tablas independientes, contrato de lectura IAM, publicación condicional, snapshots e idempotencia transaccional. Pruebas de roles, aislamiento y reintentos. | Verificada en AWS y navegador con JWT real (19/11/2026) |
| **TASK-003** Flujo Angular y sesión | Catálogos, configuración, preview, emisión y reapertura; estados de carga/error/vigencia. PKCE, sesión expirable y roles UI. SSR y paquete Lambda con invocación local. | Verificada localmente (19/11/2026) |
| **TASK-004** Piloto sintético | Catálogo de oficina con opciones, incompatibilidades y volumen; servidor demo loopback y carga pequeña reproducible con informe. | Piloto sintético verificado; piloto comercial pendiente |
| **TASK-005** Microservicios y dominio en nube | SAM completo, Cognito, IAM mínimo, logs/retención, DynamoDB, CloudFront OAC y Route 53. Lint y CI. Despliegue development, smoke JWT/DDB/DNS y luego promociones. | Development desplegado y verificado; testing/main pendientes |
| **TASK-006** Piloto autorizado | Personas y catálogo del primer sector autorizados; ejecutar el protocolo, observar tareas y registrar resultados por organización. Tiempo de pared comparable, correcciones auditadas, uso y valoración comercial; métricas técnicas auxiliares aparte. Reutilización de reglas, latencia y costo requieren sus propias observaciones y no se infieren del panel. | Preparación documentada en TASK-013; convocatoria, ejecución y resultados humanos pendientes |

TASK-002 y TASK-005 quedaron aceptadas en development con servicios administrados y navegador autenticado. Testing y main conservan su puerta de promoción. TASK-006 requiere evidencia real; un catálogo sintético no valida demanda ni ahorro comercial.

## Ampliación autorizada: sitio, registro y suscripciones

- **TASK-007** Landing pública SSR, registro Cognito con PKCE y verificación de correo, organización propia por cuenta confirmada e idempotencia del alta. Implementada y verificada en development: recepción y confirmación con dos correos reales y persistencia de perfil/pertenencia antes de consultar el contexto de Equipo.
- **TASK-008** Propuesta de planes mensuales antes de impuestos: Esencial $399 MXN (2 miembros, 2 catálogos, 100 propuestas/mes), Equipo $1,199 (8/10/1,000), Empresa $3,499 (25/50/5,000). Fuente compartida `services/shared/plans.json`, estado `proposal`; precios/límites por validar con el piloto, sin cobros ni cuotas de pago activas. [Matriz y escenario de costos](../docs/planes-suscripcion.md). Stripe permanece pendiente por instrucción del usuario.
- **TASK-009** Incorporar el trabajo en development, commit/push, validar CI y desplegar exclusivamente development. Ejecutar el flujo comercial con Cognito/HTTP API/DynamoDB y la URL pública, comprobar aislamiento y preservar los otros proyectos. Completada: commits/push, CI verde y development desplegado con aceptación AWS y navegador.
- **TASK-010** Servicio Equipo y tabla propia `MembersTable`, contexto de organización, selector Angular y gestión de miembros. Autoridad de pertenencias en DynamoDB consultada por IAM; cambios/retiradas con protección transaccional del último administrador. Invitaciones manuales de siete días con hash persistido y aceptación ligada al correo verificado. Migración de grupos consultados directamente a Cognito una sola vez mediante `PROFILE`, sin restaurar accesos retirados. Núcleo desplegado y verificado en AWS y navegador con JWT real (19/11/2026): 14 comprobaciones AWS, concurrencia de últimos administradores, cambio/retirada efectiva de permisos, migración, aceptación e aislamiento entre espacios. Las revisiones y comprobaciones de cada entrega están en [Verificación](../docs/verificacion.md).
- **TASK-011** Límites operativos Esencial, Equipo y Empresa, contadores transaccionales por dominio, mes UTC, archivado/reactivación de catálogos, avisos 80%/100%/exceso y pantalla `/consumo`. Fuente canónica `services/shared/plans.json`, plan autoritativo en Equipo y asignación por operador IAM sin cobros. Desplegada y verificada en development: 125 pruebas locales, diez comprobaciones AWS y navegador con JWT real. Los bordes altos preparados y las emisiones reales se distinguen en [Verificación](../docs/verificacion.md).
- **TASK-012** Métricas del piloto y panel `/piloto` para administradores: períodos calendario UTC de 7/30/90 días, emisiones y cuentas emisoras con cobertura, media/mediana y muestra/ausentes de tiempo activo estimado, ajustes de configuración y correcciones declaradas por categoría. Captura `pilot` opcional validada; hash comercial sin telemetría, primer snapshot conservado y clave de emisor privada fuera de la respuesta de propuesta. Declaraciones idempotentes de vendedores/administradores sin cambiar snapshots ni cuotas. Consultas fuertes y paginadas propias, sin Scan global, con presupuesto compartido de 100 páginas/30,000 registros/seis segundos y fallo explícito sin resultado parcial. **Desplegada y verificada en development con AWS y navegador JWT real (19/11/2026).** [Definiciones y límites](../docs/architecture/004-metricas-del-piloto.md). La aceptación sintética y automatizada no completa el piloto humano de TASK-006; Stripe sigue pendiente.

- **TASK-013** Preparar el piloto con usuarios: [protocolo](../docs/piloto/protocolo.md) con dos organizaciones/cuatro personas y catorce días desde preparación; catorce casos funcionales, cinco referencias ficticias verificables, guía de incorporación y plantillas privadas de sesiones/incidencias/cierre/retroalimentación. Veinte pares previstos y criterios de integridad, exactitud, autonomía, cobertura, mejora exploratoria y utilidad. Preparación documental completada y revisada, sin participantes convocados, resultados humanos ni cambios de runtime. Stripe continúa pendiente.

- **TASK-014** Convocatoria y recepción de interés: [invitación redactada, no enviada](../docs/piloto/convocatoria.md), formulario público `/piloto/interes` y `POST /api/v1/pilot-interest` sin JWT. `InterestFunction` y `InterestTable` propias completan siete Lambdas y cuatro tablas; no cambian la tabla compartida por Equipo e Incorporación dentro de identidad. Recibo 202 sin PII, consentimiento versionado, TTL a 90 días con eliminación asíncrona, reintentos sin duplicar registro/capacidad, caudal limitado y máximo transaccional de 200 recepciones nuevas por día UTC. Consulta y exportación privada por IAM del operador, sin CRM, selección, correo, signup o cobro automáticos. **Preparación completada; formulario desplegado y verificado en development con AWS y navegador.** [Diseño](../docs/architecture/005-convocatoria-e-interes.md). La convocatoria compartida, las organizaciones reales, el sector, participantes y fechas siguen pendientes; no completa TASK-006 y Stripe continúa pendiente.

- **TASK-015** Gestión privada de solicitudes del piloto: `/piloto/solicitudes`, APIs JWT en `ApplicationsFunction` y grupo de operador `cotitrama-pilot-reviewers` consultado actualmente en Cognito en cada operación. Bandeja por estado con continuación explícita, detalle/contacto privado, próxima acción y notas en historial. Actualización transaccional con versión esperada e idempotencia, conservación del registro/consentimiento/recibo/TTL originales y ocultación de expirados. Ocho Lambdas y cuatro tablas; captura y revisión comparten únicamente el dominio y tabla de Interés. Los estados son manuales y no envían mensajes, admiten participantes ni crean cuentas/cobros. [Diseño y operación](../docs/architecture/006-gestion-solicitudes-piloto.md). Desplegada y verificada en development con AWS y navegador JWT real (250 pruebas locales y cinco bloques de aceptación AWS); resultado registrado en [Verificación](../docs/verificacion.md). Stripe continúa pendiente.

- **TASK-016** Incorporar organizaciones preseleccionadas: preparación privada del operador y ruta del contacto con correo actual confirmado/verificado, elección expresa de un espacio administrado y consentimientos versionados. Equipo e invitaciones y publicación de catálogos conservan sus pantallas y permisos actuales. Comprobaciones IAM mínimas de administrador + vendedor distintos con cuentas vigentes y catálogo/revisión autorizado activo/vigente; acuerdos, fecha UTC y pendientes con historial transaccional, versiones, replay y conservación del TTL. Retirar la preselección pausa el flujo. Lista para coordinar el inicio no inicia el piloto ni un cobro. Desplegada y verificada en development: 299 pruebas locales, cinco bloques AWS y dos sesiones de navegador con JWT real, con [diseño](../docs/architecture/007-incorporacion-del-piloto.md) y [evidencia](../docs/verificacion.md); Stripe sigue pendiente.

## Revisión manual: accesibilidad del flujo comercial

- **TASK-017** Mejorar el recibo de interés con explicación/copia de folio, acceso a Crear cuenta/Iniciar sesión y próximos pasos; recuperación de incorporación con cambio explícito de cuenta sin relajar el correo autorizado. Formulario visual de catálogos, plantilla/importación CSV compatible con Excel, revisión previa, edición de revisiones y prompt de ayuda. Lista privada `/propuestas` con fechas, moneda, referencias, apertura y paginación ligada al espacio, incluyendo históricos sin modificar snapshots. **Desplegada y verificada en development:** 356 pruebas, 20 comprobaciones AWS, navegador con JWT real y revisión a 390 px; se preservaron las dos cuentas reales y la solicitud original. [Decisión](../docs/architecture/008-usabilidad-catalogos-y-propuestas.md) y [evidencia](../docs/verificacion.md). La conversión IA integrada, carga XLSX directa y su oferta comercial quedan pendientes; Stripe continúa pendiente.

## Verificación y evidencia



- **TEST-001** Motor puro: importes, moneda/exponente, revisión exacta, redondeo, incompatibilidad, caducidad, límites y prioridad estable.
- **TEST-002** Flujo de handlers: publicación v1, preview, emisión, actualización v2 y snapshot intacto; reintentos concurrentes, conflictos, roles y organizaciones.
- **TEST-003** Pruebas de UI/servicios Angular, compilación browser/server e invocación del adaptador Lambda empaquetado para rutas profundas y configuración sin caché.
- **TEST-004** Lint CloudFormation/SAM, contrato IAM por servicio y CI sin despliegues. Validación de controles de promoción existentes.
- **TEST-005** Informe `artifacts/pilot-local.json`: carga sintética reproducible, con límites y métricas comerciales explícitamente pendientes.
- **TEST-006** Aceptación AWS descrita en [Operación](../docs/operacion.md): Cognito/PKCE, JWT, transacciones DynamoDB reales, OAC, DNS/TLS, logs, latencia, aislamiento y permisos.
- **TEST-007** Equipo: autorización con pertenencias vigentes, rechazo de selección ajena y de claims históricos; invitación al correo correcto, caducidad, idempotencia y no restauración tras retirada. Cambios concurrentes preservan un administrador. Migración inicial conserva `PROFILE` y no repuebla una pertenencia eliminada. La aceptación del núcleo se realizó con DynamoDB/Cognito reales y navegador autenticado; conservar estas comprobaciones al actualizar el servicio.
- **TEST-008** Consumo: contador y creación atómicos, última plaza concurrente, revisiones y reintentos sin consumo adicional, boot de históricos paginado, mes UTC, archivado/liberación/reactivación, reducción con exceso y conservación de snapshots. Avisos sin datos en SSR ni respuestas cruzadas entre cuentas/organizaciones. AWS distingue emisiones reales de preparaciones sintéticas para los bordes altos; no se acredita carga masiva con un contador preparado.
- **TEST-009** Piloto instrumentado: datos opcionales y acotados, preview comercial intacto, replay con otra medición válida sin nueva cuota/muestra, snapshot y emisor privado, históricos completos con ausentes explícitos, ventanas UTC y días sin emisiones, media/mediana, correcciones idempotentes por fecha de declaración y aislamiento/roles. Lecturas propias fuertes con proyección mínima; presupuesto compartido y `503 METRICS_LIMIT` sin agregado parcial. La demo preserva filtros 7/90 y rechaza `days` duplicado. Aceptada en development sobre el runtime `7dbffa9`: CI `44634469521` verde, 166 pruebas (101 backend/guardas, 63 web y dos de paquete), seis comprobaciones AWS y flujo completo de navegador con JWT real. Los datos y tiempos declarados de aceptación son sintéticos y automatizados; no acreditan productividad de usuarios humanos. [Resultado observado](../docs/verificacion.md).

- **TEST-010** Preparación del piloto: enlaces locales y plantillas CSV coherentes, catorce IDs de casos únicos en estado No ejecutado, criterios con denominador, catálogo ficticio válido y cinco cálculos exactos contrastados con el motor actual. Revisión independiente de método, ayuda/abandono, sesgos, roles, cuotas UTC y separación entre práctica y cohorte. No sustituye ejecutar TASK-006.

- **TEST-011** Interés: esquema exacto, consentimiento/versionado, límites/normalización, respuesta y errores sin datos personales, reintentos idénticos/concurrentes sin duplicación y conflicto ante contenido cambiado. Transacción registro/contador, límite diario UTC, contención acotada y TTL; frontend público sin sesión, payload congelado para reintentos, estados de envío/confirmación y SSR sin datos de solicitud. Aceptada sobre el runtime `b8f1c96faf602e07c279849cdb5dc5361d0d318c`: [CI final 44643192043](https://github.com/LynxPardelle/cotizador-de-catalogo/actions/runs/44643192043) verde, 202 pruebas (127 servicios/herramientas, 73 web y dos de paquete), cuatro comprobaciones AWS y una quinta con el recibo del navegador persistido con consentimiento y TTL de 90 días. Se verificaron validación vacía/sin consentimiento, solicitud con disponibilidad Por confirmar sin aceptación automática, recibo sin PII, recarga del formulario vacío y revisión/listado/exportación privada por IAM; el archivo temporal de exportación se retiró. La aceptación es ficticia y no sustituye difusión autorizada ni reclutamiento humano.

- **TEST-012** Gestión de solicitudes: cuenta confirmada/verificada y grupo actual separados del administrador comercial, revocación con claims antiguos, respuestas privadas sin caché y SSR sin datos. Versiones esperadas, replay, carreras, historial transaccional, original/consentimiento/TTL intactos, expirados no visibles y continuación explícita incluso sin coincidencias. Interfaz con borrado al perder sesión/permiso, rechazo de respuestas tardías y edición preservada en conflictos. Guardas de QA limitadas a sus propias cuentas y solicitud ficticias; [evidencia de aceptación](../docs/verificacion.md).

- **TEST-013** Incorporación: UUID no concede permiso, contacto actual verificado, espacio admin actual y fijo, consentimiento explícito, scopes IAM/HTTP separados, readiness sin roster/precios, presupuestos acotados, catálogo específico activo/vigente y revisión conservada, roles/cuentas actuales, acuerdos/fecha, pausa y expiración, idempotencia/concurrencia/TTL, historial paginado y limpieza QA restringida. SSR y sesión sin datos privados, conflictos con edición conservada y reintentos congelados. Evidencia local, IAM real y navegador JWT por separado.

Comandos desde la raíz: `npm test`, `npm run test:web`, `npm run build`, `npm run smoke:ssr`, `npm run pilot`, `cfn-lint infra/template.yaml`. Los resultados observados y las limitaciones se registran en [Verificación](../docs/verificacion.md).

## Recursos y entrega

| Recurso | Ubicación |
| --- | --- |
| Infraestructura serverless | `infra/template.yaml` |
| Catálogos y propuestas | `services/catalog/`, `services/quoting/` |
| Equipo, pertenencias e incorporación | `services/team/`, `services/onboarding/` |
| Contratos, auth y adaptadores | `services/shared/` |
| Datos sintéticos | `services/fixtures/catalog.mjs` |
| Angular por flujo | `web/src/app/features/` |
| Sesión y contratos frontend | `web/src/app/core/`, `web/src/app/data/` |
| Propuesta compartida de planes | `services/shared/plans.json`, `docs/planes-suscripcion.md` |
| Angular SSR | `web/src/server.ts`, `tools/package-web.mjs` |
| Demo y piloto | `tools/demo.mjs`, `tools/pilot.mjs` |
| Métricas y correcciones del piloto | `services/quoting/domain/pilot-metrics.mjs`, `services/quoting/index.mjs`, `web/src/app/features/pilot/` |
| Smoke de métricas en development | `tools/pilot-metrics-smoke.mjs` |
| Piloto con personas: protocolo, casos y guía | `docs/piloto/` |
| Convocatoria, captura y revisión privada | `docs/piloto/convocatoria.md`, `services/interest/`, `web/src/app/features/pilot-interest/`, `tools/pilot-interest-development.mjs` |
| CI | `.github/workflows/ci.yml` |

Se conserva Node.js 24, Angular 22 y NgRx Signals 22; los lockfiles fijan las dependencias. El hosting replica el patrón SSR del portafolio sin reutilizar sus stacks, pool de identidad ni dominios principales.

## Fuera del primer flujo

No se incluyen cobros/licencias automáticas, contratación de suscripciones, exportación PDF, importaciones largas, envío automático del correo de invitación, CRM, SSO empresarial ni SLA. Los límites operativos sí forman parte del piloto sin cargos. Las invitaciones manuales y la selección de espacios forman parte del núcleo de Equipo aceptado técnicamente en development. SQS para documentos y Step Functions para importaciones se incorporarán al existir esos requisitos. El primer piloto opera una moneda por catálogo y cantidades enteras.

## Primer pendiente para continuar desde remoto

Compartir la [convocatoria preparada](../docs/piloto/convocatoria.md) con destinatarios y canal concretos autorizados; esa difusión aún no se ha realizado. Después, revisar las solicitudes en `/piloto/solicitudes` con el operador designado, preseleccionar y usar la preparación de incorporación consentida para confirmar dos organizaciones del mismo sector, cuatro participantes y el catálogo mínimo autorizado de cada organización. Acordar facilitador, canal privado y fecha de inicio del [protocolo](../docs/piloto/protocolo.md), y ejecutar TASK-006. Redactar la invitación y recibir interés no significa haber inscrito participantes ni observado resultados humanos. La evidencia técnica sintética no valida demanda, disposición a pagar, ahorro humano ni carga sostenida de Empresa. Las promociones autorizadas siguen únicamente PR development → testing → main. Stripe continúa pendiente, sin contratación ni cobros. Consultar [Verificación](../docs/verificacion.md) para el estado de cada entrega.
