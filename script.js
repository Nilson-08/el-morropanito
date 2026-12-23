
    // =====================================================
    // IMPORTACIONES EL MORROPANITO
    // PRODUCTOS, CATEGORÍAS, CARRITO, PEDIDOS Y TALLER
    // SUPABASE + LOCALSTORAGE
    // =====================================================


    // =====================================================
    // VARIABLES GENERALES
    // =====================================================

    let productos = [];
    let categorias = [];
    let carrito = [];
    let procesandoPedido = false;

    const CLAVE_PEDIDOS = "pedidosMorropanito";
    const CLAVE_REPARACIONES = "reparacionesMorropanito";


    // =====================================================
    // FUNCIONES AUXILIARES
    // =====================================================

    function obtenerDatosLocales(clave) {
        try {
            const datos = JSON.parse(localStorage.getItem(clave));
            return Array.isArray(datos) ? datos : [];
        } catch (error) {
            console.error("Error al leer datos locales:", error);
            return [];
        }
    }

    function guardarDatosLocales(clave, datos) {
        localStorage.setItem(clave, JSON.stringify(datos));
    }

    function crearElemento(etiqueta, texto = "", clase = "") {
        const elemento = document.createElement(etiqueta);

        elemento.textContent = texto;

        if (clase) {
            elemento.className = clase;
        }

        return elemento;
    }

    function generarCodigo(prefijo) {
        return prefijo + "-" + Date.now().toString(36).toUpperCase();
    }


    // =====================================================
    // PRODUCTOS Y CATEGORÍAS - SUPABASE
    // =====================================================

    async function cargarProductos() {

        const { data, error } = await supabaseClient
            .from("products")
            .select(`
                id,
                name,
                price,
                stock,
                image_url,
                category_id,
                featured,
                categories (
                    name
                )
            `)
            .eq("active", true)
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Error al cargar productos:", error.message);
            return;
        }

        productos = (data || []).map(producto => ({
            id: producto.id,
            nombre: producto.name,
            categoria: producto.categories?.name || "",
            categoriaId: producto.category_id,
            precio: Number(producto.price),
            cantidad: Number(producto.stock),
            imagen: producto.image_url || "imagenes/motobomba.jpg",
            destacado: producto.featured === true
        }));

        await cargarCategoriasPublicas();

        mostrarProductosDestacados();
    }


    // =====================================================
    // CARGAR CATEGORÍAS PÚBLICAS
    // =====================================================

   
async function cargarCategoriasPublicas() {

    const { data, error } = await supabaseClient
        .from("categories")
        .select("id, name")
        .eq("active", true)
        .order("name");

    if (error) {
        console.error("Error al cargar categorías:", error.message);
        return;
    }

    categorias = data || [];

    const contenedor = document.getElementById("lista-categorias");

    if (!contenedor) return;

    contenedor.replaceChildren();

    categorias.forEach(categoria => {

        const boton = crearElemento(
            "button",
            categoria.name,
            "boton-categoria"
        );

        boton.type = "button";

        boton.addEventListener("click", function() {
            filtrarProductos(categoria.id, categoria.name);
        });

        contenedor.appendChild(boton);
    });
}



    // =====================================================
    // MOSTRAR PRODUCTOS
    // =====================================================

    function mostrarProductos(lista) {

        const contenedor = document.getElementById("lista-productos");

        if (!contenedor) return;

        contenedor.replaceChildren();

        if (!lista || lista.length === 0) {
            contenedor.textContent =
                "No hay productos disponibles en esta sección.";
            return;
        }

        lista.forEach(producto => {

            const tarjeta = crearElemento("div", "", "producto");

            const imagen = document.createElement("img");
            imagen.src = producto.imagen;
            imagen.alt = producto.nombre;
            imagen.loading = "lazy";

            const titulo = crearElemento("h3", producto.nombre);

            const disponibilidad = crearElemento(
                "p",
                "Disponibles: " + producto.cantidad
            );

            const precio = crearElemento(
                "div",
                "S/ " + producto.precio.toFixed(2),
                "precio"
            );

            const boton = crearElemento("button", "Agregar al carrito");

            boton.type = "button";
            boton.disabled = producto.cantidad <= 0;

            boton.addEventListener("click", function() {
                agregarAlCarrito(producto.id);
            });

            tarjeta.append(
                imagen,
                titulo,
                disponibilidad,
                precio,
                boton
            );

            contenedor.appendChild(tarjeta);
        });
    }


    // =====================================================
    // MOSTRAR PRODUCTOS DESTACADOS
    // =====================================================

    function mostrarProductosDestacados() {

        const titulo = document.getElementById("titulo-catalogo");

        if (titulo) {
            titulo.textContent = "Productos destacados";
        }

        const destacados = productos.filter(
            producto => producto.destacado === true
        );

        mostrarProductos(destacados);
    }


    // =====================================================
    // FILTRAR PRODUCTOS POR CATEGORÍA
    // =====================================================

    function filtrarProductos(categoriaId, nombreCategoria) {

        const titulo = document.getElementById("titulo-catalogo");

        if (titulo) {
            titulo.textContent = "Productos de " + nombreCategoria;
        }

        const filtrados = productos.filter(
            producto => producto.categoriaId === categoriaId
        );

        mostrarProductos(filtrados);
    }


    // =====================================================
    // CARRITO DE COMPRAS
    // =====================================================

    function agregarAlCarrito(id) {

        const producto = productos.find(p => p.id === id);

        if (!producto) return;

        const existente = carrito.find(p => p.id === id);

        const cantidadActual = existente
            ? existente.cantidadCarrito
            : 0;

        if (cantidadActual >= producto.cantidad) {
            alert("No hay más unidades disponibles de este producto.");
            return;
        }

        if (existente) {
            existente.cantidadCarrito++;
        } else {
            carrito.push({
                ...producto,
                cantidadCarrito: 1
            });
        }

        mostrarCarrito();
    }


   
// =====================================================
// MOSTRAR CARRITO
// =====================================================

