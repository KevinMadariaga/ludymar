# AGENTS.md — LudyMar

Tienda virtual de ropa y accesorios para hombre, mujer, niño y niña. Los clientes ven el catálogo con precios y ofertas; la dueña carga los productos desde `/admin`.

## Stack y estructura
- Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS v4, Mongoose 9 (MongoDB), TypeScript 7. Alias `@/*` → `src/*`.
- `src/components/Header.tsx` (barra fija: categorías con menú desplegable por CSS, logo, buscador `?q=`, cuenta, carrito) y `src/components/MobileMenu.tsx` (menú del celular). En el celular: menú y cuenta a la izquierda; lupa en todos los tamaños (`SearchOverlay.tsx`: panel que se despliega desde arriba con búsquedas populares y fotos de categorías, de `getSearchSuggestions()`) y carrito a la derecha.
- Tienda en el grupo de rutas `src/app/(tienda)/` (su `layout.tsx` pone `CartProvider`, `Header`, `Footer`, `ScrollTopButton`); el admin tiene su propio marco en `src/app/admin/layout.tsx` (barra lateral fija en computador, `AdminMobileBar` con panel ☰ en el celular) y **no** usa el Header, el Footer ni el carrito de la tienda. `src/app/layout.tsx` solo pone `html`/`body`.
- `src/app/(tienda)/page.tsx` (catálogo con filtros `?category=&type=&color=&q=&new=1` + carrusel de ofertas relámpago), `(tienda)/producto/[id]/page.tsx` (detalle), panel `src/app/admin/` (`layout.tsx` con menú `AdminNav`; `page.tsx` resumen (ventas de hoy y pedidos pendientes arriba, mismo ancho; inventario en 4 tarjetas); `productos/` lista, `productos/nuevo`, `productos/[id]` editar; `inicio/` portada; `ofertas/` (tarjetas: descuento, "Quedan N días" con barra y días totales; al tocar la tarjeta abre un panel con el producto, fechas, descuento, Guardar y Quitar); `usuarios/`), `src/app/actions/products.ts` (Server Actions: `createProduct`, `updateProduct`, `deleteProduct`, `setFlashSale`). `ProductForm.tsx` sirve para crear y editar (dos columnas en computador: datos a la izquierda, precio y Guardar fijos a la derecha; precios con punto de mil vía `PriceInput`, al servidor llega solo el número; tallas en cuadros con "Por letra"/"Por número" (sugeridas en el formulario, solo interfaz) y "Otra talla"). La lista del admin son tarjetas (foto, nombre, categoría/tipo, precio, stock total; sin tallas) con Editar y Ver; Eliminar (`DeleteProductButton.tsx`, con confirmación) está solo dentro de Editar y vuelve a la lista.
- Portada: `src/models/HomeSection.ts`, `src/lib/home.ts` (`getHomeSections`), `src/app/actions/home.ts`, `HomeSectionsAdmin.tsx` (admin con vista previa), `HeroBanner.tsx`, `ProductRail.tsx` (carrusel con pestañas), `ProductScroller.tsx` (fila deslizable, la usa también `FlashCarousel`, cuyo título tiene el mismo estilo que `ProductRail`), `Footer.tsx`.
- Colección: `src/lib/collection.ts` (lee filtros de la URL, `collectionHref`), `getCollection()` en `src/lib/products.ts`, `CollectionView.tsx` (encabezado, pestañas, colores, panel de filtros) y `CollectionShell.tsx` (ocultar filtros, columnas). `ScrollTopButton.tsx` (burbuja para subir, en `layout.tsx`).
- Punto de venta (tienda física) en `src/app/pos/` (marco propio con `PosNav`; vendedor `pos` o admin): `page.tsx` vender (`PosRegister.tsx`: en el celular el ticket es la pantalla principal y "+ Agregar prendas" abre las prendas a pantalla completa; en computador, prendas a la izquierda y ticket a la derecha; buscador, una tarjeta por color de igual alto (nombre máx. 2 líneas, color debajo), elegir color/talla, ticket con descuento $ o %, método de pago, vuelto, domicilio, fecha, imprimir ticket), `ventas/` (por día: foto de la prenda, con cambios aplicados muestra la nueva, etiqueta "Cambio" y valor con la diferencia) y `ventas/[number]` (detalle con fotos; Pago con total grande, método con color y desglose; con cambios muestra "Total con cambios" = subtotal + excedente, sin recibido/vuelto; "Ver ticket" abre el ticket con Imprimir y rollo 80/58 mm guardado por equipo; al imprimir sale solo el ticket, estilos `.ticket` y `@page ticket` en `globals.css` para impresora térmica), `apartados/` (tarjetas: foto grande, cliente, saldo restante en rojo, fecha y "Faltan N días" debajo) y `apartados/[number]` (saldo grande con barra de abonado y desglose; en el celular el saldo va primero; `LayawayActions.tsx`: abonar, entregar, pasar a saldo a favor), `prestamos/` (tarjetas como apartados; `LoanActions.tsx`: devuelto / vendido), `cambios/` (del mes en tarjetas: primero ventas de la tienda, debajo pedidos web; `?mes=AAAA-MM`, o buscar V-/LM- → prenda que devuelve → prenda nueva con `PosRegister` modo `exchange`, que solo muestra prendas de igual o mayor valor), `inventario/` (solo consulta, una tarjeta por color con tallas en cuadros), `resumen/` (día: estado de caja arriba, Total vendido / Ventas / Domicilios / Excedente por cambios, cuadre por método y "de dónde viene"). Lecturas en `src/lib/pos.ts`, acciones en `src/app/actions/pos.ts`, fijos en `src/lib/posConfig.ts`. Usuarios: Panel → Usuarios lista solo admin y vendedores (los clientes registrados no se listan) y crea cuentas de administrador o vendedor (`src/app/actions/users.ts`, `SellerForm.tsx`).
- Catálogos para TV: `src/models/Showcase.ts` (`showcases`: `slug` al azar, `title`, `items[]` {product, color}, `seconds`, `transition` zoom|fade, `orientation`, `showPrice`, `active`), `src/lib/showcases.ts` (`getShowcase` público: salta agotados/borrados, precios en vivo, solo campos públicos), `src/app/actions/showcases.ts` (`isAdmin()` en cada una), admin `admin/catalogos` y `admin/catalogos/[id]` (`ShowcaseEditor.tsx`), pantalla `src/app/tv/[slug]` (link corto `/tv/<6 caracteres>`) (`ShowcasePlayer.tsx`: pantalla completa, sin Header; teclado ← → Enter/espacio R F; gira 90° si la pantalla física no coincide con la orientación; `noindex`). Pausado = "no disponible". Animaciones `.sc-*` en `globals.css` (respetan reducir movimiento).
- `src/app/api/images/[id]/route.ts` sirve las fotos guardadas en la BD.
- Cuentas: `src/app/(tienda)/login/page.tsx` (`?tab=` ingresar | registro | recuperar; desde el correo `activar` y `nueva` con `?token=`; formularios en `AuthForms.tsx`), `(tienda)/perfil/page.tsx` (Mi cuenta con `?tab=` perfil | pedidos | contrasena; cambiar contraseña funciona, datos y dirección siguen solo visuales), `src/app/actions/auth.ts`, `src/lib/auth.ts` (sesión, roles, `server-only`), `src/lib/mail.ts` (Gmail con `nodemailer`, `appUrl()`), `src/models/User.ts`, `src/models/Session.ts`, `src/models/AuthToken.ts`, `src/models/LoginAttempt.ts`, `src/proxy.ts`.
- `src/lib/products.ts` (lecturas, `server-only`), `src/lib/images.ts` (GridFS, `server-only`), `src/lib/dates.ts` (fechas de la tienda), `src/lib/categories.ts` (categorías, tipos de prenda, etiquetas), `src/lib/colors.ts` (paleta fija), `src/lib/format.ts` (moneda COP), `src/lib/sizeGuide.ts` (guía de tallas), `src/lib/db.ts` (conexión), `src/models/Product.ts` (esquema).
- `src/components/Cart.tsx`: `CartProvider` (en `layout.tsx`), botón del header y panel lateral; carrito en `localStorage` (`ludymar-carrito-v2`). "Realizar pedido" (con sesión) abre el formulario de envío → `createOrder`.
- Pedidos: `src/models/Order.ts`, `src/lib/orders.ts` (lecturas, `server-only`), `src/lib/orderStatus.ts` (estados, línea de tiempo, mensaje de WhatsApp), `src/lib/whatsapp.ts` (`waLink`), `src/app/actions/orders.ts` (`createOrder`, `updateOrder`, `saveSettings`), `OrderView.tsx` (línea de tiempo, prendas, envío). Rutas: `(tienda)/pedido/[number]`, `admin/pedidos` (tarjetas con foto, estado y barra de avance), `admin/pedidos/[number]`, `admin/ajustes` (WhatsApp de la tienda y días de entrega, colección `settings`). `WhatsAppButton.tsx`: burbuja en la tienda.
- Next.js 16 trae cambios incompatibles: antes de usar una API, consulta `node_modules/next/dist/docs/`.

