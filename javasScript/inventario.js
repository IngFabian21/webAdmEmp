
/* ==========================================================
   INVENTARIO - Consultar, movimientos e inventario mensual
   PRODUCTS.price representa el costo de compra unitario.
   ========================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const requeridos = [
        "tablaInventario", "formNuevoProducto", "unidadMedidad",
        "tablaMovimientos", "filtroFecha", "filtroProducto",
        "btnBorrarFiltros", "formNuevoMovimiento", "productoMovimiento",
        "fechaMovimiento", "cantidadMovimiento", "existenciaProducto",
        "mesInventario", "tablaInventarioMensual",
        "totalInventarioMensual", "btnDescargarInventario"
    ];

    const faltantes = requeridos.filter(id => !document.getElementById(id));

    if (faltantes.length) {
        console.error("Inventario: faltan elementos HTML:", faltantes);
        return;
    }

    if (
        typeof PRODUCTS === "undefined" ||
        typeof INVENTORYS === "undefined" ||
        typeof UNIT_TYPES === "undefined"
    ) {
        console.error(
            "Inventario: no se encontraron PRODUCTS, INVENTORYS o UNIT_TYPES en datosFicticios.js."
        );
        return;
    }

    const $ = id => document.getElementById(id);

    const tablaInventario = $("tablaInventario");
    const formularioProducto = $("formNuevoProducto");
    const selectUnidad = $("unidadMedidad");
    const tablaMovimientos = $("tablaMovimientos");
    const filtroFecha = $("filtroFecha");
    const filtroProducto = $("filtroProducto");
    const formularioMovimiento = $("formNuevoMovimiento");
    const selectProducto = $("productoMovimiento");
    const inputFecha = $("fechaMovimiento");
    const inputCantidad = $("cantidadMovimiento");
    const existenciaProducto = $("existenciaProducto");
    const selectMes = $("mesInventario");
    const tablaMensual = $("tablaInventarioMensual");
    const totalMensual = $("totalInventarioMensual");
    const btnDescargar = $("btnDescargarInventario");

    let inventarioVista = [];
    let columnaOrden = "";
    let ordenAscendente = true;
    let inventarioMensualActual = [];
    let totalInventarioActual = 0;

    const numero = valor =>
        Number.isFinite(Number(valor)) ? Number(valor) : 0;

    const fechaLocal = () => {
        const hoy = new Date();
        return new Date(
            hoy.getTime() - hoy.getTimezoneOffset() * 60000
        ).toISOString().slice(0, 10);
    };

    const formatoCOP = valor =>
        new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0
        }).format(numero(valor));

    const escapar = valor =>
        String(valor ?? "").replace(/[&<>"']/g, caracter => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[caracter]);

    const compararMovimientos = (a, b) =>
        b.date_inv.localeCompare(a.date_inv) ||
        numero(b.id_inventory) - numero(a.id_inventory);

    function obtenerMovimientosProducto(idProducto) {
        return INVENTORYS
            .filter(m => Number(m.id_prod) === Number(idProducto))
            .sort(compararMovimientos);
    }

    function obtenerUltimoMovimiento(idProducto) {
        return obtenerMovimientosProducto(idProducto)[0] || null;
    }

    function obtenerExistencia(idProducto) {
        const ultimo = obtenerUltimoMovimiento(idProducto);
        return ultimo ? numero(ultimo.lot_total) : 0;
    }

    function obtenerNivel(existencia, minimo) {
        if (existencia <= minimo) return "Bajo";
        if (existencia <= minimo * 2) return "Medio";
        return "Alto";
    }

    /* ---------- Consultar inventario ---------- */

    function cargarInventario() {
        inventarioVista = PRODUCTS.map(producto => {
            const movimientos = obtenerMovimientosProducto(
                producto.id_prod
            );

            if (!movimientos.length) return null;

            const ultimaEntrada = movimientos.find(
                m => numero(m.input_inv) > 0
            );

            const unidad = UNIT_TYPES.find(
                u => Number(u.id_unit) === Number(producto.id_unit_type)
            );

            const existencia = numero(movimientos[0].lot_total);

            return {
                id: producto.id_prod,
                producto: producto.name_prod,
                unidad: unidad ? unidad.name_unit : "Sin unidad",
                entrada: ultimaEntrada
                    ? numero(ultimaEntrada.input_inv)
                    : 0,
                existencia,
                nivel: obtenerNivel(
                    existencia,
                    numero(producto.min_stock)
                )
            };
        }).filter(Boolean);

        mostrarInventario();
    }

    function mostrarInventario() {
        tablaInventario.innerHTML = "";

        if (!inventarioVista.length) {
            tablaInventario.innerHTML = `
                <tr>
                    <td colspan="5"
                        class="text-center textSecondary fw-semibold">
                        No hay productos registrados.
                    </td>
                </tr>`;
            return;
        }

        inventarioVista.forEach(item => {
            const color = item.nivel === "Bajo"
                ? "text-danger"
                : item.nivel === "Medio"
                    ? "text-warning"
                    : "text-success";

            const fila = document.createElement("tr");

            fila.innerHTML = `
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${escapar(item.producto)}
                    </h6>
                </td>
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${escapar(item.unidad)}
                    </h6>
                </td>
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${item.entrada || "---"}
                    </h6>
                </td>
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${item.existencia}
                    </h6>
                </td>
                <td>
                    <h6 class="${color} fw-semibold">
                        ${item.nivel}
                    </h6>
                </td>`;

            tablaInventario.appendChild(fila);
        });
    }

    window.ordenarInventario = columna => {
        if (columnaOrden === columna) {
            ordenAscendente = !ordenAscendente;
        } else {
            columnaOrden = columna;
            ordenAscendente = true;
        }

        const niveles = {
            Bajo: 1,
            Medio: 2,
            Alto: 3
        };

        inventarioVista.sort((a, b) => {
            let va = a[columna];
            let vb = b[columna];

            if (columna === "nivel") {
                va = niveles[va];
                vb = niveles[vb];
            }

            if (typeof va === "string") {
                return ordenAscendente
                    ? va.localeCompare(vb, "es")
                    : vb.localeCompare(va, "es");
            }

            return ordenAscendente ? va - vb : vb - va;
        });

        mostrarInventario();
    };

    window.actualizarTablaInventario = cargarInventario;

    /* ---------- Crear producto ---------- */

    function cargarUnidades() {
        selectUnidad.innerHTML =
            '<option value="">Seleccionar unidad</option>';

        UNIT_TYPES.forEach(unidad => {
            const opcion = document.createElement("option");
            opcion.value = unidad.id_unit;
            opcion.textContent = unidad.name_unit;
            selectUnidad.appendChild(opcion);
        });
    }

    formularioProducto.addEventListener("submit", event => {
        event.preventDefault();

        const nombre = $("nombreProducto").value.trim();
        const unidad = Number(selectUnidad.value);
        const costo = Number($("precioProducto").value);
        const existencia = Number($("existenciaInicial").value);
        const minimo = Number($("stockMinimo").value);

        if (
            !nombre ||
            !Number.isInteger(unidad) ||
            !UNIT_TYPES.some(u => Number(u.id_unit) === unidad) ||
            !Number.isFinite(costo) ||
            costo < 0 ||
            !Number.isFinite(existencia) ||
            existencia < 0 ||
            !Number.isFinite(minimo) ||
            minimo < 0
        ) {
            alert("Por favor, verifica los datos ingresados.");
            return;
        }

        if (
            PRODUCTS.some(
                p => String(p.name_prod).trim().toLowerCase() ===
                    nombre.toLowerCase()
            )
        ) {
            alert("Este producto ya está registrado.");
            return;
        }

        const idProducto = PRODUCTS.length
            ? Math.max(...PRODUCTS.map(p => numero(p.id_prod))) + 1
            : 1;

        const idMovimiento = INVENTORYS.length
            ? Math.max(...INVENTORYS.map(m => numero(m.id_inventory))) + 1
            : 1;

        PRODUCTS.push({
            id_prod: idProducto,
            name_prod: nombre,
            price: costo,
            id_unit_type: unidad,
            min_stock: minimo
        });

        INVENTORYS.push({
            id_inventory: idMovimiento,
            id_prod: idProducto,
            date_inv: fechaLocal(),
            input_inv: existencia,
            output_inv: 0,
            lot_total: existencia
        });

        cargarUnidades();
        cargarProductos();
        actualizarTodo();

        formularioProducto.reset();
        cerrarModal("modalAddRef");

        alert("Producto registrado correctamente.");
    });

    /* ---------- Tabla de movimientos y filtros ---------- */

    function mostrarMovimientos(lista = INVENTORYS) {
        tablaMovimientos.innerHTML = "";

        [...lista].sort(compararMovimientos).forEach(movimiento => {
            const producto = PRODUCTS.find(
                p => Number(p.id_prod) === Number(movimiento.id_prod)
            );

            if (!producto) return;

            const fila = document.createElement("tr");

            fila.innerHTML = `
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${escapar(
                            movimiento.date_inv.split("-").reverse().join("/")
                        )}
                    </h6>
                </td>
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${escapar(producto.name_prod)}
                    </h6>
                </td>
                <td>
                    <h6 class="text-success fw-semibold">
                        ${numero(movimiento.input_inv) > 0
                            ? numero(movimiento.input_inv)
                            : "---"}
                    </h6>
                </td>
                <td>
                    <h6 class="text-danger fw-semibold">
                        ${numero(movimiento.output_inv) > 0
                            ? numero(movimiento.output_inv)
                            : "---"}
                    </h6>
                </td>
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${numero(movimiento.lot_total)}
                    </h6>
                </td>`;

            tablaMovimientos.appendChild(fila);
        });

        if (!tablaMovimientos.children.length) {
            tablaMovimientos.innerHTML = `
                <tr>
                    <td colspan="5"
                        class="text-center textSecondary fw-semibold">
                        No se encontraron movimientos.
                    </td>
                </tr>`;
        }
    }

    function filtrarMovimientos() {
        const fecha = filtroFecha.value;
        const nombre = filtroProducto.value
            .trim()
            .toLocaleLowerCase("es");

        const filtrados = INVENTORYS.filter(m => {
            const producto = PRODUCTS.find(
                p => Number(p.id_prod) === Number(m.id_prod)
            );

            return producto &&
                (!fecha || m.date_inv === fecha) &&
                (
                    !nombre ||
                    producto.name_prod
                        .toLocaleLowerCase("es")
                        .includes(nombre)
                );
        });

        mostrarMovimientos(filtrados);
    }

    filtroFecha.addEventListener("change", filtrarMovimientos);
    filtroProducto.addEventListener("input", filtrarMovimientos);

    $("btnBorrarFiltros").addEventListener("click", () => {
        filtroFecha.value = "";
        filtroProducto.value = "";
        mostrarMovimientos();
    });

    window.actualizarTablaMovimientos = filtrarMovimientos;

    /* ---------- Registrar movimiento ---------- */

    function cargarProductos() {
        const seleccionado = selectProducto.value;

        selectProducto.innerHTML =
            '<option value="">Seleccionar producto</option>';

        PRODUCTS.forEach(producto => {
            const opcion = document.createElement("option");
            opcion.value = producto.id_prod;
            opcion.textContent = producto.name_prod;
            selectProducto.appendChild(opcion);
        });

        if (
            PRODUCTS.some(p => String(p.id_prod) === seleccionado)
        ) {
            selectProducto.value = seleccionado;
        }

        mostrarExistencia();
    }

    function mostrarExistencia() {
        if (!selectProducto.value) {
            existenciaProducto.textContent = "Existencia actual: ---";
            return;
        }

        const id = Number(selectProducto.value);

        existenciaProducto.textContent =
            `Existencia actual: ${obtenerExistencia(id)}`;
    }

    selectProducto.addEventListener("change", mostrarExistencia);
    inputFecha.value = fechaLocal();

    formularioMovimiento.addEventListener("submit", event => {
        event.preventDefault();

        const tipoSeleccionado = document.querySelector(
            'input[name="tipoMovimiento"]:checked'
        );

        const tipo = tipoSeleccionado
            ? tipoSeleccionado.value
            : "";

        const idProducto = Number(selectProducto.value);
        const fecha = inputFecha.value;
        const cantidad = Number(inputCantidad.value);

        const producto = PRODUCTS.find(
            p => Number(p.id_prod) === idProducto
        );

        if (
            !producto ||
            !["entrada", "salida"].includes(tipo) ||
            !fecha ||
            !Number.isFinite(cantidad) ||
            cantidad <= 0
        ) {
            alert("Verifica los datos del movimiento.");
            return;
        }

        const ultimo = obtenerUltimoMovimiento(idProducto);

        if (ultimo && fecha < ultimo.date_inv) {
            alert(
                `La fecha no puede ser anterior al último movimiento registrado (${ultimo.date_inv.split("-").reverse().join("/")}).`
            );
            return;
        }

        const existencia = obtenerExistencia(idProducto);

        if (tipo === "salida" && cantidad > existencia) {
            alert(
                `No hay suficiente existencia. Disponible: ${existencia}`
            );
            return;
        }

        const entrada = tipo === "entrada" ? cantidad : 0;
        const salida = tipo === "salida" ? cantidad : 0;

        const saldo = tipo === "entrada"
            ? existencia + cantidad
            : existencia - cantidad;

        const nuevoId = INVENTORYS.length
            ? Math.max(...INVENTORYS.map(m => numero(m.id_inventory))) + 1
            : 1;

        INVENTORYS.push({
            id_inventory: nuevoId,
            id_prod: idProducto,
            date_inv: fecha,
            input_inv: entrada,
            output_inv: salida,
            lot_total: saldo
        });

        actualizarTodo();

        formularioMovimiento.reset();
        inputFecha.value = fechaLocal();

        cargarProductos();
        cerrarModal("modalAddReMov");

        alert("Movimiento registrado correctamente.");
    });

    function cerrarModal(id) {
        const elemento = $(id);

        if (!elemento || !window.bootstrap?.Modal) return;

        const instancia = bootstrap.Modal.getInstance(elemento);

        if (instancia) instancia.hide();
    }

    /* ---------- Inventario mensual ---------- */

    function cargarMeses(seleccionarReciente = false) {
        const mesAnterior = selectMes.value;

        const meses = [
            ...new Set(
                INVENTORYS.map(m => String(m.date_inv).slice(0, 7))
            )
        ].sort().reverse();

        selectMes.innerHTML =
            '<option value="">Seleccionar mes</option>';

        meses.forEach(mes => {
            const [anio, mesNumero] = mes.split("-");

            const fecha = new Date(
                Number(anio),
                Number(mesNumero) - 1,
                1
            );

            const nombre = fecha.toLocaleDateString("es-CO", {
                month: "long",
                year: "numeric"
            });

            const opcion = document.createElement("option");
            opcion.value = mes;
            opcion.textContent =
                nombre.charAt(0).toUpperCase() + nombre.slice(1);

            selectMes.appendChild(opcion);
        });

        if (mesAnterior && meses.includes(mesAnterior)) {
            selectMes.value = mesAnterior;
        } else if (seleccionarReciente && meses.length) {
            selectMes.value = meses[0];
        }

        mostrarInventarioMensual();
    }

    function calcularInventario(mes) {
        const fechaLimite = new Date(`${mes}-01T00:00:00`);

        fechaLimite.setMonth(fechaLimite.getMonth() + 1);

        const limite =
            `${fechaLimite.getFullYear()}-${String(
                fechaLimite.getMonth() + 1
            ).padStart(2, "0")}-01`;

        return PRODUCTS.map(producto => {
            const movimientos = INVENTORYS.filter(m =>
                Number(m.id_prod) === Number(producto.id_prod) &&
                m.date_inv < limite
            );

            const entradas = movimientos.reduce(
                (s, m) => s + numero(m.input_inv),
                0
            );

            const salidas = movimientos.reduce(
                (s, m) => s + numero(m.output_inv),
                0
            );

            const cantidad = entradas - salidas;

            const unidad = UNIT_TYPES.find(
                u => Number(u.id_unit) === Number(producto.id_unit_type)
            );

            const costoUnitario = numero(producto.price);

            return {
                nombre: producto.name_prod,
                unidad: unidad ? unidad.name_unit : "",
                cantidad,
                costoUnitario,
                valorTotal: cantidad * costoUnitario
            };
        }).filter(p => p.cantidad > 0);
    }

    function mostrarInventarioMensual() {
        tablaMensual.innerHTML = "";

        if (!selectMes.value) {
            inventarioMensualActual = [];
            totalInventarioActual = 0;
            totalMensual.textContent = formatoCOP(0);
            return;
        }

        inventarioMensualActual = calcularInventario(
            selectMes.value
        );

        totalInventarioActual = inventarioMensualActual.reduce(
            (s, p) => s + p.valorTotal,
            0
        );

        inventarioMensualActual.forEach(producto => {
            const fila = document.createElement("tr");

            fila.innerHTML = `
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${escapar(producto.nombre)}
                    </h6>
                </td>
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${producto.cantidad} ${escapar(producto.unidad)}
                    </h6>
                </td>
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${formatoCOP(producto.costoUnitario)}
                    </h6>
                </td>
                <td>
                    <h6 class="textSecondary fw-semibold">
                        ${formatoCOP(producto.valorTotal)}
                    </h6>
                </td>`;

            tablaMensual.appendChild(fila);
        });

        if (!inventarioMensualActual.length) {
            tablaMensual.innerHTML = `
                <tr>
                    <td colspan="4"
                        class="text-center textSecondary fw-semibold">
                        No hay inventario registrado para este mes.
                    </td>
                </tr>`;
        }

        totalMensual.textContent = formatoCOP(
            totalInventarioActual
        );
    }

    selectMes.addEventListener(
        "change",
        mostrarInventarioMensual
    );

    /* ---------- Exportar PDF ---------- */

    btnDescargar.addEventListener("click", () => {
        const mes = selectMes.value;

        if (!mes) {
            alert("Selecciona un mes para descargar el inventario.");
            return;
        }

        if (!inventarioMensualActual.length) {
            alert("No hay productos para generar el PDF.");
            return;
        }

        if (!window.jspdf?.jsPDF) {
            alert(
                "No se pudo cargar jsPDF. Verifica tu conexión o la librería."
            );
            return;
        }

        const { jsPDF } = window.jspdf;
        const documento = new jsPDF();

        if (typeof documento.autoTable !== "function") {
            alert(
                "No se pudo cargar el complemento jsPDF-AutoTable."
            );
            return;
        }

        const [anio, mesNumero] = mes.split("-");

        const fechaLimite = new Date(
            Number(anio),
            Number(mesNumero),
            0
        );

        const diaFinal = String(
            fechaLimite.getDate()
        ).padStart(2, "0");

        const fechaCorte =
            `${diaFinal}/${mesNumero}/${anio}`;

        const nombreMes = new Date(
            Number(anio),
            Number(mesNumero) - 1,
            1
        ).toLocaleDateString("es-CO", {
            month: "long",
            year: "numeric"
        });

        documento.setFontSize(16);
        documento.text("INVENTARIO MENSUAL", 14, 20);

        documento.setFontSize(11);
        documento.text(`Periodo: ${nombreMes}`, 14, 30);
        documento.text(`Existencias al: ${fechaCorte}`, 14, 37);
        documento.text(
            "Valor calculado con costo de compra unitario",
            14,
            44
        );

        const filas = inventarioMensualActual.map(p => [
            p.nombre,
            `${p.cantidad} ${p.unidad}`,
            formatoCOP(p.costoUnitario),
            formatoCOP(p.valorTotal)
        ]);

        documento.autoTable({
            startY: 50,
            head: [[
                "Producto",
                "Cantidad",
                "Costo unitario",
                "Valor total"
            ]],
            body: filas,
            foot: [[
                "Valor total del inventario",
                "",
                "",
                formatoCOP(totalInventarioActual)
            ]],
            theme: "grid",
            styles: {
                fontSize: 9,
                cellPadding: 3
            },
            headStyles: {
                fillColor: [70, 70, 70]
            },
            footStyles: {
                fontStyle: "bold"
            }
        });

        documento.save(`Inventario_${mes}.pdf`);
    });

    /* ---------- Actualizar todos los apartados ---------- */

    function actualizarTodo() {
        cargarInventario();
        filtrarMovimientos();
        cargarMeses(false);
    }

    /* ---------- Inicialización ---------- */

    cargarUnidades();
    cargarProductos();

    inputFecha.value = fechaLocal();

    cargarInventario();
    mostrarMovimientos();
    cargarMeses(true);

    window.actualizarInventarioMensual = () => cargarMeses(false);
});