function mostrarCarrito() {

    const lista = document.getElementById("lista-carrito");
    const totalElemento = document.getElementById("total-carrito");
    const contador = document.getElementById("contador-carrito");

    if (!lista || !totalElemento || !contador) return;

    lista.replaceChildren();

    let total = 0;
    let cantidadTotal = 0;

    if (carrito.length === 0) {
        lista.appendChild(
            crearElemento(
                "p",
                "Todavía no has agregado productos.",
                "carrito-vacio"
            )
        );
    }

    carrito.forEach(producto => {

        const subtotal = producto.precio * producto.cantidadCarrito;

        total += subtotal;
        cantidadTotal += producto.cantidadCarrito;

        const item = crearElemento("div", "", "item-carrito");
        const informacion = document.createElement("div");

        const titulo = crearElemento("h3", producto.nombre);

        const precio = crearElemento(
            "p",
            "Precio: S/ " + producto.precio.toFixed(2)
        );

        const subtotalTexto = crearElemento(
            "p",
            "Subtotal: S/ " + subtotal.toFixed(2)
        );

        informacion.append(titulo, precio, subtotalTexto);

        const controles = document.createElement("div");

        const botonMenos = crearElemento("button", "-");
        botonMenos.type = "button";

        botonMenos.addEventListener("click", function() {
            cambiarCantidad(producto.id, -1);
        });

        const cantidad = crearElemento(
            "span",
            String(producto.cantidadCarrito)
        );

        const botonMas = crearElemento("button", "+");
        botonMas.type = "button";

        botonMas.addEventListener("click", function() {
            cambiarCantidad(producto.id, 1);
        });

        const botonEliminar = crearElemento(
            "button",
            "Eliminar",
            "eliminar"
        );

        botonEliminar.type = "button";

        botonEliminar.addEventListener("click", function() {
            eliminarDelCarrito(producto.id);
        });

        controles.append(
            botonMenos,
            cantidad,
            botonMas,
            botonEliminar
        );

        item.append(informacion, controles);
        lista.appendChild(item);
    });

    totalElemento.textContent = "S/ " + total.toFixed(2);
    contador.textContent = cantidadTotal;

    // =========================================
    // RESUMEN DE ENVÍO DEL CARRITO
    // =========================================

    const costoEnvioElemento = document.getElementById("costo-envio-carrito");
    const totalFinalElemento = document.getElementById("total-final-carrito");
    const mensajeEnvioElemento = document.getElementById("mensaje-envio-carrito");

    const entrega = document.querySelector(
        'input[name="tipo-entrega"]:checked'
    );

    const zona = document.querySelector(
        'input[name="zona-entrega"]:checked'
    );

    if (costoEnvioElemento && totalFinalElemento && mensajeEnvioElemento) {

        costoEnvioElemento.textContent = "Por seleccionar";
        totalFinalElemento.textContent = "Por calcular";
        mensajeEnvioElemento.textContent = "";

        if (entrega) {

            if (entrega.value === "Recojo en tienda") {

                costoEnvioElemento.textContent = "Gratis";
                totalFinalElemento.textContent = "S/ " + total.toFixed(2);

            } else if (entrega.value === "Entrega a domicilio") {

                if (!zona) {

                    mensajeEnvioElemento.textContent =
                        "Selecciona tu zona de entrega.";

                } else if (zona.value === "Cerca de Aucayacu") {

                    costoEnvioElemento.textContent = "S/ 2.00";
                    totalFinalElemento.textContent =
                        "S/ " + (total + 2).toFixed(2);

                } else {

                    costoEnvioElemento.textContent = "Por coordinar";
                    totalFinalElemento.textContent =
                        "S/ " + total.toFixed(2) + " + envío pendiente";

                    mensajeEnvioElemento.textContent =
                        "El costo final del envío está pendiente de coordinación.";
                }
            }
        }
    }

    // =========================================
    // RESUMEN FINAL DE LA COMPRA
    // =========================================

    const detalleProductos = document.getElementById("detalle-productos-compra");
    const subtotalCompra = document.getElementById("subtotal-compra");
    const envioCompra = document.getElementById("envio-compra");
    const mensajeEnvioCompra = document.getElementById("mensaje-envio-compra");
    const totalCompra = document.getElementById("total-compra");

    if (
        detalleProductos &&
        subtotalCompra &&
        envioCompra &&
        mensajeEnvioCompra &&
        totalCompra
    ) {

        detalleProductos.replaceChildren();

        if (carrito.length === 0) {

            const mensaje = document.createElement("p");
            mensaje.textContent = "No hay productos en tu carrito.";
            detalleProductos.appendChild(mensaje);

        } else {

            carrito.forEach(producto => {

                const subtotalProducto =
                    producto.precio * producto.cantidadCarrito;

                const linea = document.createElement("p");

                linea.textContent =
                    producto.nombre +
                    " x " + producto.cantidadCarrito +
                    " = S/ " + subtotalProducto.toFixed(2);

                detalleProductos.appendChild(linea);
            });
        }

        subtotalCompra.textContent = "S/ " + total.toFixed(2);

        envioCompra.textContent = "Por seleccionar";
        mensajeEnvioCompra.textContent = "";
        totalCompra.textContent = "Por calcular";

        if (entrega) {

            if (entrega.value === "Recojo en tienda") {

                envioCompra.textContent = "Gratis";
                totalCompra.textContent = "S/ " + total.toFixed(2);

            } else if (entrega.value === "Entrega a domicilio") {

                if (!zona) {

                    mensajeEnvioCompra.textContent =
                        "Selecciona tu zona de entrega.";

                } else if (zona.value === "Cerca de Aucayacu") {

                    envioCompra.textContent = "S/ 2.00";

                    totalCompra.textContent =
                        "S/ " + (total + 2).toFixed(2);

                } else {

                    envioCompra.textContent = "Por coordinar";
                    totalCompra.textContent = "Pendiente";

                    mensajeEnvioCompra.textContent =
                        "Nos comunicaremos contigo para informarte el costo del envío. El total final se confirmará después.";
                }
            }
        }
    }
}



    // =====================================================
    // CAMBIAR CANTIDAD DEL CARRITO
    // =====================================================

    function cambiarCantidad(id, cambio) {

        const producto = carrito.find(p => p.id === id);
        const productoOriginal = productos.find(p => p.id === id);

        if (!producto || !productoOriginal) return;

        const nuevaCantidad = producto.cantidadCarrito + cambio;

        if (nuevaCantidad > productoOriginal.cantidad) {
            alert("No hay más unidades disponibles.");
            return;
        }

        if (nuevaCantidad <= 0) {
            eliminarDelCarrito(id);
            return;
        }

        producto.cantidadCarrito = nuevaCantidad;

        mostrarCarrito();
    }


    // =====================================================
    // ELIMINAR DEL CARRITO
    // =====================================================

    function eliminarDelCarrito(id) {

        carrito = carrito.filter(producto => producto.id !== id);

        mostrarCarrito();
    }


    // =====================================================
    // MOSTRAR FORMULARIO DE COMPRA
    // =====================================================

    const botonFinalizar = document.getElementById(
        "btn-finalizar-compra"
    );

    if (botonFinalizar) {

        botonFinalizar.addEventListener("click", function() {

            if (carrito.length === 0) {
                alert("Primero debes agregar productos al carrito.");
                return;
            }

            const formulario = document.getElementById(
                "formulario-compra"
            );

            if (!formulario) return;

            formulario.style.display = "block";

            formulario.scrollIntoView({
                behavior: "smooth"
            });
        });
    }


    // =====================================================
    // CONFIRMAR PEDIDO
    // =====================================================

    async function confirmarPedido() {

          if (procesandoPedido) {
    return;
}

        const campoNombre = document.getElementById("nombre-cliente");
        const campoTelefono = document.getElementById("telefono-cliente");
        const campoDireccion = document.getElementById("direccion-cliente");

        if (!campoNombre || !campoTelefono || !campoDireccion) return;

        const nombre = campoNombre.value.trim();
        const telefono = campoTelefono.value.trim();
        const direccion = campoDireccion.value.trim();

const entregaSeleccionada = document.querySelector(
    'input[name="tipo-entrega"]:checked'
);

const zonaSeleccionada = document.querySelector(
    'input[name="zona-entrega"]:checked'
);

if (!entregaSeleccionada) {
    alert("Selecciona cómo deseas recibir tu pedido.");
    return;
}

const tipoEntrega = entregaSeleccionada.value;

let costoEnvio = 0;

if (tipoEntrega === "Entrega a domicilio") {

    if (!direccion) {
        alert("Ingresa tu dirección de entrega.");
        return;
    }

    if (!zonaSeleccionada) {
        alert("Selecciona tu zona de entrega.");
        return;
    }

    if (zonaSeleccionada.value === "Cerca de Aucayacu") {
        costoEnvio = 2;
    }

}


        const metodoSeleccionado = document.querySelector(
            'input[name="metodo-pago"]:checked'
        );

       
if (!nombre || !telefono) {
    alert("Completa tu nombre y número de celular.");
    return;
}

if (tipoEntrega === "Entrega a domicilio" && !direccion) {
    alert("Ingresa tu dirección de entrega.");
    return;
}


        if (!/^\d{9}$/.test(telefono)) {
            alert("Ingresa un celular válido de 9 dígitos.");
            return;
        }

        if (!metodoSeleccionado) {
            alert("Selecciona Yape o Plin.");
            return;
        }

        if (carrito.length === 0) {
            alert("Tu carrito está vacío.");
            return;
        }
       
        procesandoPedido = true;

        const codigoPedido = generarCodigo("MOR");

        const total = carrito.reduce(
            (suma, producto) =>
                suma + producto.precio * producto.cantidadCarrito,
            0
        );

     
const totalProductos = carrito.reduce(
    (suma, producto) =>
        suma + producto.precio * producto.cantidadCarrito,
    0
);

const pedido = {
    codigo: codigoPedido,
    cliente: nombre,
    telefono: telefono,
    direccion: tipoEntrega === "Entrega a domicilio" ? direccion : "",
    tipoEntrega: tipoEntrega,
    zonaEntrega: zonaSeleccionada?.value || null,
    costoEnvio: costoEnvio,
    metodoPago: metodoSeleccionado.value,
    productos: carrito.map(producto => ({
        id: producto.id,
        nombre: producto.nombre,
        precio: producto.precio,
        cantidad: producto.cantidadCarrito
    })),
    total: totalProductos + costoEnvio,
    estado: "Pendiente de pago",
    fecha: new Date().toISOString()
};


  
    // GUARDAR PEDIDO Y DESCONTAR STOCK MEDIANTE EDGE FUNCTION

   
const { data, error } = await supabaseClient.functions.invoke(
    "registrar-pedido",
    {
        body: {
            codigo: pedido.codigo,
            cliente: pedido.cliente,
            telefono: pedido.telefono,
            direccion: pedido.direccion,
            metodo_pago: pedido.metodoPago,
            tipo_entrega: pedido.tipoEntrega,
            zona_entrega: pedido.zonaEntrega,
            productos: pedido.productos.map(producto => ({
                id: producto.id,
                cantidad: producto.cantidad
            }))
        }
    }
);


    if (error || !data?.success) {
        console.error("Error al registrar pedido:", error || data);

        procesandoPedido = false;

        alert(
            data?.error ||
            "No se pudo registrar el pedido. Inténtalo nuevamente."
        );

        return;
    }

    console.log("Pedido registrado y stock actualizado correctamente.");

    // Actualizar productos y stock desde Supabase
await cargarProductos();


        const resultado = document.getElementById("resultado-pedido");

       
if (resultado) {

    resultado.replaceChildren();

    const tarjeta = crearElemento("div", "", "resultado-pedido");

    const totalServidor = Number(data.pedido.total);
    const costoEnvioServidor = Number(data.pedido.costo_envio);
    const estadoServidor = data.pedido.estado;

    tarjeta.append(
        crearElemento("h2", "¡Pedido registrado!"),
        crearElemento("p", "Código: " + codigoPedido),
        crearElemento("p", "Cliente: " + nombre),
        crearElemento("p", "Método de pago: " + metodoSeleccionado.value),
        crearElemento("p", "Tipo de entrega: " + data.pedido.tipo_entrega)
    );

    if (data.pedido.tipo_entrega === "Entrega a domicilio") {
        tarjeta.append(
            crearElemento("p", "Costo de envío: S/ " + costoEnvioServidor.toFixed(2))
        );
    }

    if (estadoServidor === "Pendiente de coordinar envío") {

        tarjeta.append(
            crearElemento(
                "h3",
                "Subtotal de productos: S/ " + totalServidor.toFixed(2)
            ),
            crearElemento(
                "p",
                "El costo del envío está pendiente de coordinación."
            ),
            crearElemento(
                "p",
                "Nos comunicaremos contigo para informarte el monto final. Espera nuestra confirmación antes de realizar el pago."
            )
        );

    } else {

        tarjeta.append(
            crearElemento(
                "h3",
                "Total: S/ " + totalServidor.toFixed(2)
            )
        );

    }

    tarjeta.append(
        crearElemento("p", "Estado: " + estadoServidor),
        crearElemento("p", "Guarda tu código para consultar tu pedido.")
    );

    resultado.appendChild(tarjeta);
}


        carrito = [];

        mostrarCarrito();

        const formulario = document.getElementById("formulario-compra");

        if (formulario) {
            formulario.style.display = "none";
        }

        campoNombre.value = "";
        campoTelefono.value = "";
        campoDireccion.value = "";

// Reiniciar las opciones de entrega
document.querySelectorAll('input[name="tipo-entrega"]').forEach(opcion => {
    opcion.checked = false;
});

document.querySelectorAll('input[name="zona-entrega"]').forEach(opcion => {
    opcion.checked = false;
});

// Ocultar los datos de domicilio
const datosDomicilio = document.getElementById("datos-domicilio");

if (datosDomicilio) {
    datosDomicilio.style.display = "none";
}

campoDireccion.required = false;


        document.querySelectorAll(
            'input[name="metodo-pago"]'
        ).forEach(opcion => {
            opcion.checked = false;
        });

        const instrucciones = document.getElementById("instrucciones-pago");

        if (instrucciones) {
            instrucciones.style.display = "none";
        }

        if (resultado) {
            resultado.scrollIntoView({ behavior: "smooth" });
        }
       
        procesandoPedido = false;
    }


    // =====================================================
    // INSTRUCCIONES DE YAPE Y PLIN
    // =====================================================

    document.querySelectorAll(
        'input[name="metodo-pago"]'
    ).forEach(opcion => {

        opcion.addEventListener("change", function() {

            const instrucciones = document.getElementById(
                "instrucciones-pago"
            );

            const titulo = document.getElementById("titulo-pago");
            const mensaje = document.getElementById("mensaje-pago");

            if (!instrucciones || !titulo || !mensaje) return;

            instrucciones.style.display = "block";

            if (this.value === "Yape") {

                titulo.textContent = "Pago mediante Yape";

                mensaje.textContent =
                    "Realiza el pago mediante Yape al número de la tienda.";

            } else if (this.value === "Plin") {

                titulo.textContent = "Pago mediante Plin";

                mensaje.textContent =
                    "Realiza el pago mediante Plin al número de la tienda.";
            }
        });
    });

    // CARGAR PEDIDOS DESDE SUPABASE

    