## Comandos
- `npm run dev`: desarrollo en http://localhost:3000.
- `npm run build` / `npm start`: compilar y servir en producción.
- `npm run seed`: inserta 8 productos de prueba (agrega, no vacía la colección).
- `npm run seed:test`: inserta 5 productos de PRUEBA (blusas de mujer) con las fotos de la carpeta local `imagenes de prueba/` (no se sube a git), marcados `testData: true`. `npm run seed:test -- --remove` borra solo esos y sus fotos (únicamente cuando la dueña lo pida: "borra los productos de prueba").
- `npm run seed:admin -- <usuario> <contraseña>`: crea la cuenta admin si no existe (credenciales por argumento, nunca en el código).
- `npx tsc --noEmit`: verificar tipos.
- Requiere `MONGODB_URI` en `.env.local` (ver `.env.example`). Para los correos: `GMAIL_USER`, `GMAIL_APP_PASSWORD` (contraseña de aplicación) y `APP_URL` (en Vercel se deduce sola).

## Convenciones
- Textos de la interfaz, mensajes de error y comentarios en español. Claves de BD, URL y código en inglés.
- Estilos con clases de Tailwind en el JSX.
- Volver a la sección anterior: `BackLink` (`src/components/BackLink.tsx`, píldora azul arriba del título); no usar enlaces "← …" sueltos.
- Lecturas en `src/lib/` con `server-only`; escrituras como Server Actions con `useActionState` (referencia: `ProductForm.tsx`).
- Diseño mobile-first; toda pantalla nueva debe verse bien en el móvil (revisar a 390 px: en Chrome, un iframe de 390 px dentro de una pestaña de localhost; la ventana no baja de ese ancho). Fotos con `aspect-*` en tarjetas: poner `overflow-hidden` en la caja o la foto cargada la estira. Los paneles son `<dialog>`: `globals.css` bloquea el scroll de la página con `html:has(dialog[open])`. En grids con una fila deslizable dentro, usar `grid-cols-1`/`min-w-0` para que no ensanche la página.

