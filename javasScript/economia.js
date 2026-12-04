/* =========================================================
   ECONOMÍA
   Modelo actualizado:
   CONCEPT_DETAILS:
   id_concept, name_concept, type_concept,
   description, status_concept

   ACCOUNTINGS:
   id_accounting, id_concept, id_user,
   date_accounting, amount, description
========================================================= */


/* =========================================================
   1. PANEL DE MOVIMIENTOS
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* ELEMENTOS HTML */

    const totalIngresosMes = document.getElementById("totalIngresosMes");
    const totalGastosMes = document.getElementById("totalGastosMes");
    const balanceMes = document.getElementById("balanceMes");

    const tablaMovimientosEconomia = document.getElementById(
        "tablaMovimientosEconomia"
    );

    const mesMovimientosEconomia = document.getElementById(
        "mesMovimientosEconomia"
    );

    const btnBuscarMovimientosEconomia = document.getElementById(
        "btnBuscarMovimientosEconomia"
    );


    /* VALIDAR ELEMENTOS Y DATOS */

    if (
        !totalIngresosMes ||
        !totalGastosMes ||
        !tablaMovimientosEconomia ||
        !Array.isArray(ACCOUNTINGS) ||
        !Array.isArray(CONCEPT_DETAILS)
    ) {
        console.error("No se encontraron los elementos o datos del módulo Economía.");
        return;
    }


    /* FORMATO DE MONEDA */

    function formatoCOPEconomia(valor) {

        return new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0
        }).format(Number(valor) || 0);

    }


    /* FORMATO DE FECHA */

    function formatoFechaEconomia(fecha) {

        if (!fecha) return "Sin fecha";

        const [anio, mes, dia] = fecha.split("-");

        return `${dia}-${mes}-${anio}`;

    }


    /* OBTENER CONCEPTO DEL MOVIMIENTO */

    function obtenerConceptoEconomia(idConcepto) {

        return CONCEPT_DETAILS.find(concepto =>
            Number(concepto.id_concept) === Number(idConcepto)
        );

    }


    /* OBTENER ÚLTIMO MES REGISTRADO */

    function obtenerUltimoMesRegistrado() {

        if (ACCOUNTINGS.length === 0) {
            return null;
        }

        const fechas = ACCOUNTINGS
            .map(movimiento => movimiento.date_accounting)
            .filter(Boolean)
            .sort();

        return fechas.length > 0
            ? fechas[fechas.length - 1].substring(0, 7)
            : null;

    }


    /* OBTENER MOVIMIENTOS DEL MES */

    function obtenerMovimientosDelMes(mes) {

        return ACCOUNTINGS.filter(movimiento =>
            movimiento.date_accounting &&
            movimiento.date_accounting.substring(0, 7) === mes
        );

    }


    /* CALCULAR INGRESOS DEL MES */

    function calcularIngresosMes(movimientos) {

        return movimientos.reduce((total, movimiento) => {

            const concepto = obtenerConceptoEconomia(
                movimiento.id_concept
            );

            if (concepto?.type_concept === "IN") {
                return total + (Number(movimiento.amount) || 0);
            }

            return total;

        }, 0);

    }


    /* CALCULAR GASTOS DEL MES */

    function calcularGastosMes(movimientos) {

        return movimientos.reduce((total, movimiento) => {

            const concepto = obtenerConceptoEconomia(
                movimiento.id_concept
            );

            if (concepto?.type_concept === "OUT") {
                return total + (Number(movimiento.amount) || 0);
            }

            return total;

        }, 0);

    }


    /* MOSTRAR TARJETAS */

    function mostrarResumenEconomico(movimientos) {

        const ingresos = calcularIngresosMes(movimientos);
        const gastos = calcularGastosMes(movimientos);
        const balance = ingresos - gastos;

        totalIngresosMes.textContent = formatoCOPEconomia(ingresos);
        totalGastosMes.textContent = formatoCOPEconomia(gastos);

        if (balanceMes) {
            balanceMes.textContent = formatoCOPEconomia(balance);
        }

    }


    /* CREAR CELDA DE TABLA */

    function crearCeldaMovimiento(texto, clase = "textSecondary fw-semibold") {

        const celda = document.createElement("td");
        const contenido = document.createElement("h6");

        contenido.className = clase;
        contenido.textContent = texto;

        celda.appendChild(contenido);

        return celda;

    }


    /* MOSTRAR TABLA DE MOVIMIENTOS */

    function mostrarTablaEconomia(movimientos) {

        tablaMovimientosEconomia.innerHTML = "";

        if (movimientos.length === 0) {

            const fila = document.createElement("tr");
            const celda = document.createElement("td");

            celda.colSpan = 5;
            celda.className = "text-center textSecondary fw-semibold";
            celda.textContent = "No hay movimientos registrados para este mes.";

            fila.appendChild(celda);
            tablaMovimientosEconomia.appendChild(fila);

            return;

        }


        // Ordenar del más reciente al más antiguo.

        const movimientosOrdenados = [...movimientos].sort((a, b) =>
            b.date_accounting.localeCompare(a.date_accounting)
        );


        movimientosOrdenados.forEach(movimiento => {

            const concepto = obtenerConceptoEconomia(
                movimiento.id_concept
            );

            const tipoConcepto = concepto?.type_concept;

            const esEntrada = tipoConcepto === "IN";

            const tipo = esEntrada ? "Entrada" : "Salida";

            const claseTipo = esEntrada
                ? "text-success fw-semibold"
                : "text-danger fw-semibold";

            const nombreConcepto = concepto
                ? concepto.name_concept
                : "Concepto no encontrado";

            const descripcion = movimiento.description ||
                concepto?.description ||
                "Sin descripción";

            const valor = Number(movimiento.amount) || 0;

            const fila = document.createElement("tr");

            fila.append(
                crearCeldaMovimiento(
                    formatoFechaEconomia(movimiento.date_accounting)
                ),
                crearCeldaMovimiento(nombreConcepto),
                crearCeldaMovimiento(descripcion),
                crearCeldaMovimiento(tipo, claseTipo),
                crearCeldaMovimiento(formatoCOPEconomia(valor))
            );

            tablaMovimientosEconomia.appendChild(fila);

        });

    }


    /* CARGAR MOVIMIENTOS ECONÓMICOS */

    function cargarMovimientosEconomia() {

        let mesSeleccionado = mesMovimientosEconomia?.value;

        // Si el selector está vacío, usar el último mes registrado.

        if (!mesSeleccionado) {

            mesSeleccionado = obtenerUltimoMesRegistrado();

            // Si todavía no existen movimientos, usar el mes actual.

            if (!mesSeleccionado) {

                const hoy = new Date();

                mesSeleccionado = [
                    hoy.getFullYear(),
                    String(hoy.getMonth() + 1).padStart(2, "0")
                ].join("-");

            }

            if (mesMovimientosEconomia) {
                mesMovimientosEconomia.value = mesSeleccionado;
            }

        }


        const movimientos = obtenerMovimientosDelMes(mesSeleccionado);

        mostrarResumenEconomico(movimientos);

        mostrarTablaEconomia(movimientos);

    }


    /* EVENTOS */

    if (btnBuscarMovimientosEconomia) {

        btnBuscarMovimientosEconomia.addEventListener(
            "click",
            cargarMovimientosEconomia
        );

    }


    /* INICIALIZAR */

    cargarMovimientosEconomia();


    /* FUNCIÓN GLOBAL PARA ACTUALIZAR */

    window.actualizarMovimientosEconomia = function (mes = null) {

        if (mes && mesMovimientosEconomia) {
            mesMovimientosEconomia.value = mes;
        }

        cargarMovimientosEconomia();

    };

});