async function cargarPedidosSupabase() {

    const { data, error } = await supabaseClient
        .from("orders")
        .select("*")
        .order("fecha", { ascending: false });

    if (error) {
        console.error("Error al cargar pedidos:", error);
        return [];
    }

    return (data || []).map(pedido => ({
        codigo: pedido.codigo,
        cliente: pedido.cliente,
        telefono: pedido.telefono,
        direccion: pedido.direccion,
        metodoPago: pedido.metodo_pago,
        productos: pedido.productos || [],
        total: Number(pedido.total),
        estado: pedido.estado,
        fecha: pedido.fecha
            ? new Date(pedido.fecha).toLocaleString("es-PE")
            : "Sin fecha"
    }));
}


    // =====================================================
    // MOSTRAR PEDIDOS EN ADMINISTRACIÓN
    // =====================================================

    
async function mostrarPedidos() {

    const contenedor = document.getElementById("lista-pedidos");

    if (!contenedor) return;

    contenedor.textContent = "Cargando pedidos...";

    // Obtener pedidos desde Supabase
    const pedidos = await cargarPedidosSupabase();

    const totalPedidos = document.getElementById("total-pedidos");
    const pendientes = document.getElementById("pedidos-pendientes");
    const confirmados = document.getElementById("pedidos-confirmados");

    if (totalPedidos) {
        totalPedidos.textContent = pedidos.length;
    }

    if (pendientes) {
    pendientes.textContent = pedidos.filter(
        pedido => pedido.estado === "Pendiente de pago"
    ).length;
}

    if (confirmados) {
        confirmados.textContent = pedidos.filter(
            pedido => pedido.estado === "Pago verificado"
        ).length;
    }

    contenedor.replaceChildren();

    if (pedidos.length === 0) {
        contenedor.textContent = "No hay pedidos registrados.";
        return;
    }

    pedidos.forEach(pedido => {

        const tarjeta = crearElemento(
            "div",
            "",
            "pedido-administracion"
        );

        tarjeta.append(
            crearElemento("h3", "Pedido: " + pedido.codigo),
            crearElemento("p", "Cliente: " + pedido.cliente),
            crearElemento("p", "Celular: " + pedido.telefono),
            crearElemento("p", "Dirección: " + pedido.direccion),
            crearElemento("p", "Método de pago: " + pedido.metodoPago),
            crearElemento("p", "Fecha: " + pedido.fecha),
            crearElemento("h4", "Productos:")
        );

        const listaProductos = document.createElement("ul");

        (pedido.productos || []).forEach(producto => {

            const subtotal = Number(producto.precio) * Number(producto.cantidad);

            listaProductos.appendChild(
                crearElemento(
                    "li",
                    producto.nombre +
                    " - " + producto.cantidad +
                    " unidades - S/ " + subtotal.toFixed(2)
                )
            );
        });

        tarjeta.appendChild(listaProductos);

        tarjeta.append(
            crearElemento(
                "h3",
                "Total: S/ " + Number(pedido.total).toFixed(2)
            ),
            crearElemento("p", "Estado: " + pedido.estado)
        );

        
const pagoVerificado = pedido.estado === "Pago verificado";

const botonPago = crearElemento(
    "button",
    pagoVerificado
        ? "Cancelar pago verificado"
        : "Marcar pago verificado"
);

botonPago.type = "button";

botonPago.addEventListener("click", function() {

    if (pagoVerificado) {
        actualizarEstado(pedido.codigo, "Pendiente de pago");
    } else {
        actualizarEstado(pedido.codigo, "Pago verificado");
    }

});


        const botonPreparado = crearElemento(
            "button",
            "Pedido preparado"
        );

        botonPreparado.type = "button";
        botonPreparado.disabled = pedido.estado === "Entregado";

        botonPreparado.addEventListener("click", function() {
            actualizarEstado(pedido.codigo, "Pedido preparado");
        });

        const botonEntregado = crearElemento(
            "button",
            "Marcar entregado"
        );

        botonEntregado.type = "button";
        botonEntregado.disabled = pedido.estado === "Entregado";

        botonEntregado.addEventListener("click", function() {
            actualizarEstado(pedido.codigo, "Entregado");
        });

        tarjeta.append(
            botonPago,
            botonPreparado,
            botonEntregado
        );

        contenedor.appendChild(tarjeta);
    });
}


  
   
// ACTUALIZAR ESTADO DEL PEDIDO EN SUPABASE

async function actualizarEstado(codigo, nuevoEstado) {

    // Verificar permisos de administrador
    const esAdmin = await verificarAdministrador();

    if (!esAdmin) {
        alert("No tienes permisos para modificar pedidos.");
        return;
    }

    if (nuevoEstado === "Pago verificado") {

        const confirmar = confirm(
            "¿Has comprobado el pago directamente en la cuenta de la tienda?"
        );

        if (!confirmar) return;
    }

    if (nuevoEstado === "Pendiente de pago") {

        const confirmar = confirm(
            "¿Deseas cancelar la verificación del pago y devolver el pedido a Pendiente de pago?"
        );

        if (!confirmar) return;
    }

    const { data, error } = await supabaseClient
        .from("orders")
        .update({
            estado: nuevoEstado
        })
        .eq("codigo", codigo)
        .select("codigo");

    if (error) {
        console.error("Error al actualizar el pedido:", error);
        alert("No se pudo actualizar el estado del pedido.");
        return;
    }

    if (!data || data.length === 0) {
        alert("No se encontró el pedido o no tienes permisos para actualizarlo.");
        return;
    }

    await mostrarPedidos();

    alert("Estado actualizado correctamente.");
}


    // =====================================================
    // REGISTRAR REPARACIONES
    // =====================================================

   
const formularioReparacion = document.getElementById("formulario-reparacion");

if (formularioReparacion) {
    formularioReparacion.addEventListener("submit", async function(event) {
        event.preventDefault();

        const cliente = document.getElementById("cliente-reparacion").value.trim();
        const telefono = document.getElementById("telefono-reparacion").value.trim();
        const maquina = document.getElementById("maquina-reparacion").value.trim();
        const problema = document.getElementById("problema-reparacion").value.trim();
        const fecha = document.getElementById("fecha-reparacion").value;

        if (!/^\d{9}$/.test(telefono)) {
            alert("Ingresa un número de teléfono válido de 9 dígitos.");
            return;
        }

        if (!cliente || !maquina || !problema || !fecha) {
            alert("Completa todos los campos.");
            return;
        }

        const codigo = generarCodigo("REP");

        const reparacion = {
            codigo: codigo,
            cliente: cliente,
            telefono: telefono,
            maquina: maquina,
            problema: problema,
            fecha: fecha,
            diagnostico: "Pendiente de diagnóstico",
            trabajo: "Pendiente",
            repuestos: "Ninguno registrado",
            precio: 0,
            estado: "Recibido",
            historial: [
                {
                    estado: "Recibido",
                    fecha: new Date().toLocaleString("es-PE")
                }
            ]
        };

        const { error } = await supabaseClient
            .from("repairs")
            .insert([reparacion]);

        if (error) {
            console.error("Error al registrar la reparación:", error);
            alert("No se pudo registrar la reparación. Inténtalo nuevamente.");
            return;
        }

        const resultado = document.getElementById("resultado-reparacion");

        if (resultado) {
            resultado.style.display = "block";
            resultado.textContent = "";

            const titulo = document.createElement("h3");
            titulo.textContent = "¡Reparación registrada!";

            const mensaje = document.createElement("p");
            mensaje.textContent = "Tu código de seguimiento es: " + codigo;

            const indicacion = document.createElement("p");
            indicacion.textContent = "Guarda este código para consultar el estado de tu reparación.";

            resultado.appendChild(titulo);
            resultado.appendChild(mensaje);
            resultado.appendChild(indicacion);
        }

        this.reset();
    });
}


    // =====================================================
    // MOSTRAR REPARACIONES EN EL PANEL
    // =====================================================

   