## Datos
- Colección `products`: `name`, `description`, `category`, `type` (tipo de prenda, opcional), `subtype` (estilo, texto libre opcional: pestañas dentro del tipo), `tag` (`""`, `new`, `collection`: etiqueta que pone el admin), `size[]`, `sizeStock[]` (`size`, `qty`), `images[]`, `colors[]` (`name`, `hex`, `images[]`), `purchasePrice`, `salePrice`, `isOnSale`, `discountPercentage`, `stock`, `flashStartsAt`, `flashEndsAt`, timestamps. `imageUrl` queda solo por compatibilidad.
- Fotos en GridFS (bucket `images`); el producto guarda la ruta `/api/images/<id>` (o una URL externa). Se comprimen en el navegador (`src/lib/compressImage.ts`) antes de subir: límite de Server Actions en `next.config.ts` (`bodySizeLimit`).
- No aceptar SVG en las subidas: se sirven desde nuestro dominio y podrían ejecutar scripts.
- Categorías (`men`, `women`, `boy`, `girl`), tipos de prenda, `TYPES_BY_CATEGORY` (tipos válidos por categoría) y etiquetas se definen solo en `src/lib/categories.ts`; los enums del esquema salen de ahí. El servidor rechaza un tipo que no corresponda a la categoría.
- Menú de la tienda: `getMenuFacets()` muestra en cada categoría solo los tipos de su lista y los colores de la paleta que tienen productos. El header usa `connection()` (se arma en cada petición).
- Colección `homesections`: `kind` (`hero` | `products`), `order`, `eyebrow`, `title`, `image`, `imageMobile` (hero), `categories[]`, `source` (`new` = con etiqueta, `latest` = últimas subidas), `type` (products). Portada `/` sin filtros = secciones en orden (ofertas debajo de la primera imagen) + "Todos los productos"; con filtros = catálogo. La tienda oculta una imagen sin foto, una pestaña sin productos y un carrusel vacío; el admin las ve en la vista previa. Pestañas siempre en orden Mujer, Hombre, Niña, Niño.
- Página de colección = `/?category=` sin `q`: filtros `type`, `sub`, `color`, `size`, `tag` (`new` | `collection` | `fresh`; `new=1` del menú = `fresh`), `sort` (`new`, `price-asc`, `price-desc`; precio con descuento). Un filtro a la vez por grupo, con enlaces. Una tarjeta por color (sus fotos); el enlace lleva `?color=`. Fuera de la colección, la tarjeta muestra solo el color de su portada. Opciones del panel salen de lo que hay en la categoría/tipo/estilo con stock.
- La tienda (catálogo, búsqueda, menú y carrusel) solo muestra productos con `stock > 0`; el admin ve todos. La página de un agotado sigue accesible por enlace y marca "Agotado".
- Filtro por color: compara `colors.name` con los nombres de `PALETTE` (sin mayúsculas). Un color con otro nombre no aparece en el filtro.
- Precios en pesos colombianos (COP), enteros, sin decimales.
- Stock por talla: el servidor calcula `size` y `stock` (total) a partir de `sizeStock`; sin tallas, `stock` es el de talla única. Productos antiguos sin `sizeStock`: el formulario pone todo el stock en la primera talla.
- Al editar, las fotos quitadas se borran de GridFS **después** de guardar; `deleteImages` solo toca rutas `/api/images/` (nunca URLs externas).
- `scripts/seed.mjs` escribe directo en la colección sin validar: si cambias el esquema, actualiza también el seed.

