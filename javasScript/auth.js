/*
 * auth.js
 * Autenticación, protección de páginas y cambio de contraseña.
 *
 * Requiere datosFicticios.js cargado previamente.
 */

(function () {
    "use strict";

    const CLAVE_SESION = "webAdmEmp_sesion";
    const CLAVE_CONTRASENAS = "webAdmEmp_contrasenas";

    const PAGINA_INICIO = "index.html";
    const PAGINA_PRINCIPAL = "dashboard.html";


    /* =====================================================
       USUARIOS Y CONTRASEÑAS
    ===================================================== */

    function obtenerUsuarios() {

        let contrasenasGuardadas = {};

        try {
            contrasenasGuardadas = JSON.parse(
                localStorage.getItem(CLAVE_CONTRASENAS) || "{}"
            );

        } catch (error) {
            console.error("Error al recuperar contraseñas:", error);
        }

        return USERS.map(usuario => ({
            ...usuario,
            pass: contrasenasGuardadas[usuario.id] ?? usuario.pass
        }));
    }


    /* =====================================================
       OBTENER SESIÓN
    ===================================================== */

    function obtenerSesion() {

        try {
            const sesionGuardada = localStorage.getItem(CLAVE_SESION);

            if (!sesionGuardada) {
                return null;
            }

            const sesion = JSON.parse(sesionGuardada);

            if (!sesion || !Number.isInteger(Number(sesion.id))) {
                cerrarSesion();
                return null;
            }

            const usuario = USERS.find(
                item => Number(item.id) === Number(sesion.id)
            );

            if (!usuario) {
                cerrarSesion();
                return null;
            }

            return {
                id: usuario.id,
                nombre: usuario.name_,
                usuario: usuario.name_user
            };

        } catch (error) {
            console.error("No fue posible recuperar la sesión:", error);
            cerrarSesion();
            return null;
        }
    }


    /* =====================================================
       INICIAR SESIÓN
    ===================================================== */

    function iniciarSesion(nombreUsuario, contrasena) {

        const usuario = obtenerUsuarios().find(item =>
            item.name_user === nombreUsuario &&
            item.pass === contrasena
        );

        if (!usuario) {
            return false;
        }

        const sesion = {
            id: usuario.id,
            fechaInicio: new Date().toISOString()
        };

        try {
            localStorage.setItem(
                CLAVE_SESION,
                JSON.stringify(sesion)
            );

            return true;

        } catch (error) {
            console.error("No fue posible guardar la sesión:", error);
            return false;
        }
    }


    /* =====================================================
       CAMBIAR CONTRASEÑA
    ===================================================== */

    function cambiarContrasena(actual, nueva, confirmacion) {

        const sesion = obtenerSesion();

        if (!sesion) {
            return {
                correcto: false,
                mensaje: "No hay una sesión activa."
            };
        }

        const usuario = obtenerUsuarios().find(
            item => Number(item.id) === Number(sesion.id)
        );

        if (!usuario) {
            return {
                correcto: false,
                mensaje: "No se encontró el usuario."
            };
        }

        if (usuario.pass !== actual) {
            return {
                correcto: false,
                mensaje: "La contraseña actual es incorrecta."
            };
        }

        if (nueva.length < 6) {
            return {
                correcto: false,
                mensaje: "La nueva contraseña debe tener mínimo 6 caracteres."
            };
        }

        if (nueva !== confirmacion) {
            return {
                correcto: false,
                mensaje: "Las nuevas contraseñas no coinciden."
            };
        }

        if (actual === nueva) {
            return {
                correcto: false,
                mensaje: "La nueva contraseña debe ser diferente a la actual."
            };
        }

        try {

            const contrasenasGuardadas = JSON.parse(
                localStorage.getItem(CLAVE_CONTRASENAS) || "{}"
            );

            contrasenasGuardadas[usuario.id] = nueva;

            localStorage.setItem(
                CLAVE_CONTRASENAS,
                JSON.stringify(contrasenasGuardadas)
            );

            return {
                correcto: true,
                mensaje: "La contraseña se cambió correctamente."
            };

        } catch (error) {

            console.error("Error al guardar la nueva contraseña:", error);

            return {
                correcto: false,
                mensaje: "No fue posible guardar la nueva contraseña."
            };
        }
    }


    /* =====================================================
       CERRAR SESIÓN
    ===================================================== */

    function cerrarSesion() {

        try {
            localStorage.removeItem(CLAVE_SESION);

        } catch (error) {
            console.error("No fue posible cerrar la sesión:", error);
        }

        const paginaActual = window.location.pathname
            .split("/")
            .pop()
            .toLowerCase();

        if (paginaActual !== PAGINA_INICIO) {
            window.location.replace(PAGINA_INICIO);
        }
    }


    /* =====================================================
       PROTECCIÓN DE PÁGINAS
    ===================================================== */

    const paginaActual = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    const sesionActual = obtenerSesion();

    if (paginaActual !== PAGINA_INICIO && !sesionActual) {
        window.location.replace(PAGINA_INICIO);
        return;
    }

    if (paginaActual === PAGINA_INICIO && sesionActual) {
        window.location.replace(PAGINA_PRINCIPAL);
        return;
    }


    /* =====================================================
       EVENTOS
    ===================================================== */

    document.addEventListener("DOMContentLoaded", function () {

        /* Inicio de sesión */

        const formularioLogin = document.getElementById("formLogin");

        if (formularioLogin) {

            formularioLogin.addEventListener("submit", function (e) {

                e.preventDefault();

                const campoUsuario = document.getElementById("usuarioLogin");
                const campoContrasena = document.getElementById("contrasenaLogin");
                const mensaje = document.getElementById("mensajeLogin");

                const nombreUsuario = campoUsuario.value.trim();
                const contrasena = campoContrasena.value;

                mensaje.textContent = "";
                mensaje.className = "mt-3";

                if (!nombreUsuario || !contrasena) {
                    mensaje.textContent = "Ingresa tu usuario y contraseña.";
                    mensaje.classList.add("text-danger");
                    return;
                }

                if (iniciarSesion(nombreUsuario, contrasena)) {

                    mensaje.textContent = "Acceso correcto. Ingresando...";
                    mensaje.classList.add("text-success");

                    window.location.replace(PAGINA_PRINCIPAL);

                } else {

                    mensaje.textContent = "Usuario o contraseña incorrectos.";
                    mensaje.classList.add("text-danger");

                    campoContrasena.value = "";
                    campoContrasena.focus();
                }
            });
        }


        /* Mostrar usuario en el Dashboard */

        const usuario = obtenerSesion();

        const elementoUsuario = document.getElementById("usuarioSesion");
        const elementoNombre = document.getElementById("nombreUsuarioSesion");

        if (usuario && elementoUsuario) {
            elementoUsuario.textContent = usuario.nombre;
        }

        if (usuario && elementoNombre) {
            elementoNombre.textContent = usuario.usuario;
        }


        /* Cerrar sesión */

        const botonCerrarSesion = document.getElementById("btnCerrarSesion");

        if (botonCerrarSesion) {
            botonCerrarSesion.addEventListener("click", cerrarSesion);
        }


        /* Cambio de contraseña */

        const formularioCambio = document.getElementById("formCambioContrasena");

        if (formularioCambio) {

            formularioCambio.addEventListener("submit", function (e) {

                e.preventDefault();

                const actual = document.getElementById("cont-antg").value;
                const nueva = document.getElementById("cont-nuev").value;
                const confirmacion = document.getElementById("r-cont-nueva").value;

                const mensaje = document.getElementById("mensajeCambioContrasena");

                mensaje.textContent = "";
                mensaje.className = "mt-3";

                const resultado = cambiarContrasena(
                    actual,
                    nueva,
                    confirmacion
                );

                mensaje.textContent = resultado.mensaje;

                if (resultado.correcto) {

                    mensaje.classList.add("text-success");

                    formularioCambio.reset();

                    setTimeout(function () {

                        const modalElemento = document.getElementById(
                            "modalCambioContrasena"
                        );

                        const modal = bootstrap.Modal.getInstance(modalElemento);

                        if (modal) {
                            modal.hide();
                        }

                    }, 1200);

                } else {

                    mensaje.classList.add("text-danger");
                }
            });
        }

    });


    /* =====================================================
       FUNCIONES DISPONIBLES
    ===================================================== */

    window.Auth = {
        obtenerSesion,
        iniciarSesion,
        cambiarContrasena,
        cerrarSesion
    };

})();