
document.addEventListener("DOMContentLoaded", function () {

    // =====================================================
    // 1. ELEMENTOS Y VALIDACIÓN INICIAL
    // =====================================================

    const buscarCliente = document.getElementById("buscarCliente");
    const tablaClientes = document.getElementById("tablaClientes");

    const formularioEditar = document.getElementById("formActualizarCliente");
    const modalEditarElemento = document.getElementById("modalActualizarCliente");

    const formularioAgregar = document.getElementById("formAddCliente");
    const modalAgregarElemento = document.getElementById("modalAddCliente");

    const selectorAnio = document.getElementById("anioEstClientes");
    const encabezadoEstadisticas = document.getElementById("encabezadoEstClientes");
    const tablaEstadisticas = document.getElementById("tablaEstClientes");
    const contenedorGrafico = document.getElementById("estClientes");

    if (typeof CLIENTS === "undefined") {
        console.error("No se encontró el arreglo CLIENTS.");
        return;
    }

    const modalEditar = modalEditarElemento
        ? bootstrap.Modal.getOrCreateInstance(modalEditarElemento)
        : null;

    const modalAgregar = modalAgregarElemento
        ? bootstrap.Modal.getOrCreateInstance(modalAgregarElemento)
        : null;

    const meses = [
        "Enero", "Febrero", "Marzo", "Abril",
        "Mayo", "Junio", "Julio", "Agosto",
        "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    let graficoClientes = null;

    // =====================================================
    // 2. FUNCIONES GENERALES
    // =====================================================

    function obtenerClientePorId(id) {
        return CLIENTS.find(cliente =>
            String(cliente.id) === String(id)
        );
    }

    function obtenerSiguienteId() {
        if (CLIENTS.length === 0) return 1;

        return Math.max(
            ...CLIENTS.map(cliente => Number(cliente.id) || 0)
        ) + 1;
    }

    function obtenerTextoBusqueda() {
        return buscarCliente
            ? buscarCliente.value.trim().toLowerCase()
            : "";
    }

    function filtrarClientes() {
        const texto = obtenerTextoBusqueda();

        return CLIENTS.filter(cliente => {
            const nombre = String(cliente.name_ctl || "").toLowerCase();
            const celular = String(cliente.phone || "").toLowerCase();
            const direccion = String(cliente.address_ctl || "").toLowerCase();

            return (
                nombre.includes(texto) ||
                celular.includes(texto) ||
                direccion.includes(texto)
            );
        });
    }

    function validarCampos(nombre, celular, direccion) {
        if (!nombre || !celular || !direccion) {
            alert("Completa todos los campos del cliente.");
            return false;
        }

        const numeroLimpio = celular.replace(/\D/g, "");

        if (numeroLimpio.length !== 10) {
            alert("El número celular debe contener 10 dígitos.");
            return false;
        }

        return true;
    }

    function celularDuplicado(celular, idExcluir = null) {
        const numeroLimpio = celular.replace(/\D/g, "");

        return CLIENTS.some(cliente => {
            if (idExcluir !== null &&
                String(cliente.id) === String(idExcluir)) {
                return false;
            }

            const celularExistente = String(cliente.phone || "")
                .replace(/\D/g, "");

            return celularExistente === numeroLimpio;
        });
    }

    // =====================================================
    // 3. CONSULTAR Y MOSTRAR CLIENTES
    // =====================================================

    function mostrarClientes(clientes = filtrarClientes()) {

        if (!tablaClientes) return;

        tablaClientes.innerHTML = "";

        if (clientes.length === 0) {
            const fila = document.createElement("tr");
            const celda = document.createElement("td");

            celda.colSpan = 5;
            celda.className = "text-center textSecondary";
            celda.textContent = "No se encontraron clientes.";

            fila.appendChild(celda);
            tablaClientes.appendChild(fila);
            return;
        }

        clientes.forEach(cliente => {

            const fila = document.createElement("tr");

            const estado = cliente.status_ctl === "AC"
                ? "Activo"
                : "Inactivo";

            const datos = [
                cliente.name_ctl || "",
                cliente.phone || "",
                cliente.address_ctl || "",
                estado
            ];

            datos.forEach((dato, indice) => {
                const celda = document.createElement("td");
                const texto = document.createElement("h6");

                texto.className = "textSecondary fw-semibold";
                texto.textContent = dato;

                celda.appendChild(texto);
                fila.appendChild(celda);
            });

            const celdaAcciones = document.createElement("td");
            const enlaceEditar = document.createElement("a");

            enlaceEditar.href = "#";
            enlaceEditar.className = "editarCliente";
            enlaceEditar.dataset.id = cliente.id;
            enlaceEditar.title = "Actualizar cliente";
            enlaceEditar.setAttribute("aria-label", "Actualizar cliente");

            const icono = document.createElement("i");
            icono.className = "bi bi-pencil-square";

            enlaceEditar.appendChild(icono);
            celdaAcciones.appendChild(enlaceEditar);
            fila.appendChild(celdaAcciones);

            tablaClientes.appendChild(fila);
        });
    }

    if (buscarCliente && tablaClientes) {
        buscarCliente.addEventListener("input", function () {
            mostrarClientes();
        });

        mostrarClientes();
    }

    // =====================================================
    // 4. CARGAR CLIENTE EN EL MODAL DE EDICIÓN
    // =====================================================

    if (tablaClientes && modalEditar) {

        tablaClientes.addEventListener("click", function (evento) {

            const botonEditar = evento.target.closest(".editarCliente");

            if (!botonEditar) return;

            evento.preventDefault();

            const cliente = obtenerClientePorId(botonEditar.dataset.id);

            if (!cliente) {
                alert("No se encontró el cliente seleccionado.");
                return;
            }

            document.getElementById("idClienteEditar").value = cliente.id;
            document.getElementById("nombreClienteEditar").value =
                cliente.name_ctl || "";
            document.getElementById("celularClienteEditar").value =
                cliente.phone || "";
            document.getElementById("direccionClienteEditar").value =
                cliente.address_ctl || "";
            document.getElementById("estadoClienteEditar").value =
                cliente.status_ctl || "AC";

            modalEditar.show();
        });
    }

    // =====================================================
    // 5. ACTUALIZAR CLIENTE
    // =====================================================

    if (formularioEditar) {

        formularioEditar.addEventListener("submit", function (evento) {

            evento.preventDefault();

            const id = document.getElementById("idClienteEditar").value;
            const nombre = document.getElementById("nombreClienteEditar").value.trim();
            const celular = document.getElementById("celularClienteEditar").value.trim();
            const direccion = document.getElementById("direccionClienteEditar").value.trim();
            const estado = document.getElementById("estadoClienteEditar").value;

            if (!validarCampos(nombre, celular, direccion)) return;

            const cliente = obtenerClientePorId(id);

            if (!cliente) {
                alert("No se encontró el cliente que deseas actualizar.");
                return;
            }

            if (celularDuplicado(celular, id)) {
                alert("Ya existe otro cliente registrado con ese número celular.");
                return;
            }

            cliente.name_ctl = nombre;
            cliente.phone = celular.replace(/\D/g, "");
            cliente.address_ctl = direccion;
            cliente.status_ctl = estado;

            mostrarClientes();

            modalEditar.hide();

            alert("Los datos del cliente se actualizaron correctamente.");
        });
    }

    // =====================================================
    // 6. AGREGAR NUEVO CLIENTE
    // =====================================================

    if (formularioAgregar) {

        formularioAgregar.addEventListener("submit", function (evento) {

            evento.preventDefault();

            const campoNombre = document.getElementById("nombreNuevoCliente");
            const campoCelular = document.getElementById("celularNuevoCliente");
            const campoDireccion = document.getElementById("direccionNuevoCliente");

            if (!campoNombre || !campoCelular || !campoDireccion) {
                console.error("No se encontraron los campos para agregar clientes.");
                return;
            }

            const nombre = campoNombre.value.trim();
            const celular = campoCelular.value.trim();
            const direccion = campoDireccion.value.trim();

            if (!validarCampos(nombre, celular, direccion)) return;

            if (celularDuplicado(celular)) {
                alert("Ya existe un cliente registrado con ese número celular.");
                return;
            }

            const nuevoCliente = {
                id: obtenerSiguienteId(),
                name_ctl: nombre,
                phone: celular.replace(/\D/g, ""),
                address_ctl: direccion,
                status_ctl: "AC"
            };

            CLIENTS.push(nuevoCliente);

            // Limpiar búsqueda para que el nuevo cliente sea visible.
            if (buscarCliente) {
                buscarCliente.value = "";
            }

            mostrarClientes();

            formularioAgregar.reset();

            if (modalAgregar) {
                modalAgregar.hide();
            }

            alert("El cliente se agregó correctamente.");
        });
    }

    // =====================================================
    // 7. OBTENER AÑOS REGISTRADOS EN LOS PEDIDOS
    // =====================================================

    function obtenerAnioPedido(fecha) {
        if (!fecha) return null;

        const coincidencia = String(fecha).match(/^(\d{4})-(\d{1,2})/);

        return coincidencia ? Number(coincidencia[1]) : null;
    }

    function obtenerMesPedido(fecha) {
        if (!fecha) return null;

        const coincidencia = String(fecha).match(/^\d{4}-(\d{1,2})/);

        if (!coincidencia) return null;

        const mes = Number(coincidencia[1]) - 1;

        return mes >= 0 && mes <= 11 ? mes : null;
    }

    function cargarAnios() {

        if (!selectorAnio) return;

        if (typeof T_ORDERS === "undefined") {
            console.error("No se encontró T_ORDERS.");
            return;
        }

        const anios = [...new Set(
            T_ORDERS
                .map(pedido => obtenerAnioPedido(pedido.date_ord))
                .filter(anio => anio !== null)
        )].sort((a, b) => b - a);

        selectorAnio.innerHTML = "";

        if (anios.length === 0) {
            const opcion = document.createElement("option");
            opcion.value = "";
            opcion.textContent = "No hay años registrados";

            selectorAnio.appendChild(opcion);
            mostrarEstadisticas();
            return;
        }

        anios.forEach(anio => {
            const opcion = document.createElement("option");

            opcion.value = anio;
            opcion.textContent = anio;

            selectorAnio.appendChild(opcion);
        });

        selectorAnio.value = anios[0];
        mostrarEstadisticas();
    }

    // =====================================================
    // 8. CALCULAR REFERENCIAS COMPRADAS POR CLIENTE Y MES
    // =====================================================

    function obtenerEstadisticas(anioSeleccionado) {

        const estadisticas = {};

        CLIENTS.forEach(cliente => {
            estadisticas[cliente.id] = Array(12).fill(0);
        });

        if (
            typeof T_ORDERS === "undefined" ||
            typeof DETAILS === "undefined"
        ) {
            console.error("No se encontraron T_ORDERS o DETAILS.");
            return estadisticas;
        }

        T_ORDERS.forEach(pedido => {

            const anio = obtenerAnioPedido(pedido.date_ord);
            const mes = obtenerMesPedido(pedido.date_ord);

            if (
                anio !== Number(anioSeleccionado) ||
                mes === null
            ) {
                return;
            }

            const clienteId = pedido.id_cliente;

            if (!Object.prototype.hasOwnProperty.call(
                estadisticas,
                clienteId
            )) {
                return;
            }

            DETAILS.forEach(detalle => {

                if (String(detalle.id_order) !== String(pedido.id)) {
                    return;
                }

                const cantidad = Number(detalle.lot) || 0;

                if (cantidad > 0) {
                    estadisticas[clienteId][mes] += cantidad;
                }
            });
        });

        return estadisticas;
    }

    // =====================================================
    // 9. MOSTRAR TABLA Y GRÁFICA DE ESTADÍSTICAS
    // =====================================================

    function mostrarEstadisticas() {

        if (
            !selectorAnio ||
            !encabezadoEstadisticas ||
            !tablaEstadisticas ||
            !contenedorGrafico
        ) {
            return;
        }

        const anio = selectorAnio.value;

        encabezadoEstadisticas.innerHTML = "";
        tablaEstadisticas.innerHTML = "";
        contenedorGrafico.innerHTML = "";

        if (graficoClientes) {
            graficoClientes.destroy();
            graficoClientes = null;
        }

        if (!anio) {
            contenedorGrafico.textContent =
                "No hay pedidos registrados para consultar estadísticas.";
            return;
        }

        const estadisticas = obtenerEstadisticas(anio);

        // Meses que tienen al menos una referencia comprada.
        const mesesConDatos = meses
            .map((nombre, indice) => ({
                nombre,
                indice
            }))
            .filter(mes =>
                CLIENTS.some(cliente =>
                    estadisticas[cliente.id][mes.indice] > 0
                )
            );

        // ---------------------------------------------
        // ENCABEZADO
        // ---------------------------------------------

        const filaEncabezado = document.createElement("tr");

        const thMes = document.createElement("th");
        thMes.textContent = "Mes";
        filaEncabezado.appendChild(thMes);

        CLIENTS.forEach(cliente => {
            const th = document.createElement("th");
            th.textContent = cliente.name_ctl;
            filaEncabezado.appendChild(th);
        });

        encabezadoEstadisticas.appendChild(filaEncabezado);

        // ---------------------------------------------
        // CUERPO DE LA TABLA
        // ---------------------------------------------

        if (mesesConDatos.length === 0) {

            const fila = document.createElement("tr");
            const celda = document.createElement("td");

            celda.colSpan = CLIENTS.length + 1;
            celda.className = "text-center textSecondary";
            celda.textContent = `No hay referencias compradas registradas en ${anio}.`;

            fila.appendChild(celda);
            tablaEstadisticas.appendChild(fila);

            contenedorGrafico.textContent =
                `No hay referencias compradas registradas en ${anio}.`;

            return;
        }

        mesesConDatos.forEach(mes => {

            const fila = document.createElement("tr");

            const celdaMes = document.createElement("td");
            celdaMes.textContent = mes.nombre;
            fila.appendChild(celdaMes);

            CLIENTS.forEach(cliente => {

                const celda = document.createElement("td");
                const texto = document.createElement("h6");

                texto.className = "textSecondary fw-semibold";
                texto.textContent =
                    estadisticas[cliente.id][mes.indice];

                celda.appendChild(texto);
                fila.appendChild(celda);
            });

            tablaEstadisticas.appendChild(fila);
        });

        // ---------------------------------------------
        // GRÁFICA
        // ---------------------------------------------

        if (typeof ApexCharts === "undefined") {
            contenedorGrafico.textContent =
                "No se pudo cargar ApexCharts para mostrar la gráfica.";
            console.error("ApexCharts no está disponible.");
            return;
        }

        const series = CLIENTS.map(cliente => ({
            name: cliente.name_ctl,
            data: mesesConDatos.map(mes =>
                estadisticas[cliente.id][mes.indice]
            )
        }));

        const opciones = {

            series: series,

            chart: {
                type: "bar",
                height: 400,
                stacked: true,
                toolbar: {
                    show: true
                }
            },

            plotOptions: {
                bar: {
                    horizontal: true,
                    dataLabels: {
                        total: {
                            enabled: true,
                            style: {
                                fontSize: "13px",
                                fontWeight: 900
                            }
                        }
                    }
                }
            },

            dataLabels: {
                enabled: false
            },

            stroke: {
                width: 1,
                colors: ["#fff"]
            },

            title: {
                text: `Referencias compradas por cliente - ${anio}`
            },

            xaxis: {
                categories: mesesConDatos.map(mes => mes.nombre),
                title: {
                    text: "Cantidad de referencias compradas"
                }
            },

            legend: {
                position: "top",
                horizontalAlign: "left"
            },

            fill: {
                opacity: 1
            },

            noData: {
                text: "No hay datos disponibles"
            }
        };

        graficoClientes = new ApexCharts(
            contenedorGrafico,
            opciones
        );

        graficoClientes.render();
    }

    // =====================================================
    // 10. EVENTO DEL SELECTOR DE AÑO
    // =====================================================

    if (selectorAnio) {
        selectorAnio.addEventListener("change", mostrarEstadisticas);
        cargarAnios();
    }

});