## Precios y privacidad (fácil equivocarse)
- Las lecturas de la tienda ocultan agotados; las páginas del admin pasan `getProducts({ withSoldOut: true })`.
- `purchasePrice` es el costo interno: nunca debe llegar al cliente. Toda lectura pública lo excluye con `PUBLIC_FIELDS` en `src/lib/products.ts`. La única excepción es `getAdminProduct` (editar), solo en páginas que llaman a `requireAdmin()`.
- `finalPrice` no se guarda: se calcula en el servidor (`salePrice` menos `discountPercentage` si `isOnSale`).
- No quites la caché de conexión en `globalThis` ni la reutilización de `models.Product`: sin ellas el hot reload rompe la conexión.

## Pedidos (fácil equivocarse)
- Colecciones `orders` (`number` LM-0001, `user`, `customer` {name, phone, city, neighborhood, address, notes}, `items[]` copia de nombre/color/talla/foto/precio, `total`, `status`, `estimatedAt`, `stockTaken`, `history[]`), `counters` (consecutivo) y `settings` (`_id: "store"`: `whatsapp`, `deliveryDays`).
- Pedir exige sesión; máx. 5 pedidos por hora por cuenta. Precio, stock y total se calculan en el servidor (nunca con lo del carrito); si algo cambió, se avisa y se actualiza el carrito.
- Al crear el pedido **no** se envía WhatsApp ni se toca el stock: queda Pendiente. El stock se descuenta (actualización condicional por talla) al pasar a Empacado/Enviado/Entregado y se devuelve al volver atrás o cancelar (`stockTaken`).
- La admin avisa al cliente con "Avisar al cliente por WhatsApp" (mensaje del estado actual). Envío y pago se acuerdan por WhatsApp (sin pago en línea).
- Teléfono y dirección solo los ven el admin y el dueño: `getOrderFor` filtra por usuario.
- Entrega estimada = hoy + `deliveryDays` días hábiles (sin festivos); la admin la cambia en cada pedido.