async function mostrarReparaciones() {

    const contenedor = document.getElementById("lista-reparaciones");

    if (!contenedor) return;

    contenedor.textContent = "Cargando reparaciones...";

    const { data: reparaciones, error } = await supabaseClient
        .from("repairs")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error al cargar reparaciones:", error);
        contenedor.textContent = "No se pudieron cargar las reparaciones.";
        return;
    }

    contenedor.replaceChildren();

    // RESUMEN DEL TALLER

    const total = document.getElementById("total-reparaciones");
    const enProceso = document.getElementById("reparaciones-proceso");
    const listas = document.getElementById("reparaciones-listas");

    if (total) total.textContent = reparaciones.length;

    if (enProceso) {
        enProceso.textContent = reparaciones.filter(
            r => ["En diagnóstico", "En reparación"].includes(r.estado)
        ).length;
    }

    if (listas) {
        listas.textContent = reparaciones.filter(
            r => r.estado === "Lista para recoger"
        ).length;
    }

    if (reparaciones.length === 0) {
        contenedor.textContent = "No hay reparaciones registradas.";
        return;
    }

    // MOSTRAR CADA REPARACIÓN

    for (const reparacion of reparaciones) {

        const tarjeta = crearElemento(
            "div",
            "",
            "reparacion-administracion"
        );

        tarjeta.append(
            crearElemento("h3", "Código: " + reparacion.codigo),
            crearElemento("p", "Cliente: " + reparacion.cliente),
            crearElemento("p", "Teléfono: " + reparacion.telefono),
            crearElemento("p", "Máquina: " + reparacion.maquina),
            crearElemento("p", "Problema: " + reparacion.problema),
            crearElemento("p", "Fecha de recepción: " + reparacion.fecha)
        );

        // DIAGNÓSTICO

        const diagnostico = document.createElement("textarea");
        diagnostico.id = "diagnostico-" + reparacion.codigo;
        diagnostico.value = reparacion.diagnostico || "";

        // TRABAJO

        const trabajo = document.createElement("textarea");
        trabajo.id = "trabajo-" + reparacion.codigo;
        trabajo.value = reparacion.trabajo || "";

        // ESTADO

        const estado = document.createElement("select");
        estado.id = "estado-" + reparacion.codigo;

        [
            "Recibido",
            "En diagnóstico",
            "En reparación",
            "Lista para recoger",
            "Entregada"
        ].forEach(nombreEstado => {

            const opcion = document.createElement("option");
            opcion.value = nombreEstado;
            opcion.textContent = nombreEstado;

            opcion.selected = reparacion.estado === nombreEstado;

            estado.appendChild(opcion);
        });

        tarjeta.append(
            crearElemento("label", "Diagnóstico:"),
            diagnostico,
            crearElemento("label", "Trabajo realizado:"),
            trabajo,
            crearElemento("label", "Estado:"),
            estado
        );

        // SECCIÓN DE REPUESTOS Y MANO DE OBRA

        const seccionDetalles = crearElemento(
            "div",
            "",
            "administrar-detalles-reparacion"
        );

        seccionDetalles.appendChild(
            crearElemento("h4", "Repuestos y mano de obra")
        );

        // DESCRIPCIÓN

        const descripcion = document.createElement("input");
        descripcion.type = "text";
        descripcion.id = "descripcion-detalle-" + reparacion.id;
        descripcion.placeholder = "Ejemplo: Rodamiento o mano de obra";

        // CANTIDAD

        const cantidad = document.createElement("input");
        cantidad.type = "number";
        cantidad.id = "cantidad-detalle-" + reparacion.id;
        cantidad.min = "1";
        cantidad.step = "1";
        cantidad.value = "1";

        // PRECIO UNITARIO

        const precioUnitario = document.createElement("input");
        precioUnitario.type = "number";
        precioUnitario.id = "precio-detalle-" + reparacion.id;
        precioUnitario.min = "0";
        precioUnitario.step = "0.01";
        precioUnitario.placeholder = "Precio unitario";

        // BOTÓN AGREGAR

        const botonAgregar = crearElemento(
            "button",
            "Agregar detalle"
        );

        botonAgregar.type = "button";

        botonAgregar.addEventListener("click", async function() {

            await agregarDetalleReparacion(reparacion.id);
        });

        // LISTA DE DETALLES

        const listaDetalles = document.createElement("div");
        listaDetalles.id = "lista-detalles-" + reparacion.id;

        // TOTAL

        const totalDetalles = crearElemento(
            "p",
            "Total: S/ " + Number(reparacion.precio || 0).toFixed(2),
            "total-detalles-reparacion"
        );

        totalDetalles.id = "total-detalles-" + reparacion.id;

        seccionDetalles.append(
            crearElemento("label", "Descripción:"),
            descripcion,
            crearElemento("label", "Cantidad:"),
            cantidad,
            crearElemento("label", "Precio unitario:"),
            precioUnitario,
            botonAgregar,
            listaDetalles,
            totalDetalles
        );

        tarjeta.appendChild(seccionDetalles);

        // BOTÓN GUARDAR CAMBIOS

        const botonGuardar = crearElemento(
            "button",
            "Guardar cambios"
        );

        botonGuardar.type = "button";

        botonGuardar.addEventListener("click", function() {
            guardarCambiosReparacion(reparacion.codigo);
        });

        tarjeta.appendChild(botonGuardar);

        contenedor.appendChild(tarjeta);

        // CARGAR DETALLES EXISTENTES

        await cargarDetallesReparacion(reparacion.id);
    }
}


/**
 * CARGAR LOS DETALLES DE UNA REPARACIÓN
 */

async function cargarDetallesReparacion(reparacionId) {

    const lista = document.getElementById(
        "lista-detalles-" + reparacionId
    );

    if (!lista) return;

    lista.textContent = "Cargando detalles...";

    const { data, error } = await supabaseClient
        .from("repair_details")
        .select("id, descripcion, cantidad, precio_unitario, subtotal")
        .eq("repair_id", reparacionId)
        .order("created_at", { ascending: true });

    if (error) {
        console.error("Error al cargar detalles:", error);
        lista.textContent = "No se pudieron cargar los detalles.";
        return;
    }

    lista.replaceChildren();

    if (!data || data.length === 0) {
        lista.textContent = "No hay repuestos ni servicios registrados.";
        return;
    }

    data.forEach(item => {

        const fila = crearElemento(
            "div",
            "",
            "detalle-repuesto-admin"
        );

        fila.appendChild(
            crearElemento("strong", item.descripcion)
        );

        fila.appendChild(
            crearElemento(
                "p",
                "Cantidad: " + item.cantidad +
                " | Precio unitario: S/ " +
                Number(item.precio_unitario).toFixed(2)
            )
        );

        fila.appendChild(
            crearElemento(
                "p",
                "Subtotal: S/ " +
                Number(item.subtotal).toFixed(2)
            )
        );

        const botonEliminar = crearElemento(
            "button",
            "Eliminar detalle"
        );

        botonEliminar.type = "button";

       botonEliminar.addEventListener("click", async function() {

    // Verificar permisos de administrador
    const esAdmin = await verificarAdministrador();

    if (!esAdmin) {
        alert("No tienes permisos para eliminar detalles.");
        return;
    }

    const confirmar = confirm(
        "¿Deseas eliminar este detalle?"
    );

    if (!confirmar) return;

    const { error } = await supabaseClient
        .from("repair_details")
        .delete()
        .eq("id", item.id);

    if (error) {
        console.error("Error al eliminar detalle:", error);
        alert("No se pudo eliminar el detalle: " + error.message);
        return;
    }

    alert("Detalle eliminado correctamente.");

    await mostrarReparaciones();
});

        fila.appendChild(botonEliminar);
        lista.appendChild(fila);
    });

    // ACTUALIZAR TOTAL MOSTRADO

    const totalElemento = document.getElementById(
        "total-detalles-" + reparacionId
    );

    if (totalElemento) {

        const total = data.reduce(
            (suma, item) => suma + Number(item.subtotal),
            0
        );

        totalElemento.textContent =
            "Total: S/ " + total.toFixed(2);
    }
}



/**
 * AGREGAR UN REPUESTO O SERVICIO
 */

async function agregarDetalleReparacion(reparacionId) {

    const esAdmin = await verificarAdministrador();

    if (!esAdmin) {
        alert("No tienes permisos para agregar detalles.");
        return;
    }

    const campoDescripcion = document.getElementById(
        "descripcion-detalle-" + reparacionId
    );

    const campoCantidad = document.getElementById(
        "cantidad-detalle-" + reparacionId
    );

    const campoPrecio = document.getElementById(
        "precio-detalle-" + reparacionId
    );

    if (!campoDescripcion || !campoCantidad || !campoPrecio) {
        alert("No se encontraron los campos del detalle.");
        return;
    }

    const descripcion = campoDescripcion.value.trim();
    const cantidad = Number(campoCantidad.value);
    const precioUnitario = Number(campoPrecio.value);

    if (!descripcion) {
        alert("Ingresa la descripción del repuesto o servicio.");
        return;
    }

    if (!Number.isInteger(cantidad) || cantidad <= 0) {
        alert("La cantidad debe ser un número entero mayor que cero.");
        return;
    }

    if (!Number.isFinite(precioUnitario) || precioUnitario < 0) {
        alert("Ingresa un precio unitario válido.");
        return;
    }

    const { error } = await supabaseClient
        .from("repair_details")
        .insert([{
            repair_id: reparacionId,
            descripcion: descripcion,
            cantidad: cantidad,
            precio_unitario: precioUnitario
        }]);

    if (error) {
        console.error("Error al registrar detalle:", error);
        alert("No se pudo registrar el detalle: " + error.message);
        return;
    }

    alert("Detalle registrado correctamente.");

    await mostrarReparaciones();
}


    // =====================================================
    // GUARDAR CAMBIOS DE UNA REPARACIÓN
    // =====================================================

    

async function guardarCambiosReparacion(codigo) {

    // Verificar permisos de administrador
    const esAdmin = await verificarAdministrador();

    if (!esAdmin) {
        alert("No tienes permisos para modificar reparaciones.");
        return;
    }

    const campoDiagnostico = document.getElementById(
        "diagnostico-" + codigo
    );

    const campoTrabajo = document.getElementById(
        "trabajo-" + codigo
    );

    const campoEstado = document.getElementById(
        "estado-" + codigo
    );

    if (!campoDiagnostico || !campoTrabajo || !campoEstado) {
        alert("No se encontraron los campos de la reparación.");
        return;
    }

    const diagnostico = campoDiagnostico.value.trim();
    const trabajo = campoTrabajo.value.trim();
    const estado = campoEstado.value;

    // Consultar el registro actual para conservar el historial
    const { data: actual, error: errorConsulta } = await supabaseClient
        .from("repairs")
        .select("estado, historial")
        .eq("codigo", codigo)
        .single();

    if (errorConsulta || !actual) {
        console.error("Error al consultar reparación:", errorConsulta);
        alert("No se pudo consultar la reparación.");
        return;
    }

    const historial = Array.isArray(actual.historial)
        ? [...actual.historial]
        : [];

    // Registrar el cambio de estado
    if (actual.estado !== estado) {
        historial.push({
            estado: estado,
            fecha: new Date().toLocaleString("es-PE")
        });
    }

    // Actualizar solamente diagnóstico, trabajo y estado.
    // El precio lo calcula automáticamente el trigger de Supabase.
    const { error } = await supabaseClient
        .from("repairs")
        .update({
            diagnostico: diagnostico,
            trabajo: trabajo,
            estado: estado,
            historial: historial
        })
        .eq("codigo", codigo);

    if (error) {
        console.error("Error al guardar reparación:", error);
        alert("No se pudieron guardar los cambios: " + error.message);
        return;
    }

    alert("¡Reparación actualizada correctamente!");

    await mostrarReparaciones();
}




    
// =====================================================
// CONSULTAR ESTADO DE REPARACIÓN
// =====================================================

