
/* =====================================================
   MÓDULO DE COBRANZA
   Deudas, abonos y facturación
===================================================== */

document.addEventListener("DOMContentLoaded", function () {

    /* =====================================================
       ELEMENTOS HTML
    ===================================================== */

    const tablaDeudasAbonos = document.getElementById("tablaDeudasAbonos");
    const filtroEstadoCobro = document.getElementById("filtroEstadoCobro");

    const formRegistrarAbono = document.getElementById("formRegistrarAbono");
    const modalAbonarCliente = document.getElementById("modalAbonarCliente");

    const filtroFechaFactura = document.getElementById("filtroFechaFactura");
    const filtroClienteFactura = document.getElementById("filtroClienteFactura");
    const btnBuscarFacturas = document.getElementById("btnBuscarFacturas");

    const tablaFacturas = document.getElementById("tablaFacturas");
    const modalFactura = document.getElementById("modalFactura");
    const btnDescargarFactura = document.getElementById("btnDescargarFactura");


    /* =====================================================
       VALIDAR ELEMENTOS
    ===================================================== */

    if (
        !tablaDeudasAbonos ||
        !filtroEstadoCobro ||
        !formRegistrarAbono ||
        !modalAbonarCliente ||
        !filtroFechaFactura ||
        !filtroClienteFactura ||
        !btnBuscarFacturas ||
        !tablaFacturas ||
        !modalFactura ||
        !btnDescargarFactura
    ) {
        console.error("No se encontraron todos los elementos HTML de Cobranza.");
        return;
    }


    /* =====================================================
       VARIABLES
    ===================================================== */

    let pedidoSeleccionado = null;
    let facturaAbonoSeleccionada = null;


    /* =====================================================
       FORMATO DE MONEDA
    ===================================================== */

    function formatoCOP(valor) {

        return new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0
        }).format(Number(valor) || 0);

    }


    /* =====================================================
       FORMATO DE FECHA
    ===================================================== */

    function formatoFecha(fecha) {

        if (!fecha) return "";

        const [anio, mes, dia] = fecha.split("-");

        return `${dia}-${mes}-${anio}`;

    }


    function obtenerFechaActual() {

        const hoy = new Date();

        return new Date(
            hoy.getTime() - hoy.getTimezoneOffset() * 60000
        ).toISOString().split("T")[0];

    }


    /* =====================================================
       OBTENER CLIENTE
    ===================================================== */

    function obtenerCliente(idCliente) {

        return CLIENTS.find(cliente =>
            Number(cliente.id) === Number(idCliente)
        );

    }


    function obtenerNombreCliente(idCliente) {

        const cliente = obtenerCliente(idCliente);

        return cliente ? cliente.name_ctl : "Cliente no encontrado";

    }


    /* =====================================================
       OBTENER PEDIDO
    ===================================================== */

    function obtenerPedido(idPedido) {

        return T_ORDERS.find(pedido =>
            Number(pedido.id) === Number(idPedido)
        );

    }


    /* =====================================================
       OBTENER DETALLES DE PEDIDO
    ===================================================== */

    function obtenerDetallesPedido(idPedido) {

        return DETAILS.filter(detalle =>
            Number(detalle.id_order) === Number(idPedido)
        );

    }


    /* =====================================================
       OBTENER REFERENCIA
    ===================================================== */

    function obtenerReferencia(idReferencia) {

        return REFERENCESS.find(referencia =>
            Number(referencia.id) === Number(idReferencia)
        );

    }


    /* =====================================================
       PRECIO HISTÓRICO DEL DETALLE
       
       El precio oficial se obtiene de DETAILS.unit_price.
       No se utiliza REFERENCESS.price para facturas
       anteriores.
    ===================================================== */

    function obtenerPrecioUnitario(detalle) {

        if (
            detalle.unit_price === null ||
            detalle.unit_price === undefined ||
            detalle.unit_price === ""
        ) {
            return null;
        }

        const precio = Number(detalle.unit_price);

        return Number.isFinite(precio) && precio >= 0
            ? precio
            : null;

    }


    /* =====================================================
       CALCULAR TOTAL OFICIAL DE FACTURA
       
       Total = SUM(lot * unit_price)
    ===================================================== */

    function calcularTotalFactura(idPedido) {

        const detalles = obtenerDetallesPedido(idPedido);

        return detalles.reduce((total, detalle) => {

            const cantidad = Number(detalle.lot) || 0;
            const precio = obtenerPrecioUnitario(detalle);

            if (precio === null) {

                console.warn(
                    `El detalle de la factura ${idPedido} no tiene unit_price válido.`,
                    detalle
                );

                return total;

            }

            return total + (cantidad * precio);

        }, 0);

    }


    /* =====================================================
       OBTENER REGISTRO DE COBRO DE UNA FACTURA
    ===================================================== */

    function obtenerRegistroCobro(idPedido) {

        return COLLECTIONS.find(registro =>
            Number(registro.id_order) === Number(idPedido)
        );

    }


    /* =====================================================
       CALCULAR SALDO DE FACTURA
    ===================================================== */

    function calcularSaldoFactura(registro) {

        const pedido = obtenerPedido(registro.id_order);

        if (!pedido) return 0;

        const totalFactura = calcularTotalFactura(pedido.id);

        const abonado = Number(registro.collection_value) || 0;

        return Math.max(0, totalFactura - abonado);

    }


    /* =====================================================
       CALCULAR ESTADO DE COBRO
    ===================================================== */

    function obtenerEstadoCobro(total, abonado) {

        if (abonado >= total) {
            return "PA";
        }

        if (abonado > 0) {
            return "AB";
        }

        return "PE";

    }


    /* =====================================================
       ACTUALIZAR VALORES OFICIALES DE COLLECTIONS
       
       sale_value siempre debe coincidir con DETAILS.
       El valor abonado se conserva.
    ===================================================== */

    function actualizarValoresOficialesCobros() {

        COLLECTIONS.forEach(registro => {

            const pedido = obtenerPedido(registro.id_order);

            if (!pedido) {

                console.warn(
                    "No se encontró el pedido asociado al registro de cobranza.",
                    registro
                );

                return;

            }

            const totalFactura = calcularTotalFactura(pedido.id);

            registro.sale_value = totalFactura;

            const abonado = Number(registro.collection_value) || 0;

            registro.status_cllt = obtenerEstadoCobro(
                totalFactura,
                abonado
            );

            if (abonado > totalFactura) {

                console.warn(
                    `La factura ${pedido.id} tiene abonos superiores al total.`,
                    {
                        totalFactura,
                        abonado
                    }
                );

            }

        });

    }


    /* =====================================================
       RESUMEN INDIVIDUAL DE FACTURAS
    ===================================================== */

    function obtenerResumenCobros() {

        return COLLECTIONS.map(registro => {

            const pedido = obtenerPedido(registro.id_order);

            if (!pedido) return null;

            const total = calcularTotalFactura(pedido.id);

            const abonado = Number(registro.collection_value) || 0;

            const saldo = Math.max(0, total - abonado);

            return {

                id_order: Number(pedido.id),

                id_cliente: Number(pedido.id_cliente),

                fecha: pedido.date_ord,

                venta: total,

                abonado: abonado,

                saldo: saldo,

                estado: obtenerEstadoCobro(total, abonado)

            };

        }).filter(registro => registro !== null);

    }


    /* =====================================================
       MOSTRAR TABLA DE DEUDAS Y ABONOS
    ===================================================== */

    function mostrarDeudasAbonos() {

        const filtro = filtroEstadoCobro.value;

        let facturas = obtenerResumenCobros();

        if (filtro !== "TODOS") {

            facturas = facturas.filter(factura =>
                factura.estado === filtro
            );

        }

        facturas.sort((a, b) =>
            b.fecha.localeCompare(a.fecha)
        );

        tablaDeudasAbonos.innerHTML = "";

        if (facturas.length === 0) {

            tablaDeudasAbonos.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center textSecondary fw-semibold">
                        No se encontraron registros.
                    </td>
                </tr>
            `;

            return;

        }


        facturas.forEach(factura => {

            const nombre = obtenerNombreCliente(factura.id_cliente);

            let estadoTexto = "";
            let claseEstado = "";

            switch (factura.estado) {

                case "PA":
                    estadoTexto = "Pagado";
                    claseEstado = "text-success";
                    break;

                case "AB":
                    estadoTexto = "Abono parcial";
                    claseEstado = "text-warning";
                    break;

                case "PE":
                    estadoTexto = "Debe";
                    claseEstado = "text-danger";
                    break;

            }


            const botonAbono = factura.saldo > 0
                ? `
                    <button type="button"
                        class="btn btn-link btnAbrirAbono"
                        data-id="${factura.id_cliente}"
                        data-order="${factura.id_order}"
                        title="Agregar abono">

                        <i class="bi bi-receipt"></i>

                    </button>
                `
                : `<span class="textSecondary">---</span>`;


            tablaDeudasAbonos.innerHTML += `

                <tr>

                    <td>
                        <h6 class="textSecondary fw-semibold">
                            ${factura.id_order}
                        </h6>
                    </td>

                    <td>
                        <h6 class="textSecondary fw-semibold">
                            ${nombre}
                        </h6>
                    </td>

                    <td>
                        <h6 class="textSecondary fw-semibold">
                            ${formatoCOP(factura.venta)}
                        </h6>
                    </td>

                    <td>
                        <h6 class="textSecondary fw-semibold">
                            ${formatoCOP(factura.abonado)}
                        </h6>
                    </td>

                    <td>
                        <h6 class="${factura.saldo > 0 ? "text-danger" : "textSecondary"} fw-semibold">
                            ${formatoCOP(factura.saldo)}
                        </h6>
                    </td>

                    <td>
                        <h6 class="${claseEstado} fw-semibold">
                            ${estadoTexto}
                        </h6>
                    </td>

                    <td>
                        ${botonAbono}
                    </td>

                </tr>

            `;

        });

    }


    /* =====================================================
       FILTRAR DEUDAS POR ESTADO
    ===================================================== */

    filtroEstadoCobro.addEventListener("change", mostrarDeudasAbonos);


    /* =====================================================
       ABRIR MODAL DE ABONO
    ===================================================== */

    tablaDeudasAbonos.addEventListener("click", function (e) {

        const boton = e.target.closest(".btnAbrirAbono");

        if (!boton) return;

        const idCliente = Number(boton.dataset.id);
        const idPedido = Number(boton.dataset.order);

        const factura = obtenerResumenCobros().find(registro =>
            registro.id_order === idPedido &&
            registro.id_cliente === idCliente
        );

        if (!factura || factura.saldo <= 0) return;

        facturaAbonoSeleccionada = idPedido;


        // Identificadores
        document.getElementById("idClienteAbono").value = idCliente;

        document.getElementById("idOrderAbono").value = idPedido;


        // Información del cliente
        document.getElementById("nombreClienteAbono").textContent =
            obtenerNombreCliente(idCliente);


        // Número de factura
        document.getElementById("numeroFacturaAbono").textContent =
            idPedido;


        // Valores de la factura
        document.getElementById("ventaClienteAbono").textContent =
            formatoCOP(factura.venta);

        document.getElementById("abonadoClienteAbono").textContent =
            formatoCOP(factura.abonado);

        document.getElementById("saldoClienteAbono").textContent =
            formatoCOP(factura.saldo);


        // Fecha actual
        document.getElementById("fechaAbono").value =
            obtenerFechaActual();


        // Limpiar valor anterior
        const inputAbono = document.getElementById("valorNuevoAbono");

        inputAbono.value = "";
        inputAbono.max = factura.saldo;


        // Mostrar modal
        const modal = bootstrap.Modal.getOrCreateInstance(
            modalAbonarCliente
        );

        modal.show();

    });


    /* =====================================================
       REGISTRAR NUEVO ABONO
    ===================================================== */

    formRegistrarAbono.addEventListener("submit", function (e) {

        e.preventDefault();

        const idCliente = Number(
            document.getElementById("idClienteAbono").value
        );

        const idPedido = Number(
            document.getElementById("idOrderAbono").value
        );

        const fecha = document.getElementById("fechaAbono").value;

        const valorAbono = Number(
            document.getElementById("valorNuevoAbono").value
        );


        // Consultar factura seleccionada
        const registro = obtenerRegistroCobro(idPedido);

        const pedido = obtenerPedido(idPedido);

        if (!registro || !pedido) {

            alert("No se encontró la factura seleccionada.");

            return;

        }


        // Comprobar que el cliente corresponde a la factura
        if (Number(pedido.id_cliente) !== idCliente) {

            alert("La factura no corresponde al cliente seleccionado.");

            return;

        }


        // Calcular total y saldo actual
        const totalFactura = calcularTotalFactura(idPedido);

        const abonadoActual = Number(registro.collection_value) || 0;

        const saldoActual = Math.max(
            0,
            totalFactura - abonadoActual
        );


        // Validaciones
        if (!fecha || !Number.isFinite(valorAbono) || valorAbono <= 0) {

            alert("Verifica la fecha y el valor del abono.");

            return;

        }

        if (fecha > obtenerFechaActual()) {

            alert("La fecha del abono no puede ser futura.");

            return;

        }

        if (valorAbono > saldoActual) {

            alert(
                `El abono no puede superar el saldo pendiente de ${formatoCOP(saldoActual)}.`
            );

            return;

        }

        if (saldoActual <= 0) {

            alert("Esta factura ya se encuentra pagada.");

            return;

        }


        /* ================================================
           GUARDAR HISTORIAL DEL ABONO
        ================================================ */

        const nuevoIdPago =
            COLLECTION_PAYMENTS.length > 0
                ? Math.max(
                    ...COLLECTION_PAYMENTS.map(p => Number(p.id_payment) || 0)
                ) + 1
                : 1;


        const nuevoAbono = {

            id_payment: nuevoIdPago,

            id_cliente: idCliente,

            id_order: idPedido,

            date_payment: fecha,

            amount_payment: valorAbono

        };


        COLLECTION_PAYMENTS.push(nuevoAbono);


        /* ================================================
           ACTUALIZAR ÚNICAMENTE LA FACTURA SELECCIONADA
        ================================================ */

        registro.collection_value =
            abonadoActual + valorAbono;


        // Actualizar estado de la factura
        registro.status_cllt = obtenerEstadoCobro(
            totalFactura,
            registro.collection_value
        );


        /* ================================================
           ACTUALIZAR TABLA Y CERRAR MODAL
        ================================================ */

        mostrarDeudasAbonos();

        formRegistrarAbono.reset();

        facturaAbonoSeleccionada = null;

        bootstrap.Modal.getOrCreateInstance(
            modalAbonarCliente
        ).hide();

        alert("Abono registrado correctamente.");

    });


    /* =====================================================
       OBTENER INFORMACIÓN DE FACTURAS
    ===================================================== */

    function obtenerDatosFactura(idPedido) {

        const pedido = obtenerPedido(idPedido);

        if (!pedido) return null;

        const cliente = obtenerCliente(pedido.id_cliente);

        const detalles = obtenerDetallesPedido(idPedido);

        return {

            pedido,

            cliente,

            detalles,

            total: calcularTotalFactura(idPedido)

        };

    }


    /* =====================================================
       CARGAR CLIENTES EN SELECT DE FACTURAS
    ===================================================== */

    function cargarClientesFactura() {

        filtroClienteFactura.innerHTML = `
            <option value="">Todos los clientes</option>
        `;

        CLIENTS.forEach(cliente => {

            filtroClienteFactura.innerHTML += `

                <option value="${cliente.id}">
                    ${cliente.name_ctl}
                </option>

            `;

        });

    }


    /* =====================================================
       MOSTRAR FACTURAS
    ===================================================== */

    function mostrarFacturas(listaPedidos = T_ORDERS) {

        tablaFacturas.innerHTML = "";

        if (listaPedidos.length === 0) {

            tablaFacturas.innerHTML = `

                <tr>
                    <td colspan="4"
                        class="text-center textSecondary fw-semibold">
                        No se encontraron facturas.
                    </td>
                </tr>

            `;

            return;

        }


        listaPedidos.forEach(pedido => {

            const nombreCliente = obtenerNombreCliente(
                pedido.id_cliente
            );

            const total = calcularTotalFactura(pedido.id);


            tablaFacturas.innerHTML += `

                <tr>

                    <td>
                        <h6 class="textSecondary fw-semibold">
                            ${formatoFecha(pedido.date_ord)}
                        </h6>
                    </td>

                    <td>
                        <h6 class="textSecondary fw-semibold">
                            ${nombreCliente}
                        </h6>
                    </td>

                    <td>
                        <h6 class="textSecondary fw-semibold">
                            ${formatoCOP(total)}
                        </h6>
                    </td>

                    <td>

                        <button type="button"
                            class="btn btn-link btnVerFactura"
                            data-id="${pedido.id}"
                            title="Ver factura">

                            <i class="bi bi-eye"></i>

                        </button>

                    </td>

                </tr>

            `;

        });

    }


    /* =====================================================
       FILTRAR FACTURAS
    ===================================================== */

    function filtrarFacturas() {

        const fecha = filtroFechaFactura.value;

        const idCliente = filtroClienteFactura.value;

        let pedidosFiltrados = [...T_ORDERS];


        // Filtro por fecha
        if (fecha !== "") {

            pedidosFiltrados = pedidosFiltrados.filter(pedido =>
                pedido.date_ord === fecha
            );

        }


        // Filtro por cliente
        if (idCliente !== "") {

            pedidosFiltrados = pedidosFiltrados.filter(pedido =>
                Number(pedido.id_cliente) === Number(idCliente)
            );

        }


        // Ordenar por fecha descendente
        pedidosFiltrados.sort((a, b) =>
            b.date_ord.localeCompare(a.date_ord)
        );


        mostrarFacturas(pedidosFiltrados);

    }


    btnBuscarFacturas.addEventListener(
        "click",
        filtrarFacturas
    );


    /* =====================================================
       ABRIR MODAL DE FACTURA
    ===================================================== */

    tablaFacturas.addEventListener("click", function (e) {

        const boton = e.target.closest(".btnVerFactura");

        if (!boton) return;

        const idPedido = Number(boton.dataset.id);

        const datos = obtenerDatosFactura(idPedido);

        if (!datos) return;

        pedidoSeleccionado = datos.pedido;


        const cliente = datos.cliente;

        const detalles = datos.detalles;


        // Encabezado
        document.getElementById("numeroFactura").textContent =
            pedidoSeleccionado.id;

        document.getElementById("fechaFactura").textContent =
            formatoFecha(pedidoSeleccionado.date_ord);


        // Cliente
        document.getElementById("nombreClienteFactura").textContent =
            cliente ? cliente.name_ctl : "Cliente no encontrado";

        document.getElementById("direccionClienteFactura").textContent =
            cliente ? cliente.address_ctl || "" : "";


        // Título del modal
        document.getElementById("tituloModalFactura").textContent =
            `Factura #${pedidoSeleccionado.id}`;


        // Detalles
        const tablaDetalle = document.getElementById("detalleFactura");

        tablaDetalle.innerHTML = "";


        detalles.forEach(detalle => {

            const referencia = obtenerReferencia(
                detalle.id_reference
            );

            const cantidad = Number(detalle.lot) || 0;

            const precio = obtenerPrecioUnitario(detalle);

            const subtotal = precio === null
                ? 0
                : cantidad * precio;


            tablaDetalle.innerHTML += `

                <tr>

                    <td class="textSecondary fw-semibold">
                        ${referencia ? referencia.name_ref : "Referencia no encontrada"}
                    </td>

                    <td class="textSecondary fw-semibold">
                        ${cantidad}
                    </td>

                    <td class="textSecondary fw-semibold">
                        ${formatoCOP(subtotal)}
                    </td>

                </tr>

            `;

        });


        // Total oficial
        document.getElementById("totalFactura").textContent =
            formatoCOP(datos.total);


        // Mostrar modal
        bootstrap.Modal.getOrCreateInstance(
            modalFactura
        ).show();

    });


    /* =====================================================
       DESCARGAR FACTURA PDF
    ===================================================== */

    btnDescargarFactura.addEventListener("click", function () {

        if (!pedidoSeleccionado) return;


        // Comprobar jsPDF
        if (!window.jspdf || !window.jspdf.jsPDF) {

            alert("No se pudo cargar jsPDF. Verifica la ruta de la librería.");

            return;

        }


        const { jsPDF } = window.jspdf;

        const doc = new jsPDF();


        const cliente = obtenerCliente(
            pedidoSeleccionado.id_cliente
        );

        const detalles = obtenerDetallesPedido(
            pedidoSeleccionado.id
        );

        const total = calcularTotalFactura(
            pedidoSeleccionado.id
        );


        /* ================================================
           ENCABEZADO
        ================================================ */

        doc.setFontSize(18);

        doc.text("La fabrica de la empanada", 14, 20);

        doc.setFontSize(11);

        doc.text("NIT#", 14, 28);


        doc.setFontSize(15);

        doc.text(
            `Factura #${pedidoSeleccionado.id}`,
            196,
            20,
            { align: "right" }
        );


        doc.setFontSize(11);

        doc.text(
            `Fecha: ${formatoFecha(pedidoSeleccionado.date_ord)}`,
            196,
            28,
            { align: "right" }
        );


        /* ================================================
           CLIENTE
        ================================================ */

        doc.setFontSize(13);

        doc.text("Cliente", 14, 45);

        doc.setFontSize(11);

        doc.text(
            cliente ? cliente.name_ctl : "Cliente no encontrado",
            14,
            53
        );

        doc.text(
            cliente ? cliente.address_ctl || "" : "",
            14,
            60
        );


        /* ================================================
           DETALLES DE PRODUCTOS
        ================================================ */

        const filas = detalles.map(detalle => {

            const referencia = obtenerReferencia(
                detalle.id_reference
            );

            const cantidad = Number(detalle.lot) || 0;

            const precio = obtenerPrecioUnitario(detalle);

            const subtotal = precio === null
                ? 0
                : cantidad * precio;


            return [

                referencia
                    ? referencia.name_ref
                    : "Referencia no encontrada",

                cantidad,

                formatoCOP(subtotal)

            ];

        });


        /* ================================================
           TABLA PDF
        ================================================ */

        if (typeof doc.autoTable !== "function") {

            alert("No se pudo cargar el complemento AutoTable.");

            return;

        }


        doc.autoTable({

            startY: 70,

            head: [
                ["Referencia", "Cantidad", "Valor"]
            ],

            body: filas,

            theme: "grid",

            styles: {
                fontSize: 10,
                cellPadding: 4
            },

            headStyles: {
                fontStyle: "bold"
            }

        });


        /* ================================================
           TOTAL
        ================================================ */

        const posicionTotal = doc.lastAutoTable.finalY + 12;

        doc.setFontSize(12);

        doc.setFont(undefined, "bold");

        doc.text(
            `Valor total: ${formatoCOP(total)}`,
            196,
            posicionTotal,
            { align: "right" }
        );


        /* ================================================
           DESCARGAR
        ================================================ */

        doc.save(
            `Factura_${pedidoSeleccionado.id}.pdf`
        );

    });


    /* =====================================================
       INICIALIZAR MÓDULO
    ===================================================== */

    actualizarValoresOficialesCobros();

    cargarClientesFactura();

    mostrarDeudasAbonos();

    mostrarFacturas();


    /* =====================================================
       FUNCIONES GLOBALES
    ===================================================== */

    window.actualizarTablaDeudasAbonos = function () {

        actualizarValoresOficialesCobros();

        mostrarDeudasAbonos();

    };


    window.actualizarTablaFacturas = filtrarFacturas;

});