## Punto de venta (fácil equivocarse)
- Colección `sales` (`number` V-0001, `seller`, `items[]` copia con `unitPrice` = precio de la tienda al vender, `subtotal`, `discount` {type amount|percent, value, amount}, `total`, `method` cash|nequi|transfer, `received`, `customer`, `delivery` {enabled, address…} sin costo extra, `soldAt`, `day` AAAA-MM-DD, `source`).
- El stock se mueve **solo** con `moveStock` de `src/lib/stock.ts` (condicional por talla; si una prenda falla, devuelve lo ya descontado). La venta descuenta al cobrar; si no se guarda, devuelve el stock.
- Precios, descuento y total se calculan en el servidor (`discountAmount`). La fecha de venta: el vendedor siempre vende hoy (el servidor la fija); solo el admin puede poner una fecha pasada, nunca futura. El resumen agrupa por `day`.
- El vendedor solo: vender, consultar inventario, apartados y préstamos. No crea/edita productos ni ve `purchasePrice`. Cada página llama a `requirePos()` y cada acción a `getPosUser()`.
- Vender (`/pos`) es solo para ventas. Apartados y préstamos se crean en su sección con `?crear=1` (`/pos/apartados?crear=1`, `/pos/prestamos?crear=1`), con el mismo `PosRegister` y su `mode` fijo (todo envía a `submitPos`).
- Apartados (`layaways`, A-0001): al apartar las prendas salen del stock; `payments[]` con `day`; se entrega solo con saldo en cero. Vencido o cancelado → `status: credit`: prendas vuelven al stock y lo abonado queda en `creditLeft` (saldo a favor). Se usa en una venta con el número del apartado (`sale.credit`), descontando `creditLeft` con actualización condicional.
- Préstamos (`loans`, P-0001): al prestar salen del stock; devuelto → vuelven; vendido → crea la venta (`source: "loan"`) sin mover stock.
- Cambios (`exchanges`, C-0001): hasta `EXCHANGE_DAYS` (15) días desde la venta o el pedido web (este solo si ya está Empacado/Enviado/Entregado). Una prenda por una (1 unidad); su valor = lo pagado por unidad (con el descuento de la venta repartido). La nueva debe valer igual o más; se cobra la diferencia. Sale primero la nueva, luego vuelve la devuelta. No es venta nueva. Una prenda que llegó por un cambio no se vuelve a cambiar. La venta guardada (`Sale`) **no** se modifica: `applyExchanges` la muestra con la nueva y la etiqueta "Cambio"; Ventas lista solo ventas (la cambiada con la prenda nueva). En Cambios no se listan ventas o pedidos sin prendas por cambiar. El ticket sigue siendo el de la venta original.
- Cierre de caja (`cashclosings`, en `/pos/resumen` con `CloseRegister.tsx`): solo se cuenta el efectivo; esperado = base + efectivo del día (calculado en el servidor con `getDaySummary`); guarda diferencia, totales por método y origen. Se puede seguir vendiendo: si el total cambió después del cierre, el resumen avisa y deja "Cerrar de nuevo" (vale el último). Comprobante imprimible.
- Resumen del día: dinero recibido por método = ventas − saldo a favor usado + abonos del día + diferencias de cambios (el saldo a favor ya entró el día del abono); pedidos web aparte.
- El stock es por talla, **no por color** (`sizeStock` no tiene color): el inventario por color muestra el stock compartido y lo avisa.

## Cuentas y permisos (fácil equivocarse)
- Colecciones `users` (`name`, `email`, `username`, `passwordHash`, `role`: `customer`|`pos`|`admin`) y `sessions` (hash SHA-256 del token, `user`, `expiresAt` con índice TTL).
- Contraseñas con `scrypt` (formato `sal:hash`); `passwordHash` nunca sale del servidor. Cookie `ludymar-sesion` `httpOnly` con token al azar.
- `src/proxy.ts` solo revisa que exista la cookie en `/admin`, `/pos` y `/perfil`. La validación real: `requireAdmin()`/`requireUser()` en cada página (también bajo `/admin`: el layout no se vuelve a ejecutar al navegar) e `isAdmin()` al inicio de **cada** Server Action del admin.
- Registro: la cuenta nace con `emailVerified: false` y se envía un enlace "Activar mi cuenta" (24 h). Sin activar no se puede ingresar (sale "Enviar el enlace otra vez"). Sin el campo (cuentas viejas, admin, vendedores) = activa. La activación ocurre al tocar el botón de la página, no al abrir el enlace (los lectores de correo abren enlaces solos).
- Enlaces del correo (`authtokens`): token al azar, se guarda solo su SHA-256, un solo uso, vencen con índice TTL (activar 24 h, contraseña nueva 30 min), máx. uno cada 60 s. Los enlaces se arman con `appUrl()`, nunca con el encabezado Host. "Olvidé mi contraseña" y "reenviar" responden igual exista o no el correo.
- Límite de ingreso (`loginattempts`): 5 intentos fallidos por correo/usuario cada 15 min. Cambiar o recuperar la contraseña cierra las demás sesiones.
- "Eliminar mi cuenta" (`deleteAccount`, al final de Mi perfil, solo clientes, pide la contraseña y cuenta para el límite de intentos): no se permite con pedidos en curso; borra cuenta, sesiones y enlaces; sus pedidos entregados/cancelados se conservan con `customer` anonimizado ("Cliente eliminado", teléfono/barrio/dirección "—", ciudad se queda). El correo queda libre para registrarse otra vez.
- La contraseña de prueba del admin es solo para local: cambiarla antes de publicar.