async function consultarReparacion() {

    const codigoInput = document.getElementById("codigo-reparacion");
    const resultado = document.getElementById("resultado-consulta-reparacion");

    if (!codigoInput || !resultado) return;

    const codigo = codigoInput.value.trim().toUpperCase();

    if (!codigo) {
        alert("Ingresa tu código de seguimiento.");
        return;
    }

    resultado.textContent = "Consultando reparación...";

    const { data, error } = await supabaseClient
        .rpc("consultar_reparacion", {
            p_codigo: codigo
        });

    if (error) {
        console.error("Error al consultar reparación:", error);
        resultado.textContent = "No se pudo realizar la consulta.";
        return;
    }

    if (!data || data.length === 0) {
        resultado.textContent = "No encontramos una reparación con ese código.";
        return;
    }

    const reparacion = data[0];

    resultado.replaceChildren();

    // FORMATO DE MONEDA
    const formatoMoneda = valor => Number(valor || 0).toLocaleString("es-PE", {
        style: "currency",
        currency: "PEN"
    });

    const tarjeta = document.createElement("div");
    tarjeta.className = "tarjeta-seguimiento";

    // ENCABEZADO
    const encabezado = document.createElement("div");
    encabezado.className = "seguimiento-encabezado";

    encabezado.innerHTML = `
        <div>
            <span class="nombre-tienda">EL MORROPANITO</span>
            <h3>Detalle de reparación</h3>
        </div>
        <span class="icono-seguimiento">🔧</span>
    `;

    const contenido = document.createElement("div");
    contenido.className = "seguimiento-contenido";

    // CÓDIGO
    const etiqueta = document.createElement("span");
    etiqueta.className = "seguimiento-etiqueta";
    etiqueta.textContent = "CÓDIGO DE SEGUIMIENTO";

    const elementoCodigo = document.createElement("div");
    elementoCodigo.className = "seguimiento-codigo";
    elementoCodigo.textContent = reparacion.codigo;

    // INFORMACIÓN GENERAL
    const informacion = document.createElement("div");
    informacion.className = "seguimiento-informacion";

    const datos = [
        ["Máquina", reparacion.maquina],
        ["Fecha de recepción", reparacion.fecha],
        ["Estado actual", reparacion.estado]
    ];

    datos.forEach(([titulo, valor]) => {
        const bloque = document.createElement("div");
        const nombre = document.createElement("span");
        const dato = document.createElement("strong");

        nombre.textContent = titulo;
        dato.textContent = valor || "No registrado";

        bloque.append(nombre, dato);
        informacion.appendChild(bloque);
    });

    // DIAGNÓSTICO Y TRABAJO
    const seccionDetalle = document.createElement("div");
    seccionDetalle.className = "detalle-reparacion";

    const tituloDiagnostico = document.createElement("h4");
    tituloDiagnostico.textContent = "Diagnóstico";

    const textoDiagnostico = document.createElement("p");
    textoDiagnostico.textContent =
        reparacion.diagnostico || "Pendiente de diagnóstico";

    const tituloTrabajo = document.createElement("h4");
    tituloTrabajo.textContent = "Trabajo realizado";

    const textoTrabajo = document.createElement("p");
    textoTrabajo.textContent =
        reparacion.trabajo || "Pendiente";

    seccionDetalle.append(
        tituloDiagnostico,
        textoDiagnostico,
        tituloTrabajo,
        textoTrabajo
    );

    // TABLA DE REPUESTOS Y MANO DE OBRA
    const tituloRepuestos = document.createElement("h4");
    tituloRepuestos.textContent = "Repuestos y servicios utilizados";

    const contenedorTabla = document.createElement("div");
    contenedorTabla.className = "tabla-detalles-reparacion";

    const tabla = document.createElement("table");

    const encabezadoTabla = document.createElement("thead");
    encabezadoTabla.innerHTML = `
        <tr>
            <th>Descripción</th>
            <th>Cant.</th>
            <th>Precio unit.</th>
            <th>Subtotal</th>
        </tr>
    `;

    const cuerpoTabla = document.createElement("tbody");

    const detalles = Array.isArray(reparacion.detalles)
        ? reparacion.detalles
        : [];

    if (detalles.length > 0) {

        detalles.forEach(item => {

            const fila = document.createElement("tr");

            const descripcion = document.createElement("td");
            descripcion.textContent = item.descripcion || "Sin descripción";

            const cantidad = document.createElement("td");
            cantidad.textContent = item.cantidad ?? 0;

            const precioUnitario = document.createElement("td");
            precioUnitario.textContent = formatoMoneda(item.precio_unitario);

            const subtotal = document.createElement("td");
            subtotal.textContent = formatoMoneda(item.subtotal);

            fila.append(
                descripcion,
                cantidad,
                precioUnitario,
                subtotal
            );

            cuerpoTabla.appendChild(fila);
        });

    } else {

        const fila = document.createElement("tr");
        const celda = document.createElement("td");

        celda.colSpan = 4;
        celda.textContent = "Todavía no se registraron repuestos ni servicios.";

        fila.appendChild(celda);
        cuerpoTabla.appendChild(fila);
    }

    tabla.append(encabezadoTabla, cuerpoTabla);
    contenedorTabla.appendChild(tabla);

    seccionDetalle.append(
        tituloRepuestos,
        contenedorTabla
    );

    // TOTAL
    const resumen = document.createElement("div");
    resumen.className = "resumen-reparacion";

    const tituloTotal = document.createElement("span");
    tituloTotal.textContent = "TOTAL DE LA REPARACIÓN";

    const precioTotal = document.createElement("strong");
    precioTotal.textContent = formatoMoneda(reparacion.precio);

    resumen.append(tituloTotal, precioTotal);

    // HISTORIAL
    const tituloHistorial = document.createElement("h4");
    tituloHistorial.className = "seguimiento-titulo-historial";
    tituloHistorial.textContent = "Historial de la reparación";

    const historial = document.createElement("div");
    historial.className = "seguimiento-historial";

    (reparacion.historial || []).forEach(item => {

        const elemento = document.createElement("div");
        elemento.className = "seguimiento-evento";

        const punto = document.createElement("div");
        punto.className = "seguimiento-punto";

        const detalle = document.createElement("div");
        detalle.className = "seguimiento-detalle";

        const nombreEstado = document.createElement("strong");
        nombreEstado.textContent = item.estado || "Estado actualizado";

        const fechaEvento = document.createElement("span");
        fechaEvento.textContent = item.fecha || "";

        detalle.append(nombreEstado, fechaEvento);
        elemento.append(punto, detalle);
        historial.appendChild(elemento);
    });

    contenido.append(
        etiqueta,
        elementoCodigo,
        informacion,
        seccionDetalle,
        resumen,
        tituloHistorial,
        historial
    );

    
    tarjeta.append(encabezado, contenido);

    // BOTÓN PARA IMPRIMIR COMPROBANTE
    const botonImprimir = document.createElement("button");

    botonImprimir.type = "button";
    botonImprimir.textContent = "🖨️ Imprimir comprobante";
    botonImprimir.className = "boton-imprimir-reparacion";

    
if (botonImprimir) {

    botonImprimir.addEventListener("click", function() {

    const ventana = window.open("", "_blank");

    if (!ventana) {
        alert("Permite las ventanas emergentes para imprimir.");
        return;
    }

    ventana.document.open();

    ventana.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Comprobante - EL MORROPANITO</title>

            <style>
                @page {
                    size: A4;
                    margin: 12mm;
                }

                * {
                    box-sizing: border-box;
                }

                body {
                    margin: 0;
                    padding: 15px;
                    font-family: Arial, sans-serif;
                    color: #333;
                    background: white;
                }

                .tarjeta-seguimiento {
                    width: 100%;
                    max-width: 100%;
                    padding: 20px;
                    border: 1px solid #ccc;
                    border-radius: 10px;
                    background: white;
                }

                .seguimiento-encabezado {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    border-bottom: 2px solid #2563eb;
                    padding-bottom: 15px;
                }

                .nombre-tienda {
                    display: block;
                    color: #2563eb;
                    font-size: 23px;
                    font-weight: bold;
                }

                .seguimiento-informacion {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 15px;
                    margin: 20px 0;
                }

                .seguimiento-informacion span {
                    display: block;
                    color: #666;
                    margin-bottom: 5px;
                }

                .seguimiento-codigo {
                    font-size: 20px;
                    font-weight: bold;
                    margin: 10px 0;
                }

                .detalle-reparacion {
                    margin-top: 20px;
                }

                .detalle-reparacion h4 {
                    margin-bottom: 7px;
                }

                .detalle-reparacion p {
                    line-height: 1.5;
                }

                .tabla-detalles-reparacion {
                    width: 100%;
                    margin-top: 12px;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                }

                th, td {
                    border: 1px solid #ccc;
                    padding: 9px;
                    text-align: left;
                    font-size: 12px;
                }

                th {
                    background: #eef4ff;
                }

                .resumen-reparacion {
                    display: flex;
                    justify-content: space-between;
                    margin-top: 25px;
                    padding: 15px;
                    background: #eef4ff;
                }

                .resumen-reparacion strong {
                    font-size: 20px;
                    color: #2563eb;
                }

                .seguimiento-historial {
                    margin-top: 15px;
                }

                .seguimiento-evento {
                    display: flex;
                    gap: 12px;
                    margin: 10px 0;
                }

                @media print {
                    body {
                        padding: 0;
                    }
                }
            </style>
        </head>

        <body>
            ${tarjeta.outerHTML}
        </body>
        </html>
    `);

    ventana.document.close();

       ventana.onload = function() {
        ventana.focus();
        ventana.print();
    };

   
    });

} // Cierra if (botonImprimir)

// Agregar botón de impresión a la tarjeta
tarjeta.appendChild(botonImprimir);

// Mostrar comprobante en pantalla
resultado.appendChild(tarjeta);

} // Cierra consultarReparacion()


// =====================================================
// ACCESO PRIVADO DEL ADMINISTRADOR
// =====================================================


    const formularioLogin = document.getElementById("formulario-login");
    const mensajeLogin = document.getElementById("mensaje-login");
    const botonCerrarSesion = document.getElementById("cerrar-sesion");

    const panelPedidos = document.getElementById("administracion");
    const panelTaller = document.getElementById("panel-taller");
    const panelGestion = document.getElementById("gestion-tienda");

    const panelAcceso = document.getElementById(
        "acceso-administrador"
    );



    // =====================================================
    // VERIFICAR SI EL USUARIO ES ADMINISTRADOR
    // =====================================================

    async function verificarAdministrador() {

        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error || !user) {
            return false;
        }

        const { data, error: errorAdmin } = await supabaseClient
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

        if (errorAdmin) {
            console.error("Error al verificar administrador:", errorAdmin);
            return false;
        }

        return !!data;
    }




   
// =====================================================
// MOSTRAR U OCULTAR PANEL UNIFICADO
// =====================================================

async function mostrarAccesoAdministrador() {

    const { data: { user } } =
        await supabaseClient.auth.getUser();

    const esAdministrador = user
        ? await verificarAdministrador()
        : false;

    const panelAdmin =
        document.getElementById("panel-administrador");

    const botonGoogle =
        document.getElementById("iniciar-google");

    const estadoUsuario =
        document.getElementById("estado-usuario");

    if (esAdministrador) {

        // Mostrar el panel unificado
        if (panelAdmin) {
            panelAdmin.style.display = "block";
        }

        // Ocultar el formulario de inicio de sesión
        if (formularioLogin) {
            formularioLogin.style.display = "none";
        }

        if (botonGoogle) {
            botonGoogle.style.display = "none";
        }

        if (botonCerrarSesion) {
            botonCerrarSesion.style.display = "block";
        }

        // Mostrar la pantalla inicial del panel
        mostrarSeccionAdmin("inicio-admin");

        // Cargar información administrativa
        await mostrarPedidos();
        await mostrarReparaciones();

        await cargarCategoriasAdmin();
        await cargarProductosAdmin();

        if (mensajeLogin) {
            mensajeLogin.textContent =
                "Acceso de administrador autorizado.";
        }

    } else {

        // Ocultar completamente el panel
        if (panelAdmin) {
            panelAdmin.style.display = "none";
        }

        if (formularioLogin) {
            formularioLogin.style.display = "block";
        }

        if (botonGoogle) {
            botonGoogle.style.display = "block";
        }

        if (botonCerrarSesion) {
            botonCerrarSesion.style.display =
                user ? "block" : "none";
        }

        if (estadoUsuario) {
            estadoUsuario.textContent = user
                ? "Sesión iniciada como cliente: " + user.email
                : "No has iniciado sesión.";
        }

        if (user && mensajeLogin) {
            mensajeLogin.textContent =
                "Has iniciado sesión, pero esta cuenta no tiene permisos de administrador.";
        }
    }
}



    // =====================================================
    // INICIAR SESIÓN CON GOOGLE
    // =====================================================

    const botonGoogle = document.getElementById("iniciar-google");

    if (botonGoogle) {

        botonGoogle.addEventListener("click", async function() {

            if (mensajeLogin) {
                mensajeLogin.textContent = "Conectando con Google...";
            }

            const { error } = await supabaseClient.auth.signInWithOAuth({
                provider: "google",
                options: {
                    redirectTo: "https://nilson-08.github.io/el-morropanito/index.html"
                }
            });

            if (error) {

                console.error("Error de Google:", error);

                if (mensajeLogin) {
                    mensajeLogin.textContent =
                        "No se pudo iniciar sesión con Google.";
                }
            }
        });
    }


    // =====================================================
    // CERRAR SESIÓN
    // =====================================================

    if (botonCerrarSesion) {

        botonCerrarSesion.addEventListener("click", async function() {

            const { error } = await supabaseClient.auth.signOut();

            if (error) {
                alert("No se pudo cerrar la sesión.");
                return;
            }

            if (mensajeLogin) {
                mensajeLogin.textContent = "Sesión cerrada.";
            }

            await mostrarAccesoAdministrador();
        });
    }


    // =====================================================
    // DETECTAR CAMBIOS DE SESIÓN DE SUPABASE
    // =====================================================

    supabaseClient.auth.onAuthStateChange((event) => {

        if (
            event === "SIGNED_IN" ||
            event === "SIGNED_OUT" ||
            event === "INITIAL_SESSION"
        ) {
            setTimeout(() => {
                mostrarAccesoAdministrador();
            }, 0);
        }

    });



    // =====================================================
    // GESTIÓN DE CATEGORÍAS
    // =====================================================

    async function cargarCategoriasAdmin() {

        const selector = document.getElementById("categoria-producto");
        const lista = document.getElementById("lista-categorias-admin");

        if (!selector || !lista) return;

        const { data, error } = await supabaseClient
            .from("categories")
            .select("id, name, active")
            .eq("active", true)
            .order("name");

        if (error) {
            console.error("Error al cargar categorías:", error.message);
            return;
        }
        
        categorias = data || [];

        selector.replaceChildren();

        const opcionInicial = document.createElement("option");
        opcionInicial.value = "";
        opcionInicial.textContent = "Selecciona una categoría";

        selector.appendChild(opcionInicial);

        lista.replaceChildren();

        (data || []).forEach(categoria => {

            const opcion = document.createElement("option");
            opcion.value = categoria.id;
            opcion.textContent = categoria.name;

            selector.appendChild(opcion);

            const elemento = crearElemento("div", "", "categoria-administracion");

            const nombre = crearElemento("span", categoria.name);

            const botonEditar = crearElemento("button", "Editar");
            botonEditar.type = "button";

            botonEditar.addEventListener("click", function() {
                editarCategoria(categoria.id, categoria.name);
            });

            const botonEliminar = crearElemento(
                "button",
                "Desactivar categoría"
            );

            botonEliminar.type = "button";

            botonEliminar.addEventListener("click", function() {
                eliminarCategoria(categoria.id, categoria.name);
            });

            elemento.append(nombre, botonEditar, botonEliminar);

            lista.appendChild(elemento);
        });
    }


    // =====================================================
    // CREAR CATEGORÍA
    // =====================================================

    const formularioCategoria = document.getElementById(
        "formulario-categoria"
    );

    if (formularioCategoria) {

        formularioCategoria.addEventListener("submit", async function(event) {

            event.preventDefault();

            const campoNombre = document.getElementById("nombre-categoria");

            const nombre = campoNombre.value.trim();

            const mensaje = document.getElementById(
                "mensaje-gestion-tienda"
            );

            if (!nombre) return;

            if (mensaje) {
                mensaje.textContent = "Creando categoría...";
            }

            const { error } = await supabaseClient
                .from("categories")
                .insert([{ name: nombre, active: true }]);

            if (error) {

                if (mensaje) {
                    mensaje.textContent =
                        "No se pudo crear la categoría: " + error.message;
                }

                return;
            }

            formularioCategoria.reset();

            if (mensaje) {
                mensaje.textContent = "Categoría creada correctamente.";
            }

            await cargarCategoriasAdmin();
            await cargarCategoriasPublicas();
        });
    }


    // =====================================================
    // EDITAR CATEGORÍA
    // =====================================================

    async function editarCategoria(id, nombreActual) {

        const nuevoNombre = prompt(
            "Escribe el nuevo nombre de la categoría:",
            nombreActual
        );

        if (nuevoNombre === null) return;

        const nombre = nuevoNombre.trim();

        if (!nombre) {
            alert("El nombre no puede estar vacío.");
            return;
        }

        const { error } = await supabaseClient
            .from("categories")
            .update({ name: nombre })
            .eq("id", id);

        if (error) {
            alert("No se pudo actualizar la categoría: " + error.message);
            return;
        }

        alert("Categoría actualizada correctamente.");

        await cargarCategoriasAdmin();
        await cargarCategoriasPublicas();
        await cargarProductos();
    }


    // =====================================================
    // DESACTIVAR CATEGORÍA
    // =====================================================

    async function eliminarCategoria(id, nombre) {

        const { count, error: errorProductos } = await supabaseClient
            .from("products")
            .select("id", { count: "exact", head: true })
            .eq("category_id", id)
            .eq("active", true);

        if (errorProductos) {
            alert("No se pudo comprobar si la categoría tiene productos.");
            return;
        }

        if (count > 0) {
            alert(
                "Esta categoría todavía tiene productos activos. " +
                "Primero cambia esos productos a otra categoría."
            );
            return;
        }

        const confirmar = confirm(
            "¿Deseas desactivar la categoría " + nombre + "?"
        );

        if (!confirmar) return;

        const { error } = await supabaseClient
            .from("categories")
            .update({ active: false })
            .eq("id", id);

        if (error) {
            alert("No se pudo desactivar la categoría: " + error.message);
            return;
        }

        alert("Categoría desactivada correctamente.");

        await cargarCategoriasAdmin();
        await cargarCategoriasPublicas();
    }


    // =====================================================
    // AGREGAR PRODUCTOS A SUPABASE
    // =====================================================

    const formularioProducto = document.getElementById(
        "formulario-producto"
    );

    if (formularioProducto) {

        formularioProducto.addEventListener("submit", async function(event) {

            event.preventDefault();

            const nombre = document
                .getElementById("nombre-producto").value.trim();

            const descripcion = document
                .getElementById("descripcion-producto").value.trim();

            const precio = Number(
                document.getElementById("precio-producto").value
            );

            const stock = Number(
                document.getElementById("stock-producto").value
            );

            const categoriaId = document
                .getElementById("categoria-producto").value;

            const casillaDestacado = document.getElementById(
                "destacado-producto"
            );

            const destacado = casillaDestacado
                ? casillaDestacado.checked
                : false;

            const archivoImagen = document
                .getElementById("imagen-producto").files[0];

            const mensaje = document.getElementById(
                "mensaje-gestion-tienda"
            );

            if (
                !nombre ||
                !categoriaId ||
                !Number.isFinite(precio) ||
                precio < 0 ||
                !Number.isInteger(stock) ||
                stock < 0
            ) {
                if (mensaje) {
                    mensaje.textContent = "Revisa los datos del producto.";
                }
                return;
            }

            if (mensaje) {
                mensaje.textContent = "Guardando producto...";
            }

            let imagenUrl = null;

            // SUBIR IMAGEN A SUPABASE STORAGE

            if (archivoImagen) {

                const tiposPermitidos = [
                    "image/jpeg",
                    "image/png",
                    "image/webp"
                ];

                if (
                    !tiposPermitidos.includes(archivoImagen.type) ||
                    archivoImagen.size > 5 * 1024 * 1024
                ) {
                    if (mensaje) {
                        mensaje.textContent =
                            "Usa JPG, PNG o WEBP de máximo 5 MB.";
                    }
                    return;
                }

                const extension = archivoImagen.name
                    .split(".")
                    .pop()
                    .toLowerCase();

                const nombreArchivo =
                    crypto.randomUUID() + "." + extension;

                const { error: errorImagen } = await supabaseClient
                    .storage
                    .from("productos")
                    .upload(nombreArchivo, archivoImagen);

                if (errorImagen) {
                    if (mensaje) {
                        mensaje.textContent =
                            "Error al subir imagen: " + errorImagen.message;
                    }
                    return;
                }

                const { data: urlImagen } = supabaseClient
                    .storage
                    .from("productos")
                    .getPublicUrl(nombreArchivo);

                imagenUrl = urlImagen.publicUrl;
            }

            // GUARDAR PRODUCTO

            const { error } = await supabaseClient
                .from("products")
                .insert([{
                    name: nombre,
                    description: descripcion,
                    price: precio,
                    stock: stock,
                    category_id: categoriaId,
                    image_url: imagenUrl,
                    featured: destacado,
                    active: true
                }]);

            if (error) {

                if (mensaje) {
                    mensaje.textContent =
                        "Error al guardar producto: " + error.message;
                }

                return;
            }

            formularioProducto.reset();

            if (mensaje) {
                mensaje.textContent =
                    "¡Producto agregado correctamente!";
            }

            await cargarProductos();
            await cargarProductosAdmin();
        });
    }


    // =====================================================
    // LISTAR PRODUCTOS EN ADMINISTRACIÓN
    // =====================================================

    async function cargarProductosAdmin() {

        const lista = document.getElementById("lista-productos-admin");

        if (!lista) return;

        const { data, error } = await supabaseClient
            .from("products")
            .select(`
                id,
                name,
                price,
                stock,
                image_url,
                active,
                featured,
                category_id,
                categories (
                    name
                )
            `)
            .eq("active", true)
            .order("created_at", { ascending: false });

        if (error) {
            console.error(
                "Error al cargar productos administrativos:",
                error.message
            );

            lista.textContent = "No se pudieron cargar los productos.";
            return;
        }

        lista.replaceChildren();

        (data || []).forEach(producto => {

            const tarjeta = crearElemento(
                "div",
                "",
                "producto-administracion"
            );

            const titulo = crearElemento("h3", producto.name);

            const categoria = crearElemento(
                "p",
                "Categoría: " +
                (producto.categories?.name || "Sin categoría")
            );

            const precio = crearElemento(
                "p",
                "Precio: S/ " + Number(producto.price).toFixed(2)
            );

            const stock = crearElemento(
                "p",
                "Cantidad disponible: " + producto.stock
            );

            tarjeta.append(titulo, categoria, precio, stock);

            // CONTROL DE PRODUCTO DESTACADO

            const etiquetaDestacado = document.createElement("label");

            const casillaDestacado = document.createElement("input");
            casillaDestacado.type = "checkbox";
            casillaDestacado.checked = producto.featured === true;

            casillaDestacado.addEventListener("change", function() {
                actualizarDestacado(producto.id, casillaDestacado.checked);
            });

            etiquetaDestacado.append(
                casillaDestacado,
                document.createTextNode(" Mostrar en destacados")
            );

            tarjeta.appendChild(etiquetaDestacado);

            // BOTÓN EDITAR

            const botonEditar = crearElemento("button", "Editar producto");
            botonEditar.type = "button";

            botonEditar.addEventListener("click", function() {
                editarProducto(producto.id);
            });

            tarjeta.appendChild(botonEditar);

            // BOTÓN DESACTIVAR

            const botonEliminar = crearElemento(
                "button",
                "Desactivar producto"
            );

            botonEliminar.type = "button";

            botonEliminar.addEventListener("click", function() {
                eliminarProducto(producto.id, producto.name);
            });

            tarjeta.appendChild(botonEliminar);

            // IMAGEN

            if (producto.image_url) {

                const imagen = document.createElement("img");

                imagen.src = producto.image_url;
                imagen.alt = producto.name;
                imagen.loading = "lazy";
                imagen.style.width = "120px";
                imagen.style.height = "100px";
                imagen.style.objectFit = "contain";

                tarjeta.appendChild(imagen);
            }

            lista.appendChild(tarjeta);
        });
    }


    // =====================================================
    // ACTIVAR O DESACTIVAR PRODUCTO DESTACADO
    // =====================================================

    async function actualizarDestacado(id, destacado) {

        const { error } = await supabaseClient
            .from("products")
            .update({ featured: destacado })
            .eq("id", id);

        if (error) {
            alert(
                "No se pudo actualizar el producto destacado: " +
                error.message
            );

            await cargarProductosAdmin();
            return;
        }

        await cargarProductos();
        await cargarProductosAdmin();
    }



    // =====================================================
    // ABRIR FORMULARIO PARA EDITAR PRODUCTOS
    // =====================================================

    async function editarProducto(id) {

        const { data: producto, error } = await supabaseClient
            .from("products")
            .select("*")
            .eq("id", id)
            .single();

        if (error || !producto) {
            alert("No se pudo cargar el producto.");
            return;
        }

        // Cargar categorías disponibles

        const { data: categoriasDisponibles, error: errorCategorias } =
            await supabaseClient
                .from("categories")
                .select("id, name")
                .eq("active", true)
                .order("name");

        if (errorCategorias) {
            alert("No se pudieron cargar las categorías.");
            return;
        }

        categorias = categoriasDisponibles || [];

        // Obtener elementos del formulario

        const formulario = document.getElementById(
            "formulario-edicion-producto"
        );

        const selector = document.getElementById(
            "editar-categoria-producto"
        );

        const vistaImagen = document.getElementById(
            "vista-imagen-producto"
        );

        if (!formulario || !selector || !vistaImagen) return;

        // Rellenar los datos del producto

        document.getElementById("editar-id-producto").value = producto.id;

        document.getElementById("editar-nombre-producto").value =
            producto.name || "";

        document.getElementById("editar-descripcion-producto").value =
            producto.description || "";

        document.getElementById("editar-precio-producto").value =
            producto.price;

        document.getElementById("editar-stock-producto").value =
            producto.stock;

        document.getElementById("editar-destacado-producto").checked =
            producto.featured === true;

        // Cargar categorías en el selector

        selector.replaceChildren();

        categorias.forEach(categoria => {

            const opcion = document.createElement("option");

            opcion.value = categoria.id;
            opcion.textContent = categoria.name;
            opcion.selected = categoria.id === producto.category_id;

            selector.appendChild(opcion);
        });

        // Mostrar imagen actual

        vistaImagen.replaceChildren();

        if (producto.image_url) {

            const imagen = document.createElement("img");

            imagen.src = producto.image_url;
            imagen.alt = producto.name;
            imagen.style.width = "150px";
            imagen.style.height = "120px";
            imagen.style.objectFit = "contain";

            vistaImagen.appendChild(imagen);
        }

        // Limpiar selección anterior de imagen

        document.getElementById("editar-imagen-producto").value = "";

        const mensaje = document.getElementById(
            "mensaje-edicion-producto"
        );

        if (mensaje) {
            mensaje.textContent = "";
        }

        // Mostrar formulario

        formulario.style.display = "block";

        formulario.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }


    // =====================================================
    // GUARDAR EDICIÓN DEL PRODUCTO
    // =====================================================

    const formularioEditarProducto = document.getElementById(
        "form-editar-producto"
    );

    if (formularioEditarProducto) {

        formularioEditarProducto.addEventListener("submit", async function(event) {

            event.preventDefault();

            const id = document.getElementById(
                "editar-id-producto"
            ).value;

            const nombre = document.getElementById(
                "editar-nombre-producto"
            ).value.trim();

            const descripcion = document.getElementById(
                "editar-descripcion-producto"
            ).value.trim();

            const precioTexto = document.getElementById(
                "editar-precio-producto"
            ).value;

            const stockTexto = document.getElementById(
                "editar-stock-producto"
            ).value;

            const categoriaId = document.getElementById(
                "editar-categoria-producto"
            ).value;

            const destacado = document.getElementById(
                "editar-destacado-producto"
            ).checked;

            const archivoImagen = document.getElementById(
                "editar-imagen-producto"
            ).files[0];

            const mensaje = document.getElementById(
                "mensaje-edicion-producto"
            );

            const precio = Number(precioTexto);
            const stock = Number(stockTexto);

            // Validar datos

            if (
                !nombre ||
                !categoriaId ||
                precioTexto.trim() === "" ||
                !Number.isFinite(precio) ||
                precio < 0 ||
                stockTexto.trim() === "" ||
                !Number.isInteger(stock) ||
                stock < 0
            ) {
                if (mensaje) {
                    mensaje.textContent =
                        "Revisa el nombre, precio, cantidad y categoría.";
                }
                return;
            }

            if (mensaje) {
                mensaje.textContent = "Guardando cambios...";
            }

            // Obtener imagen actual

            const { data: productoActual, error: errorProducto } =
                await supabaseClient
                    .from("products")
                    .select("image_url")
                    .eq("id", id)
                    .single();

            if (errorProducto || !productoActual) {
                if (mensaje) {
                    mensaje.textContent =
                        "No se pudo obtener la información actual del producto.";
                }
                return;
            }

            let imagenUrl = productoActual.image_url || null;

            // Subir nueva imagen si se seleccionó una

            if (archivoImagen) {

                const tiposPermitidos = [
                    "image/jpeg",
                    "image/png",
                    "image/webp"
                ];

                if (
                    !tiposPermitidos.includes(archivoImagen.type) ||
                    archivoImagen.size > 5 * 1024 * 1024
                ) {
                    if (mensaje) {
                        mensaje.textContent =
                            "La imagen debe ser JPG, PNG o WEBP y pesar máximo 5 MB.";
                    }
                    return;
                }

                const extension = archivoImagen.name
                    .split(".")
                    .pop()
                    .toLowerCase();

                const nombreArchivo =
                    crypto.randomUUID() + "." + extension;

                const { error: errorImagen } = await supabaseClient
                    .storage
                    .from("productos")
                    .upload(nombreArchivo, archivoImagen);

                if (errorImagen) {
                    if (mensaje) {
                        mensaje.textContent =
                            "Error al subir la imagen: " + errorImagen.message;
                    }
                    return;
                }

                const { data: urlImagen } = supabaseClient
                    .storage
                    .from("productos")
                    .getPublicUrl(nombreArchivo);

                imagenUrl = urlImagen.publicUrl;
            }

            // Actualizar producto en Supabase

            const { error } = await supabaseClient
                .from("products")
                .update({
                    name: nombre,
                    description: descripcion,
                    price: precio,
                    stock: stock,
                    category_id: categoriaId,
                    featured: destacado,
                    image_url: imagenUrl
                })
                .eq("id", id);

            if (error) {
                if (mensaje) {
                    mensaje.textContent =
                        "No se pudieron guardar los cambios: " + error.message;
                }
                return;
            }

            if (mensaje) {
                mensaje.textContent = "¡Producto actualizado correctamente!";
            }

            formularioEditarProducto.reset();

            document.getElementById(
                "formulario-edicion-producto"
            ).style.display = "none";

            document.getElementById(
                "vista-imagen-producto"
            ).replaceChildren();

            await cargarProductos();
            await cargarProductosAdmin();

            alert("Producto actualizado correctamente.");
        });
    }



    // =====================================================
    // VISTA PREVIA DE LA NUEVA IMAGEN
    // =====================================================

    const vistaImagen = document.getElementById(
        "vista-imagen-producto"
    );

    const inputImagen = document.getElementById(
        "editar-imagen-producto"
    );

    if (inputImagen && vistaImagen) {

        inputImagen.addEventListener("change", function () {

            const archivo = this.files[0];

            if (!archivo) return;

            const tiposPermitidos = [
                "image/jpeg",
                "image/png",
                "image/webp"
            ];

            if (!tiposPermitidos.includes(archivo.type)) {
                alert("Selecciona una imagen JPG, PNG o WEBP.");
                this.value = "";
                return;
            }

            if (archivo.size > 5 * 1024 * 1024) {
                alert("La imagen no debe superar los 5 MB.");
                this.value = "";
                return;
            }

            const urlTemporal = URL.createObjectURL(archivo);

            // Si la vista previa es una etiqueta IMG
            if (vistaImagen.tagName === "IMG") {

                vistaImagen.src = urlTemporal;
                vistaImagen.style.display = "block";

            } else {

                // Si es un contenedor DIV
                vistaImagen.replaceChildren();

                const imagen = document.createElement("img");

                imagen.src = urlTemporal;
                imagen.alt = "Vista previa de la nueva imagen";
                imagen.style.width = "150px";
                imagen.style.height = "120px";
                imagen.style.objectFit = "contain";

                vistaImagen.appendChild(imagen);
            }

        });
    }


    // =====================================================
    // CANCELAR EDICIÓN DEL PRODUCTO
    // =====================================================

    const botonCancelarEdicion = document.getElementById(
        "cancelar-edicion-producto"
    );

    if (botonCancelarEdicion) {

        botonCancelarEdicion.addEventListener("click", function() {

            const formulario = document.getElementById(
                "formulario-edicion-producto"
            );

            if (formulario) {
                formulario.style.display = "none";
            }

            if (formularioEditarProducto) {
                formularioEditarProducto.reset();
            }

            if (vistaImagen) {

                vistaImagen.replaceChildren();

                if (vistaImagen.tagName === "IMG") {
                    vistaImagen.removeAttribute("src");
                    vistaImagen.style.display = "none";
                }
            }

        });
    }


    // =====================================================
    // DESACTIVAR PRODUCTOS
    // =====================================================

    async function eliminarProducto(id, nombre) {

        const confirmar = confirm(
            "¿Estás seguro de desactivar el producto: " + nombre + "?"
        );

        if (!confirmar) return;

        const { error } = await supabaseClient
            .from("products")
            .update({ active: false })
            .eq("id", id);

        if (error) {
            alert(
                "No se pudo desactivar el producto: " +
                error.message
            );
            return;
        }

        alert("Producto desactivado correctamente.");

        await cargarProductos();
        await cargarProductosAdmin();
    }


    // =====================================================
    // PRUEBA DE CONEXIÓN CON SUPABASE
    // =====================================================

    async function probarConexionSupabase() {

        const { data, error } = await supabaseClient
            .from("products")
            .select("id")
            .limit(1);

        if (error) {
            console.error("Error de Supabase:", error.message);
            return;
        }

        console.log("¡Conexión de Supabase exitosa!");
        console.log("Productos encontrados:", data);
    }


    // =====================================================
    // INICIAR LA PÁGINA
    // =====================================================

  
async function iniciarPagina() {

    // Mostrar el carrito del cliente
    mostrarCarrito();

    // Comprobar conexión con Supabase
    await probarConexionSupabase();

    // Cargar productos públicos
    await cargarProductos();

    // Verificar permisos y mostrar el panel correspondiente
    await mostrarAccesoAdministrador();
}


    iniciarPagina();


// =====================================================
// CONFIGURACIÓN DE TARIFAS DE ENVÍO
// =====================================================

// CARGAR TARIFA GUARDADA EN SUPABASE

async function cargarTarifaEnvio() {

    const esAdmin = await verificarAdministrador();

    if (!esAdmin) {
        alert("No tienes permisos para consultar esta configuración.");
        return;
    }

    const campoTarifa = document.getElementById("tarifa-kilometro");
    const mensaje = document.getElementById("mensaje-tarifa-envio");

    if (!campoTarifa) return;

    if (mensaje) {
        mensaje.textContent = "Cargando tarifa...";
    }

    const { data, error } = await supabaseClient
        .from("shipping_settings")
        .select("tarifa_kilometro")
        .eq("id", 1)
        .single();

    if (error || !data) {

        console.error("Error al cargar tarifa:", error);

        if (mensaje) {
            mensaje.textContent = "No se pudo cargar la tarifa.";
        }

        return;
    }

    campoTarifa.value = Number(data.tarifa_kilometro).toFixed(2);

    if (mensaje) {
        mensaje.textContent = "Tarifa cargada correctamente.";
    }
}


// GUARDAR NUEVA TARIFA EN SUPABASE

async function guardarTarifaEnvio() {

    const esAdmin = await verificarAdministrador();

    if (!esAdmin) {
        alert("No tienes permisos para modificar la tarifa.");
        return;
    }

    const campoTarifa = document.getElementById("tarifa-kilometro");
    const mensaje = document.getElementById("mensaje-tarifa-envio");

    if (!campoTarifa) return;

    const tarifaTexto = campoTarifa.value.trim();
    const tarifa = Number(tarifaTexto);

    if (
        tarifaTexto === "" ||
        !Number.isFinite(tarifa) ||
        tarifa < 0
    ) {
        if (mensaje) {
            mensaje.textContent = "Ingresa una tarifa válida.";
        }

        return;
    }

    if (mensaje) {
        mensaje.textContent = "Guardando tarifa...";
    }

    const { error } = await supabaseClient
        .from("shipping_settings")
        .update({
            tarifa_kilometro: tarifa,
            updated_at: new Date().toISOString()
        })
        .eq("id", 1);

    if (error) {

        console.error("Error al guardar tarifa:", error);

        if (mensaje) {
            mensaje.textContent = "No se pudo guardar la tarifa.";
        }

        return;
    }

    if (mensaje) {
        mensaje.textContent =
            "Tarifa guardada correctamente: S/ " + tarifa.toFixed(2) + " por kilómetro.";
    }

}


// CONECTAR BOTÓN GUARDAR

const botonGuardarTarifa = document.getElementById(
    "guardar-tarifa-envio"
);

if (botonGuardarTarifa) {

    botonGuardarTarifa.addEventListener("click", guardarTarifaEnvio);

}


// =====================================================
// NAVEGACIÓN DEL PANEL UNIFICADO
// =====================================================


function mostrarSeccionAdmin(idSeccion) {

    const secciones = [
        "inicio-admin",
        "gestion-tienda",
        "administracion",
        "panel-taller",
        "configuracion-envios"
    ];

    secciones.forEach(id => {

        const elemento = document.getElementById(id);

        if (!elemento) return;

        if (id === idSeccion) {
            elemento.style.display = "block";
        } else {
            elemento.style.display = "none";
        }

    });

    // Cargar la tarifa al abrir su configuración
    if (idSeccion === "configuracion-envios") {
        cargarTarifaEnvio();
    }

}

// =====================================================
// MOSTRAR U OCULTAR DATOS DE DOMICILIO
// =====================================================

const opcionesEntrega = document.querySelectorAll(
    'input[name="tipo-entrega"]'
);

const datosDomicilio = document.getElementById("datos-domicilio");
const campoDireccion = document.getElementById("direccion-cliente");

const opcionesZona = document.querySelectorAll(
    'input[name="zona-entrega"]'
);

opcionesEntrega.forEach(opcion => {

    opcion.addEventListener("change", function() {

        if (this.value === "Entrega a domicilio") {

            datosDomicilio.style.display = "block";
            campoDireccion.required = true;

        } else {

            datosDomicilio.style.display = "none";
            campoDireccion.required = false;

            campoDireccion.value = "";

            opcionesZona.forEach(zona => {
                zona.checked = false;
            });

        }

        mostrarCarrito();

    });

});

opcionesZona.forEach(zona => {

    zona.addEventListener("change", function() {
        mostrarCarrito();
    });

});