/* =========================================================
   2. REGISTRO DE MOVIMIENTOS
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* ELEMENTOS HTML */

    const formMovimientoEconomico = document.getElementById(
        "formNuevoMovimientoEconomico"
    );

    const conceptoMovimiento = document.getElementById(
        "conceptoMovimientoEconomico"
    );

    const fechaMovimiento = document.getElementById(
        "fechaMovimientoEconomico"
    );

    const valorMovimiento = document.getElementById(
        "valorMovimientoEconomico"
    );

    const descripcionMovimiento = document.getElementById(
        "descripcionMovimientoEconomico"
    );

    const modalMovimiento = document.getElementById(
        "modalAddReMovEc"
    );


    /* VALIDAR ELEMENTOS */

    if (
        !formMovimientoEconomico ||
        !conceptoMovimiento ||
        !fechaMovimiento ||
        !valorMovimiento ||
        !modalMovimiento
    ) {
        console.error("No se encontraron los elementos del formulario de movimientos.");
        return;
    }


    /* OBTENER TIPO DE MOVIMIENTO */

    function obtenerTipoMovimiento() {

        const seleccionado = document.querySelector(
            'input[name="tipoMovimientoEconomico"]:checked'
        );

        return seleccionado ? seleccionado.value : "IN";

    }


    /* CARGAR CONCEPTOS SEGÚN EL TIPO */

    function cargarConceptosMovimiento() {

        const tipo = obtenerTipoMovimiento();

        conceptoMovimiento.innerHTML = "";

        const opcionInicial = document.createElement("option");

        opcionInicial.value = "";
        opcionInicial.textContent = "Seleccionar concepto";

        conceptoMovimiento.appendChild(opcionInicial);


        // Solo mostrar conceptos activos del tipo seleccionado.

        const conceptos = CONCEPT_DETAILS.filter(concepto =>
            concepto.type_concept === tipo &&
            (concepto.status_concept ?? "AC") === "AC"
        );


        conceptos.forEach(concepto => {

            const opcion = document.createElement("option");

            opcion.value = concepto.id_concept;
            opcion.textContent = concepto.name_concept;

            conceptoMovimiento.appendChild(opcion);

        });

    }


    /* ESTABLECER FECHA ACTUAL */

    function establecerFechaActual() {

        const hoy = new Date();

        const fechaLocal = new Date(
            hoy.getTime() - hoy.getTimezoneOffset() * 60000
        )
            .toISOString()
            .split("T")[0];

        fechaMovimiento.value = fechaLocal;

    }


    /* GENERAR IDENTIFICADOR */

    function generarIdMovimiento() {

        if (ACCOUNTINGS.length === 0) {
            return 1;
        }

        return Math.max(
            ...ACCOUNTINGS.map(movimiento =>
                Number(movimiento.id_accounting) || 0
            )
        ) + 1;

    }


    /* REGISTRAR MOVIMIENTO */

    function registrarMovimientoEconomico(e) {

        e.preventDefault();

        const tipo = obtenerTipoMovimiento();

        const idConcepto = Number(conceptoMovimiento.value);

        const fecha = fechaMovimiento.value;

        const valor = Number(valorMovimiento.value);

        const descripcion = descripcionMovimiento
            ? descripcionMovimiento.value.trim()
            : "";


        /* VALIDAR CONCEPTO */

        const concepto = CONCEPT_DETAILS.find(detalle =>
            Number(detalle.id_concept) === idConcepto &&
            detalle.type_concept === tipo &&
            (detalle.status_concept ?? "AC") === "AC"
        );

        if (!concepto) {

            alert("Selecciona un concepto válido y activo.");

            return;

        }


        /* VALIDAR FECHA */

        if (
            !fecha ||
            !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
            Number.isNaN(Date.parse(`${fecha}T00:00:00`))
        ) {

            alert("Selecciona una fecha válida.");

            return;

        }


        /* VALIDAR VALOR */

        if (!Number.isFinite(valor) || valor <= 0) {

            alert("El valor debe ser mayor que cero.");

            return;

        }


        /* VALIDAR DESCRIPCIÓN */

        if (descripcion.length > 250) {

            alert("La descripción no puede superar los 250 caracteres.");

            return;

        }


        /* CREAR REGISTRO */

        const nuevoMovimiento = {

            id_accounting: generarIdMovimiento(),

            id_concept: idConcepto,

            id_user: USERS?.[0]?.id ?? 1,

            date_accounting: fecha,

            amount: valor,

            description: descripcion

        };


        /* GUARDAR EN EL ARREGLO */

        ACCOUNTINGS.push(nuevoMovimiento);


        /* ACTUALIZAR TABLA Y TARJETAS */

        if (typeof window.actualizarMovimientosEconomia === "function") {

            window.actualizarMovimientosEconomia(fecha.substring(0, 7));

        }

        if (typeof window.actualizarEstadisticasEconomia === "function") {

            window.actualizarEstadisticasEconomia();

        }


        /* LIMPIAR FORMULARIO */

        formMovimientoEconomico.reset();

        const radioEntrada = document.getElementById("ReMovEntrada");

        if (radioEntrada) {
            radioEntrada.checked = true;
        }

        cargarConceptosMovimiento();

        establecerFechaActual();


        /* CERRAR MODAL */

        const instanciaModal = bootstrap.Modal.getInstance(modalMovimiento);

        if (instanciaModal) {
            instanciaModal.hide();
        }


        alert("Movimiento registrado correctamente.");

    }


    /* EVENTOS */

    document
        .querySelectorAll('input[name="tipoMovimientoEconomico"]')
        .forEach(radio => {

            radio.addEventListener(
                "change",
                cargarConceptosMovimiento
            );

        });


    formMovimientoEconomico.addEventListener(
        "submit",
        registrarMovimientoEconomico
    );


    /* INICIALIZAR */

    cargarConceptosMovimiento();

    establecerFechaActual();

});



