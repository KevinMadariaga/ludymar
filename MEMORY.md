# MEMORY.md — LudyMar

Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no aporte.

## Estado actual
- Hecho (2026-12-02/03): tienda (menú, buscador, colección estilo DFYNE con filtros, ficha, carrito), cuentas y roles, panel admin separado (productos en tarjetas, ofertas, portada editable, pedidos, ajustes, usuarios), móvil revisado a 390 px.
- **Fase 4 pedidos web** hecha: WhatsApp, pedido desde carrito (con sesión), línea de tiempo, "Mis pedidos", `/admin/pedidos`. Probado de punta a punta.
- **Cuentas con correo** (2026-12-04): vista de `/login` con "¿No tienes cuenta? Regístrate", activación por enlace, "Olvidé mi contraseña", cambiar contraseña en Mi cuenta, límite de intentos. Decisiones de la dueña: sin Google; enlace (no código); Gmail + `nodemailer`; cuentas viejas activas; admin/vendedores no activan. Probado en navegador: vistas a 390 px, enlace inválido, bloqueo al 6.º intento, contraseñas distintas, respuesta genérica. Envío real probado (2026-12-04): correo llegó y la activación funcionó; cuenta de prueba borrada. Claves de Gmail en `.env.local` (Gmail solo de la tienda, recomendado por seguridad); falta confirmar que estén en Vercel. "Eliminar mi cuenta" hecho (decisiones de la dueña: pedidos viejos se conservan sin datos personales; con pedidos en curso no se deja; confirma con contraseña; al final de Mi perfil). Probado con cliente y pedidos ficticios (borrados). Mi cuenta: datos y dirección siguen solo visuales.
- **POS entregas A y B hechas** (2026-12-03): vender, ventas, inventario, resumen, vendedores; apartados (saldo a favor) y préstamos. Probado en Chrome como admin. **No probado**: ingresar como vendedor, imprimir en impresora real, "Entregar" apartado, "Devuelto" préstamo.
- **POS entrega C hecha** (2026-12-03): cambios en `/pos/cambios` (venta o pedido web, 15 días, igual o mayor valor, cobra diferencia). Probado en Chrome V-0002 → C-0001 (diferencia 10.000, stock y resumen OK); borrado y stock restaurado. Rehecho igual día: lista del mes (tienda + web), una por una, catálogo filtrado ≥ valor, venta muestra la nueva con "Cambio" + sección de cambios con fotos; probado mismo valor (V-0003) y borrado. **No probado**: cambio de pedido web (LM-0001 está en Confirmado). Vender solo vende; apartados/préstamos se crean en su sección (`?crear=1`).
- **Cierre de caja** hecho (2026-12-03): decisiones de la dueña: guardar cierre, solo efectivo, se puede seguir vendiendo con aviso. Probado (falta detectada, ticket) y borrado.
- Ajustes de diseño (2026-12-03): `BackLink` azul en todas las secciones, Pago del detalle de venta, detalle de apartado, resumen del admin (ventas de hoy y pedidos pendientes del mismo ancho), pedidos del admin en tarjetas, tallas en cuadros (letra/número) en el formulario, título de ofertas como las secciones, Cambios separa tienda y web; ícono `src/app/icon.svg` (L blanca en cuadro negro) y título "LudyMar"; Ofertas relámpago: tarjeta muestra tiempo; al tocarla abre panel (dialog, no ruta nueva) con fechas y descuento; POS vender en celular: ticket principal, prendas en pantalla aparte (probado a 390 px y 1280 px, sin errores de consola). Todas las secciones POS revisadas a 390 px (2026-12-04). Fecha de venta: vendedor no la cambia (decisión de la dueña). Pendiente opcional: detalle de pedido del admin con el mismo estilo; precio bajo el nombre en el detalle de venta en celular.
- **Catálogos para TV (fase A)** hechos (2026-12-03): decisiones de la dueña: para televisor, vertical u horizontal (botón girar), agotados se saltan, sin música, solo link, sin botones de compra. Probado en Chrome (horizontal, vertical, girar, sin costo en HTML) y borrado. **Fase B pendiente**: modelos con IA (servicio externo + clave: preguntar; fotos con permiso, marca "IA", revisión antes de publicar). Posible: elegir sentido del giro (90° / −90°). Link acortado a `/tv/<6 caracteres>` (sin l/o/0/1).
- Usuarios (decisión de la dueña): el panel solo lista y crea admin/vendedor; clientes se registran en la tienda pero no se listan. "Quitar acceso" pasa un vendedor a cliente.
- Publicado en Vercel (ludymar.vercel.app) desde GitHub `main`; `MONGODB_URI` va en las variables de Vercel y Atlas permite `0.0.0.0/0`.
- 2026-12-03, a pedido de la dueña: borradas todas las ventas, apartados, préstamos, cambios y pedidos web de prueba; consecutivos reiniciados (próximos V-0001, A-0001, P-0001, C-0001, LM-0001). Desde aquí los registros son reales: no borrarlos.
- Sin probar con datos reales: guardar producto/oferta/portada desde el panel.
- Datos de prueba (2026-12-03, la dueña pidió cambiarlos): 5 blusas `testData: true` con fotos de `imagenes de prueba/` (ignorada en git: fotos de internet, no publicarlas en el repo) (borrar solo cuando la dueña diga "borra los productos de prueba": `npm run seed:test -- --remove`); cuenta cliente de prueba `testData: true` con acceso en `.env.cuenta-prueba` (local, ignorado). Borrar la cuenta antes de publicar.