## Fechas de ofertas (fácil equivocarse)
- Un día "AAAA-MM-DD" se interpreta en `STORE_TIME_ZONE` (`src/lib/dates.ts`). Nunca uses `new Date("AAAA-MM-DD")` ni `toISOString()` para días de la tienda: son UTC y corren el día.
- Oferta relámpago vigente si `isOnSale` y `flashStartsAt <= ahora < flashEndsAt`. El descuento (`finalPrice`) también respeta esas fechas; sin fechas, aplica siempre que `isOnSale`. Las etiquetas de descuento se muestran si `finalPrice < salePrice`, no por `isOnSale`. "Quitar" la oferta pone `isOnSale: false`. `flashEndsAt` es exclusivo (00:00 del día siguiente al último); para mostrar el último día usa `flashEndsAt - 1`.
- La vigencia se calcula en el servidor (páginas `force-dynamic`); las ofertas vencen solas, sin tareas programadas.
- "Esta semana" = desde hoy hasta el domingo.

## Forma de trabajar
- Haz solo lo que se pide: no añadas funcionalidades por tu cuenta.
- Cambios pequeños y enfocados; no reescribas lo que ya funciona.
- Al terminar, resume qué has cambiado (`archivo:línea`), qué quedó pendiente y cómo verificarlo.

## Memoria
- Al empezar, lee `MEMORY.md` para conocer el estado del proyecto y las desiciones tomadas. 
- Al terminar una tarea, actualízalo: estado actual, desiciones importantes (con su porqué) y errores a evitar.
- Mantenlo breve (máximo ~50 líneas): resume o elimina lo que ya no aporte.
- Si algo se convierte en una regla permanente, propón moverlo a `AGENTS.md` en lugar de dejarlo en la memoria.
- No guardes nunca datos sensibles (claves, tokens, datos personales.)

## Límites
- ✅ Siempre: excluir `purchasePrice` en las lecturas, mantener los textos en español, verificar tipos.
- ✅ Siempre: actualizar `MEMORY.md` al terminar cada tarea.
- ⚠️ Pregunta antes: añadir dependencias, cambiar el esquema de `Product`, crear rutas nuevas, tocar `.env.local`, cambiar el tamaño máximo de subida o el formato de compresión de fotos.
- 🚫 Nunca: exponer costos o credenciales al cliente, borrar datos de la BD por cuenta propia (solo la acción Eliminar del admin, con confirmación), editar el bloque `nextjs-agent-rules`.