/* =========================================================
   3. ESTADÍSTICAS
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* ELEMENTOS HTML */

    const selectAnio = document.getElementById("anioEstadisticasEc");

    const btnBuscar = document.getElementById("btnBuscarEstadisticasEc");

    const tablaEstadisticas = document.getElementById("tablaEstadisticasEc");

    const contenedorGrafico = document.querySelector("#estEco");

    const totalIngresosAnio = document.getElementById("totalIngresosAnio");

    const totalGastosAnio = document.getElementById("totalGastosAnio");

    const balanceAnio = document.getElementById("balanceAnio");


    /* VALIDAR ELEMENTOS */

    if (
        !selectAnio ||
        !btnBuscar ||
        !tablaEstadisticas ||
        !contenedorGrafico
    ) {
        console.error("No se encontraron los elementos de estadísticas de Economía.");
        return;
    }


    /* VARIABLES */

    let graficoEconomia = null;

    const meses = [
        "Ene", "Feb", "Mar", "Abr",
        "May", "Jun", "Jul", "Ago",
        "Sep", "Oct", "Nov", "Dic"
    ];


    /* FORMATO DE MONEDA */

    function formatoCOPEstadisticas(valor) {

        return new Intl.NumberFormat("es-CO", {
            style: "currency",
            currency: "COP",
            maximumFractionDigits: 0
        }).format(Number(valor) || 0);

    }


    /* OBTENER CONCEPTO */

    function obtenerConcepto(idConcepto) {

        return CONCEPT_DETAILS.find(concepto =>
            Number(concepto.id_concept) === Number(idConcepto)
        );

    }


    /* CARGAR AÑOS DISPONIBLES */

    function cargarAnios() {

        const anioAnterior = selectAnio.value;

        selectAnio.innerHTML = "";

        if (ACCOUNTINGS.length === 0) {

            const opcion = document.createElement("option");

            opcion.value = "";
            opcion.textContent = "Sin registros";

            selectAnio.appendChild(opcion);

            return;

        }


        const anios = [
            ...new Set(
                ACCOUNTINGS
                    .filter(movimiento => movimiento.date_accounting)
                    .map(movimiento =>
                        movimiento.date_accounting.substring(0, 4)
                    )
            )
        ].sort((a, b) => Number(b) - Number(a));


        anios.forEach(anio => {

            const opcion = document.createElement("option");

            opcion.value = anio;
            opcion.textContent = anio;

            selectAnio.appendChild(opcion);

        });


        // Mantener el año seleccionado si sigue existiendo.

        if (anios.includes(anioAnterior)) {

            selectAnio.value = anioAnterior;

        } else {

            selectAnio.value = anios[0];

        }

    }


    /* OBTENER MOVIMIENTOS DEL AÑO */

    function obtenerMovimientosAnio(anio) {

        return ACCOUNTINGS.filter(movimiento =>
            movimiento.date_accounting &&
            movimiento.date_accounting.substring(0, 4) === anio
        );

    }


    /* AGRUPAR TOTALES POR CONCEPTO */

    function calcularTotalesConceptos(movimientos) {

        const agrupados = {};

        movimientos.forEach(movimiento => {

            const concepto = obtenerConcepto(movimiento.id_concept);

            if (!concepto) return;

            const id = movimiento.id_concept;

            if (!agrupados[id]) {

                agrupados[id] = {

                    nombre: concepto.name_concept,

                    tipo: concepto.type_concept,

                    total: 0

                };

            }

            agrupados[id].total += Number(movimiento.amount) || 0;

        });

        return Object.values(agrupados);

    }


    /* MOSTRAR TABLA */

    function mostrarTablaEstadisticas(movimientos) {

        tablaEstadisticas.innerHTML = "";

        const totales = calcularTotalesConceptos(movimientos);


        if (totales.length === 0) {

            const fila = document.createElement("tr");

            const celda = document.createElement("td");

            celda.colSpan = 3;
            celda.className = "text-center textSecondary fw-semibold";
            celda.textContent = "No hay movimientos registrados para este año.";

            fila.appendChild(celda);

            tablaEstadisticas.appendChild(fila);

            return;

        }


        // Ordenar por tipo y luego por nombre.

        totales.sort((a, b) => {

            if (a.tipo !== b.tipo) {
                return a.tipo.localeCompare(b.tipo);
            }

            return a.nombre.localeCompare(b.nombre);

        });


        totales.forEach(concepto => {

            const esEntrada = concepto.tipo === "IN";

            const textoTipo = esEntrada ? "Entrada" : "Salida";

            const claseTipo = esEntrada
                ? "text-success fw-semibold"
                : "text-danger fw-semibold";


            const fila = document.createElement("tr");


            const celdaNombre = document.createElement("td");
            const textoNombre = document.createElement("h6");

            textoNombre.className = "textSecondary fw-semibold";
            textoNombre.textContent = concepto.nombre;

            celdaNombre.appendChild(textoNombre);


            const celdaTipo = document.createElement("td");
            const textoTipoElemento = document.createElement("h6");

            textoTipoElemento.className = claseTipo;
            textoTipoElemento.textContent = textoTipo;

            celdaTipo.appendChild(textoTipoElemento);


            const celdaTotal = document.createElement("td");
            const textoTotal = document.createElement("h6");

            textoTotal.className = "textSecondary fw-semibold";
            textoTotal.textContent = formatoCOPEstadisticas(concepto.total);

            celdaTotal.appendChild(textoTotal);


            fila.append(
                celdaNombre,
                celdaTipo,
                celdaTotal
            );

            tablaEstadisticas.appendChild(fila);

        });

    }


    /* CALCULAR INGRESOS Y GASTOS DEL AÑO */

    function calcularResumenAnual(movimientos) {

        let ingresos = 0;
        let gastos = 0;

        movimientos.forEach(movimiento => {

            const concepto = obtenerConcepto(movimiento.id_concept);

            if (!concepto) return;

            const valor = Number(movimiento.amount) || 0;

            if (concepto.type_concept === "IN") {

                ingresos += valor;

            } else if (concepto.type_concept === "OUT") {

                gastos += valor;

            }

        });

        return {
            ingresos,
            gastos,
            balance: ingresos - gastos
        };

    }


    /* MOSTRAR RESUMEN ANUAL */

    function mostrarResumenAnual(movimientos) {

        const resumen = calcularResumenAnual(movimientos);

        if (totalIngresosAnio) {
            totalIngresosAnio.textContent =
                formatoCOPEstadisticas(resumen.ingresos);
        }

        if (totalGastosAnio) {
            totalGastosAnio.textContent =
                formatoCOPEstadisticas(resumen.gastos);
        }

        if (balanceAnio) {
            balanceAnio.textContent =
                formatoCOPEstadisticas(resumen.balance);
        }

    }


    /* CALCULAR INGRESOS Y GASTOS POR MES */

    function calcularTotalesMensuales(movimientos) {

        const ingresos = Array(12).fill(0);

        const gastos = Array(12).fill(0);


        movimientos.forEach(movimiento => {

            const mes = Number(
                movimiento.date_accounting.substring(5, 7)
            ) - 1;

            if (mes < 0 || mes > 11) return;

            const concepto = obtenerConcepto(movimiento.id_concept);

            if (!concepto) return;

            const valor = Number(movimiento.amount) || 0;

            if (concepto.type_concept === "IN") {

                ingresos[mes] += valor;

            } else if (concepto.type_concept === "OUT") {

                gastos[mes] += valor;

            }

        });


        return {
            ingresos,
            gastos
        };

    }


    /* CREAR / ACTUALIZAR GRÁFICO */

    function actualizarGrafico(movimientos) {

        if (typeof ApexCharts === "undefined") {

            console.error("ApexCharts no está disponible.");

            return;

        }


        const totales = calcularTotalesMensuales(movimientos);


        // Mostrar únicamente los meses que tienen movimientos.

        const indicesMeses = meses
            .map((mes, indice) => indice)
            .filter(indice =>
                totales.ingresos[indice] > 0 ||
                totales.gastos[indice] > 0
            );


        const categorias = indicesMeses.map(indice => meses[indice]);

        const datosIngresos = indicesMeses.map(indice =>
            totales.ingresos[indice]
        );

        const datosGastos = indicesMeses.map(indice =>
            totales.gastos[indice]
        );


        const opciones = {

            series: [
                {
                    name: "Gastos",
                    data: datosGastos
                },
                {
                    name: "Ingresos",
                    data: datosIngresos
                }
            ],

            chart: {
                type: "bar",
                height: 350,
                toolbar: {
                    show: true
                }
            },

            plotOptions: {
                bar: {
                    horizontal: false,
                    columnWidth: "55%",
                    borderRadius: 5,
                    borderRadiusApplication: "end"
                }
            },

            dataLabels: {
                enabled: false
            },

            stroke: {
                show: true,
                width: 2,
                colors: ["transparent"]
            },

            xaxis: {
                categories: categorias
            },

            yaxis: {
                title: {
                    text: "Valor en COP"
                },

                labels: {
                    formatter: function (valor) {

                        return new Intl.NumberFormat("es-CO", {
                            notation: "compact",
                            maximumFractionDigits: 1
                        }).format(valor);

                    }
                }
            },

            fill: {
                opacity: 1
            },

            tooltip: {
                y: {
                    formatter: function (valor) {
                        return formatoCOPEstadisticas(valor);
                    }
                }
            },

            noData: {
                text: "No hay datos disponibles"
            }

        };


        if (graficoEconomia) {

            graficoEconomia.updateOptions(opciones);

        } else {

            graficoEconomia = new ApexCharts(
                contenedorGrafico,
                opciones
            );

            graficoEconomia.render();

        }

    }


    /* BUSCAR ESTADÍSTICAS POR AÑO */

    function buscarEstadisticas() {

        const anio = selectAnio.value;


        if (!anio) {

            tablaEstadisticas.innerHTML = `
                <tr>
                    <td colspan="3"
                        class="text-center textSecondary fw-semibold">
                        No hay años disponibles.
                    </td>
                </tr>
            `;

            mostrarResumenAnual([]);

            actualizarGrafico([]);

            return;

        }


        const movimientos = obtenerMovimientosAnio(anio);

        mostrarTablaEstadisticas(movimientos);

        mostrarResumenAnual(movimientos);

        actualizarGrafico(movimientos);

    }


    /* EVENTOS */

    btnBuscar.addEventListener("click", buscarEstadisticas);


    /* INICIALIZAR */

    cargarAnios();

    buscarEstadisticas();


    /* ACTUALIZAR DESDE OTROS MÓDULOS */

    window.actualizarEstadisticasEconomia = function () {

        const anioActual = selectAnio.value;

        cargarAnios();


        // Mantener el año seleccionado si todavía existe.

        if (
            anioActual &&
            [...selectAnio.options].some(opcion =>
                opcion.value === anioActual
            )
        ) {

            selectAnio.value = anioActual;

        }


        buscarEstadisticas();

    };

});



