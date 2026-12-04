

document.addEventListener("DOMContentLoaded", () => {

    // =====================================================
    // ELEMENTOS DEL DASHBOARD
    // =====================================================

    const elementos = {
        pedidosHoy: document.getElementById("pedidosHoy"),
        ingresosMes: document.getElementById("ingresosMes"),
        clientesDeuda: document.getElementById("clientesDeuda"),
        gastosMes: document.getElementById("gastosMes"),

        alertaInventario: document.getElementById("alertaInventario"),
        cantidadInventario: document.getElementById("cantidadInventario"),
        textoInventario: document.getElementById("textoInventario"),

        alertaCobranza: document.getElementById("alertaCobranza"),
        cantidadFacturas: document.getElementById("cantidadFacturas"),
        textoFacturas: document.getElementById("textoFacturas")
    };


    // =====================================================
    // FUNCIONES GENERALES
    // =====================================================

    function obtenerFechaLocal() {
        const hoy = new Date();

        const anio = hoy.getFullYear();
        const mes = String(hoy.getMonth() + 1).padStart(2, "0");
        const dia = String(hoy.getDate()).padStart(2, "0");

        return `${anio}-${mes}-${dia}`;
    }

    function obtenerMesActual() {
        return obtenerFechaLocal().slice(0, 7);
    }

    function obtenerFechaRegistro(valor) {
        // Acepta YYYY-MM-DD y YYYY-MM-DD HH:mm:ss.
        return typeof valor === "string"
            ? valor.slice(0, 10)
            : "";
    }

    function formatearMoneda(valor) {
        return new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0
        }).format(Number(valor) || 0);
    }

    function actualizarTextoAlerta(
        alerta,
        elementoCantidad,
        elementoTexto,
        cantidad,
        singular,
        plural,
        verbo
    ) {
        if (!alerta || !elementoCantidad || !elementoTexto) {
            return;
        }

        if (cantidad > 0) {
            elementoCantidad.textContent = cantidad;

            elementoTexto.textContent =
                ` ${cantidad === 1 ? singular : plural} ${verbo}`;

            alerta.classList.remove("d-none");

        } else {
            alerta.classList.add("d-none");

            elementoCantidad.textContent = "";
            elementoTexto.textContent = "";
        }
    }


    // =====================================================
    // 1. PEDIDOS DEL DÍA
    // =====================================================

    function calcularPedidosHoy() {
        const hoy = obtenerFechaLocal();

        if (!Array.isArray(T_ORDERS)) return 0;

        return T_ORDERS.filter(pedido =>
            obtenerFechaRegistro(pedido.date_ord) === hoy
        ).length;
    }


    // =====================================================
    // 2. INGRESOS Y GASTOS DEL MES
    // =====================================================

    function obtenerMovimientosDelMes() {
        const mesActual = obtenerMesActual();

        if (!Array.isArray(ACCOUNTINGS)) return [];

        return ACCOUNTINGS.filter(movimiento =>
            obtenerFechaRegistro(movimiento.date_acc)
                .slice(0, 7) === mesActual
        );
    }

    function calcularTotal(movimientos, campo) {
        return movimientos.reduce((total, movimiento) => {
            return total + (Number(movimiento[campo]) || 0);
        }, 0);
    }


    // =====================================================
    // 3. CLIENTES CON DEUDA
    // Cuenta clientes únicos con al menos una deuda.
    // =====================================================

    function obtenerColeccionesPendientes() {
        if (!Array.isArray(COLLECTIONS)) return [];

        return COLLECTIONS.filter(coleccion => {

            const valorVenta =
                Number(coleccion.sale_value) || 0;

            const valorAbonado =
                Number(coleccion.collection_value) || 0;

            return valorVenta - valorAbonado > 0;
        });
    }

    function calcularClientesConDeuda(coleccionesPendientes) {
        return new Set(
            coleccionesPendientes.map(coleccion =>
                coleccion.id_cliente
            )
        ).size;
    }


    // =====================================================
    // 4. INVENTARIO BAJO
    // Suma entradas y resta salidas.
    // =====================================================

    function calcularStockProducto(idProducto) {

        if (!Array.isArray(INVENTORYS)) return 0;

        return INVENTORYS
            .filter(movimiento =>
                Number(movimiento.id_prod) === Number(idProducto)
            )
            .reduce((stock, movimiento) => {

                const entradas =
                    Number(movimiento.input_inv) || 0;

                const salidas =
                    Number(movimiento.output_inv) || 0;

                return stock + entradas - salidas;

            }, 0);
    }

    function obtenerProductosBajoMinimo() {

        if (!Array.isArray(PRODUCTS)) return [];

        return PRODUCTS.filter(producto => {

            const stockActual =
                calcularStockProducto(producto.id_prod);

            const stockMinimo =
                Number(producto.min_stock) || 0;

            return stockActual < stockMinimo;
        });
    }


    // =====================================================
    // 5. RENDERIZAR DASHBOARD
    // =====================================================

    function renderizarDashboard() {

        // PEDIDOS DE HOY

        const pedidosHoy = calcularPedidosHoy();

        if (elementos.pedidosHoy) {
            elementos.pedidosHoy.textContent = pedidosHoy;
        }


        // INGRESOS Y GASTOS DEL MES

        const movimientosMes = obtenerMovimientosDelMes();

        const ingresosMes =
            calcularTotal(movimientosMes, "input_acc");

        const gastosMes =
            calcularTotal(movimientosMes, "output_acc");

        if (elementos.ingresosMes) {
            elementos.ingresosMes.textContent =
                formatearMoneda(ingresosMes);
        }

        if (elementos.gastosMes) {
            elementos.gastosMes.textContent =
                formatearMoneda(gastosMes);
        }


        // CLIENTES CON DEUDA

        const coleccionesPendientes =
            obtenerColeccionesPendientes();

        const clientesConDeuda =
            calcularClientesConDeuda(coleccionesPendientes);

        if (elementos.clientesDeuda) {
            elementos.clientesDeuda.textContent =
                clientesConDeuda;
        }


        // ALERTA DE INVENTARIO

        const productosBajoMinimo =
            obtenerProductosBajoMinimo();

        actualizarTextoAlerta(
            elementos.alertaInventario,
            elementos.cantidadInventario,
            elementos.textoInventario,
            productosBajoMinimo.length,
            "materia prima",
            "materias primas",
            "tienen existencias por debajo del mínimo establecido."
        );


        // ALERTA DE COBRANZA

        actualizarTextoAlerta(
            elementos.alertaCobranza,
            elementos.cantidadFacturas,
            elementos.textoFacturas,
            coleccionesPendientes.length,
            "factura",
            "facturas",
            "tienen saldos pendientes de pago."
        );
    }


    // =====================================================
    // INICIALIZAR DASHBOARD
    // =====================================================

    renderizarDashboard();

});