## Plan aprobado (pendiente)
- Antes de publicar: cambiar la contraseña de prueba del admin.
- Después: método de pago en la web (la dueña: "primero ese proceso, luego el método de pagos").
- Propuesto, sin decidir: stock por color y talla (cambia el esquema de `Product`, formulario, carrito, pedidos, ventas y seed). La dueña quiere ver tallas por color en el inventario.

## Decisiones (y por qué)
- Filtros en la URL (`?category=&type=&color=&q=&new=1`) con enlaces simples: sin JavaScript y compartibles. Búsqueda con `next/form`, texto escapado antes de la RegExp.
- Menú de escritorio solo con CSS (`group-hover` + `group-has-[:focus-visible]`); en el celular, `<dialog>` con `<details>` que se cierra al tocar un enlace (el header no se recarga al navegar).
- "Nuevo" / "Nueva colección" lo elige el admin (`tag`); "Lo nuevo" = productos con etiqueta. Así el inventario inicial no sale como nuevo.
- Tipos de prenda por categoría (`TYPES_BY_CATEGORY`; vestidos y faldas solo mujer/niña) y el menú solo muestra los que tienen productos: la dueña cambió la decisión anterior de "misma lista". Stock solo por talla.
- `purchasePrice` se excluye en el servidor; `finalPrice` se calcula (redondeado a entero en COP), no se guarda.
- Clave del carrito `ludymar-carrito-v2`: descarta carritos guardados con precios USD.
- Productos sin stock se ocultan de la tienda (no del admin); su página sigue por enlace. Carrito con agotados: el pedido los rechaza y los quita del carrito. Separador = línea fina bajo el carrusel.
- Portada: botones "Comprar mujer/hombre" quitados por pedido (por ahora). Carrusel elige "Lo nuevo" o "Más recientes" + tipo opcional; hero con foto vertical opcional para celular; ofertas debajo de la primera imagen; debajo de todo, "Todos los productos".
- Colección: fuera por ahora "Más vendidos" (sin pedidos hasta fase 4), "Encuentra tu ajuste", filtros rápidos y reseñas (sin datos), "Agotado mostrar/ocultar" (agotados siempre ocultos). Filtros de a uno (enlaces), no casillas múltiples. Sin carrusel de ofertas en la colección.
- Pedidos (decisiones de la dueña): sin WhatsApp al crear (no saturar); stock se descuenta al Empacar; envío "a convenir"; pago y cotizaciones por WhatsApp; 5 días hábiles por defecto; número de WhatsApp en Ajustes (BD), no en código.
- POS: abono de apartado vencido = saldo a favor (decisión de la dueña). Cambios (decisiones de la dueña): valor de la devuelta = lo pagado (con descuento de la venta); una por una; lo que llegó por cambio no se recambia; la venta guardada no se modifica (solo se muestra cambiada). Apartado sin descuento; plazo por defecto 30 días.
- POS (decisiones de la dueña): entregas A→B→C; vendedor solo vende, consulta inventario, apartados y préstamos (no productos ni costo); pagos efectivo/Nequi/transferencia; domicilio sin valor agregado; descuento $ o % elegido en la venta; ticket opcional; búsqueda por nombre (sin código de barras); resumen solo tienda física, web aparte.
- Zona horaria `America/Bogota`; "esta semana" = hasta el domingo.
- Fotos comprimidas en el navegador (WebP, 1600 px). Guía de tallas estándar, pendiente de medidas reales.

## Aprendizajes y errores a evitar
- Next.js 16: `params` y `searchParams` son `Promise`. `serverActions.bodySizeLimit` va en `experimental`.
- Hot reload: conexión en `globalThis` y reutilizar `models.Product`; tras cambiar el esquema hay que reiniciar `npm run dev`.
- React 19 limpia el formulario tras enviarlo: validar con HTML y limpiar estado propio.
- Carrito: guardar en `localStorage` dentro de cada cambio, no en un `useEffect`.
- El seed escribe sin validar contra el esquema: si cambia `Product`, hay que actualizarlo.
- Sesiones en BD (no cookie firmada): no hace falta secreto en `.env.local` y cerrar sesión la invalida de verdad.
- Formulario de producto: se envía con `onSubmit` + `startTransition` para que React 19 no lo limpie si hay error. Tras guardar, redirige a la edición con `?guardado=1` y el form se remonta con `key={updatedAt}`.
- Solo "Eliminar" (permanente), sin "ocultar": decisión de la dueña.
- Error corregido: al terminar una oferta relámpago el descuento seguía en la tienda (`isOnSale` quedaba true) y "Quitar" lo dejaba para siempre. `isOnSale` solo no basta: mirar también las fechas.
- Pruebas con Chrome automatizado: el hover simulado no activa `:hover`; la ventana a veces no cambia de tamaño: simular con un iframe (390 px celular, o 1280 px con `transform: scale`).
- `tsc` con errores en `.next/dev/types` tras crear un layout: era `tsconfig.tsbuildinfo` viejo; borrarlo.
- No escribir credenciales (ni las de prueba) en MEMORY.md ni AGENTS.md.