/* =========================================================
   4. REGISTRO DE CONCEPTOS
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    /* ELEMENTOS HTML */

    const tablaConceptos = document.getElementById("tablaConceptos");

    const buscarConcepto = document.getElementById("buscarConcepto");

    const formAddConcepto = document.getElementById("formAddConcepto");

    const formEditConcepto = document.getElementById("formEditConcepto");

    const elementoModalAdd = document.getElementById("modalAddConcepto");

    const elementoModalEdit = document.getElementById("modalEditConcepto");


    /* VALIDAR ELEMENTOS */

    if (
        !tablaConceptos ||
        !buscarConcepto ||
        !formAddConcepto ||
        !formEditConcepto ||
        !elementoModalAdd ||
        !elementoModalEdit
    ) {

        console.error("No se encontraron los elementos HTML del registro de conceptos.");

        return;

    }


    /* MODALES BOOTSTRAP */

    const modalAddConcepto = bootstrap.Modal.getOrCreateInstance(
        elementoModalAdd
    );

    const modalEditConcepto = bootstrap.Modal.getOrCreateInstance(
        elementoModalEdit
    );


    /* FUNCIONES AUXILIARES */

    function obtenerTipoConcepto(tipo) {

        return tipo === "IN" ? "Ingreso" : "Egreso";

    }


    function obtenerEstadoConcepto(concepto) {

        return (concepto.status_concept ?? "AC") === "AC"
            ? "Activo"
            : "Inactivo";

    }


    function generarIdConcepto() {

        if (CONCEPT_DETAILS.length === 0) {
            return 1;
        }

        return Math.max(
            ...CONCEPT_DETAILS.map(concepto =>
                Number(concepto.id_concept) || 0
            )
        ) + 1;

    }


    function conceptoTieneMovimientos(idConcepto) {

        return ACCOUNTINGS.some(movimiento =>
            Number(movimiento.id_concept) === Number(idConcepto)
        );

    }


    /* CREAR CELDA DE TABLA */

    function crearCeldaConcepto(texto, clase = "textSecondary fw-semibold") {

        const celda = document.createElement("td");

        const contenido = document.createElement("h6");

        contenido.className = clase;
        contenido.textContent = texto || "—";

        celda.appendChild(contenido);

        return celda;

    }


    /* MOSTRAR CONCEPTOS EN LA TABLA */

    function mostrarConceptos(filtro = "") {

        tablaConceptos.innerHTML = "";


        const textoFiltro = filtro.trim().toLowerCase();


        const conceptosFiltrados = CONCEPT_DETAILS.filter(concepto => {

            const nombre = (concepto.name_concept || "").toLowerCase();

            const descripcion = (concepto.description || "").toLowerCase();

            return nombre.includes(textoFiltro) ||
                descripcion.includes(textoFiltro);

        });


        if (conceptosFiltrados.length === 0) {

            const fila = document.createElement("tr");

            const celda = document.createElement("td");

            celda.colSpan = 5;
            celda.className = "text-center textSecondary fw-semibold";
            celda.textContent = "No se encontraron conceptos.";

            fila.appendChild(celda);

            tablaConceptos.appendChild(fila);

            return;

        }


        conceptosFiltrados.forEach(concepto => {

            const fila = document.createElement("tr");


            // Nombre.

            const celdaNombre = crearCeldaConcepto(
                concepto.name_concept
            );


            // Descripción.

            const celdaDescripcion = crearCeldaConcepto(
                concepto.description || "Sin descripción"
            );


            // Tipo.

            const esIngreso = concepto.type_concept === "IN";

            const celdaTipo = crearCeldaConcepto(
                obtenerTipoConcepto(concepto.type_concept),
                esIngreso
                    ? "text-success fw-semibold"
                    : "text-danger fw-semibold"
            );


            // Estado.

            const celdaEstado = crearCeldaConcepto(
                obtenerEstadoConcepto(concepto)
            );


            // Acciones.

            const celdaAcciones = document.createElement("td");

            const botonEditar = document.createElement("button");

            botonEditar.type = "button";
            botonEditar.className = "btn btn-link p-1";
            botonEditar.innerHTML = '<i class="bi bi-pencil-square"></i>';
            botonEditar.title = "Actualizar concepto";

            botonEditar.addEventListener("click", function () {

                abrirEditarConcepto(concepto.id_concept);

            });

            celdaAcciones.appendChild(botonEditar);


            fila.append(
                celdaNombre,
                celdaDescripcion,
                celdaTipo,
                celdaEstado,
                celdaAcciones
            );

            tablaConceptos.appendChild(fila);

        });

    }


    /* BUSCADOR EN TIEMPO REAL */

    buscarConcepto.addEventListener("input", function () {

        mostrarConceptos(this.value);

    });


    /* AGREGAR NUEVO CONCEPTO */

    formAddConcepto.addEventListener("submit", function (e) {

        e.preventDefault();


        // Obtener datos.

        const nombre = document
            .getElementById("nombreNuevoConcepto")
            .value
            .trim();

        const tipo = document
            .getElementById("tipoNuevoConcepto")
            .value;

        const descripcion = document
            .getElementById("descripcionNuevoConcepto")
            .value
            .trim();


        // Validar datos.

        if (!nombre || !["IN", "OUT"].includes(tipo)) {

            alert("Por favor, completa correctamente el nombre y tipo del concepto.");

            return;

        }


        if (nombre.length > 100 || descripcion.length > 250) {

            alert("El nombre o la descripción superan la longitud permitida.");

            return;

        }


        // Evitar nombres duplicados dentro del mismo tipo.

        const conceptoDuplicado = CONCEPT_DETAILS.some(concepto =>

            concepto.name_concept.toLowerCase() === nombre.toLowerCase() &&
            concepto.type_concept === tipo

        );


        if (conceptoDuplicado) {

            alert("Ya existe un concepto con ese nombre y tipo.");

            return;

        }


        /* CREAR OBJETO */

        const nuevoConcepto = {

            id_concept: generarIdConcepto(),

            name_concept: nombre,

            type_concept: tipo,

            description: descripcion,

            status_concept: "AC"

        };


        /* AGREGAR AL ARREGLO */

        CONCEPT_DETAILS.push(nuevoConcepto);


        /* ACTUALIZAR TABLA */

        mostrarConceptos(buscarConcepto.value);


        /* LIMPIAR FORMULARIO */

        formAddConcepto.reset();


        /* CERRAR MODAL */

        modalAddConcepto.hide();

    });


    /* ABRIR MODAL DE ACTUALIZACIÓN */

    function abrirEditarConcepto(idConcepto) {

        const concepto = CONCEPT_DETAILS.find(item =>
            Number(item.id_concept) === Number(idConcepto)
        );


        if (!concepto) {

            alert("No se encontró el concepto seleccionado.");

            return;

        }


        // Cargar información en el formulario.

        document.getElementById("idEditConcepto").value =
            concepto.id_concept;

        document.getElementById("nombreEditConcepto").value =
            concepto.name_concept;

        document.getElementById("tipoEditConcepto").value =
            concepto.type_concept;

        document.getElementById("descripcionEditConcepto").value =
            concepto.description || "";

        document.getElementById("estadoEditConcepto").value =
            concepto.status_concept ?? "AC";


        // Si el concepto ya tiene movimientos, no permitir cambiar su tipo.

        const selectorTipo = document.getElementById("tipoEditConcepto");

        const tieneMovimientos = conceptoTieneMovimientos(
            concepto.id_concept
        );

        selectorTipo.disabled = tieneMovimientos;

        selectorTipo.title = tieneMovimientos
            ? "No se puede cambiar el tipo porque este concepto tiene movimientos registrados."
            : "";


        // Mostrar modal.

        modalEditConcepto.show();

    }


    /* ACTUALIZAR CONCEPTO */

    formEditConcepto.addEventListener("submit", function (e) {

        e.preventDefault();


        // Obtener ID.

        const id = Number(
            document.getElementById("idEditConcepto").value
        );


        // Buscar concepto.

        const concepto = CONCEPT_DETAILS.find(item =>
            Number(item.id_concept) === id
        );


        if (!concepto) {

            alert("No se encontró el concepto.");

            return;

        }


        // Obtener información actualizada.

        const nombre = document
            .getElementById("nombreEditConcepto")
            .value
            .trim();

        const selectorTipo = document.getElementById("tipoEditConcepto");

        const tipo = selectorTipo.value;

        const descripcion = document
            .getElementById("descripcionEditConcepto")
            .value
            .trim();

        const estado = document
            .getElementById("estadoEditConcepto")
            .value;


        // Validar.

        if (!nombre || !["IN", "OUT"].includes(tipo)) {

            alert("Por favor, completa correctamente el nombre y tipo del concepto.");

            return;

        }


        if (
            !["AC", "IN"].includes(estado) ||
            nombre.length > 100 ||
            descripcion.length > 250
        ) {

            alert("Verifica el estado, nombre y descripción del concepto.");

            return;

        }


        // Evitar nombres duplicados dentro del mismo tipo.

        const conceptoDuplicado = CONCEPT_DETAILS.some(item =>

            Number(item.id_concept) !== id &&
            item.name_concept.toLowerCase() === nombre.toLowerCase() &&
            item.type_concept === tipo

        );


        if (conceptoDuplicado) {

            alert("Ya existe otro concepto con ese nombre y tipo.");

            return;

        }


        // Proteger el historial de movimientos.

        if (
            conceptoTieneMovimientos(id) &&
            tipo !== concepto.type_concept
        ) {

            alert("No puedes cambiar el tipo de un concepto que ya tiene movimientos registrados.");

            return;

        }


        /* ACTUALIZAR OBJETO */

        concepto.name_concept = nombre;

        concepto.type_concept = tipo;

        concepto.description = descripcion;

        concepto.status_concept = estado;


        /* ACTUALIZAR TABLA */

        mostrarConceptos(buscarConcepto.value);


        /* ACTUALIZAR MOVIMIENTOS Y ESTADÍSTICAS */

        if (typeof window.actualizarMovimientosEconomia === "function") {

            window.actualizarMovimientosEconomia();

        }

        if (typeof window.actualizarEstadisticasEconomia === "function") {

            window.actualizarEstadisticasEconomia();

        }


        /* CERRAR MODAL */

        modalEditConcepto.hide();

    });


    /* CARGA INICIAL */

    mostrarConceptos();

});