## Verificación
- No hay tests ni lint. Ejecuta `npx tsc --noEmit` y `npm run build`.
- Con `npm run dev`: revisar que `/` liste productos, que `/?category=women` filtre, que el menú se despliegue al pasar el mouse por una categoría y que `/?q=texto` busque por nombre; crear un producto en `/admin` y verlo en el catálogo.
- Confirmar que `purchasePrice` no aparece en el HTML de `/` ni de `/producto/<id>`.
- Panel: lista en tarjetas (Editar / Ver); al escribir un precio sale el punto de mil; crear producto → abre su edición con "Cambios guardados"; editar (quitar/agregar fotos, stock por talla) y "Ver en tienda"; Eliminar (dentro de Editar) pide confirmación, vuelve a la lista con "Producto eliminado" y lo quita de la tienda.
- Si `tsc` da errores raros en `.next/types` o `.next/dev/types` tras crear o mover rutas o layouts: borrar `tsconfig.tsbuildinfo` y `.next/types`, y volver a compilar.
- Panel: en `/admin` no aparece la barra de la tienda ni el carrito; barra lateral en computador; en el celular, barra "LudyMar · Panel" con ☰ que abre las opciones.
- Catálogo TV: `/admin/catalogos` → "+ Nuevo catálogo" → agregar prendas, color, ↑ ↓ → Guardar → "Ver en pantalla": pasa las fotos solas, R gira, ← → cambia; `purchasePrice` no aparece en el HTML; "Pausar link" → "no disponible". Borrar el catálogo de prueba.
- POS C: `/pos/cambios` → tarjeta de la venta del mes → "Cambiar esta" → solo salen prendas de igual o mayor valor ("Mismo valor" / "+ $") → prenda nueva → cobrar diferencia; stock: devuelta +1, nueva −1; la prenda sale "Ya cambiada"; el resumen suma solo la diferencia. Borrar lo de prueba.
- POS B: apartado con abono → abonar → "saldo a favor" (stock vuelve) → venta con ese saldo (por pagar baja); préstamo → vendido (crea venta) / devuelto (stock vuelve); el resumen cuadra. Borrar lo de prueba.
- POS: en `/pos` buscar prenda → talla → Agregar; descuento %, efectivo con vuelto, domicilio → Cobrar; ticket correcto, stock de esa talla baja, `/pos/resumen` cuadra por método. Borrar las ventas de prueba y devolver su stock.
- Cuentas (correo): crear cuenta → "Revisa tu correo" → enlace → "Activar mi cuenta" → `/perfil?activada=1`; ingresar sin activar → aviso + reenviar; "¿Olvidaste tu contraseña?" → enlace → contraseña nueva; 6.º intento fallido → "Demasiados intentos"; Mi cuenta → Cambiar contraseña. Eliminar mi cuenta: contraseña mala → error; con pedido en curso → no deja; sin pedidos en curso → `/login?eliminada=1` y su pedido viejo sale "Cliente eliminado". Borrar las cuentas y pedidos de prueba.
- Cuentas: `/admin` y `/perfil` sin sesión redirigen a `/login`; contraseña mala muestra error; admin entra a `/admin`, cliente a `/perfil`; "Cerrar sesión" vuelve a `/login`.
- Portada: en `/admin/inicio` → "+ Imagen de presentación" (subir foto) y "+ Carrusel de prendas" → Guardar; la vista previa cambia y `/` muestra ambas; las pestañas Mujer/Hombre cambian las prendas; ↑ ↓ reordena.
- Colección: `/?category=men` → pestañas de tipos, colores arriba a la derecha, número de productos; cada filtro y orden cambia la lista; tocar de nuevo un filtro lo quita; "Limpiar filtros" si no hay resultados; poner Estilo a dos joggers y ver sus pestañas en Hombre › Joggers. Al bajar aparece la burbuja ↑.
- Ofertas: en `/admin/ofertas` → "+" → buscar y elegir producto → "Hoy" → Guardar; aparece su tarjeta y el producto en el carrusel de `/`. Con fechas pasadas pasa a "Terminadas" y la tienda deja de mostrar el descuento.
- Catálogo: al pasar el mouse por la foto aparece la 2ª foto (sin zoom); la tarjeta muestra solo nombre, color y precio.
- Detalle: cambiar color cambia las fotos; zoom solo al hacer clic (diálogo); la cantidad respeta el stock; "Guía de tallas" abre la tabla.
- Carrito: agregar muestra la animación y abre el panel con subtotal; al recargar, el carrito sigue.
- Pedido: con sesión, carrito → "Realizar pedido" → datos → "Confirmar pedido" → `/pedido/LM-…` con línea de tiempo y carrito vacío; aparece en "Mis compras" y en `/admin/pedidos`. Pasar a Empacado descuenta el stock de esa talla; Cancelar lo devuelve. Borrar los pedidos de prueba que crees.
- Subida desde el celular: `http://<IP-local>:3000/admin` en la misma red; las fotos quedan en `images.files` (< 500 KB c/u).
- Tras cambiar `next.config.ts` o el esquema, reinicia `npm run dev` (el modelo se cachea en hot reload).


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
