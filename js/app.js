// Katanas de Forgadores - VERSIÓN 3.0
// CRUD con AXIOS y alertas de SweetAlert2
// El backend es el mismo api.php de la versión 2 (un solo archivo con PDO)
// Editar y eliminar se mandan como POST con ?_metodo=PUT / ?_metodo=DELETE,
// porque algunos hostings gratis bloquean los métodos PUT y DELETE.

// ---------- Configuración ----------
// En Netlify las llamadas van a /api/ y el archivo _redirects las manda a AwardSpace.
// En local se llama directo a XAMPP. Todas las direcciones terminan en "/".
let URL_API;
if (location.hostname.endsWith("netlify.app")) {
    URL_API = "/api/";
} else if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
    URL_API = "http://localhost/web/api/php/"; // tu XAMPP (aquí debe estar api.php)
} else {
    URL_API = "http://katanasv2.atwebpages.com/api3/";
}
const API = URL_API + "api.php";

// ---------- Elementos del HTML ----------
const inputBuscar = document.getElementById("Buscar");
const btnBuscar = document.getElementById("Busquedas");
const filtroUso = document.getElementById("filtroCategoria");
const tabla = document.getElementById("productos");

const dialogo = document.getElementById("addProducto");
const tituloDialogo = dialogo.querySelector(".dialog-title");
const btnAgregar = document.querySelector('[data-bs-target="#addProducto"]');
const btnGuardar = document.getElementById("btnSave");

const inputNombre = document.getElementById("nombre");
const inputForgador = document.getElementById("precio"); // en el HTML se llama "precio" pero es el Forgador
const inputAcero = document.getElementById("Acero");
const selectFilo = document.getElementById("Filo");
const selectUso = document.getElementById("Uso");

// ---------- Opciones de los select ----------
const filos = ["Suguha (recto)", "Midare (ondulado)", "Notare (suave)", "Gunome (dientes)"];
const usos = ["Combate", "Iaido", "Tameshigiri (corte)", "Coleccion", "Ceremonial"];

// ---------- Variables ----------
let katanas = [];
let idEditando = null; // null = agregando, con valor = editando

// ---------- Funciones ----------

function llenarSelects() {
    selectFilo.innerHTML = '<option value="">Selecciona el filo</option>';
    for (const f of filos) {
        selectFilo.innerHTML += `<option value="${f}">${f}</option>`;
    }

    selectUso.innerHTML = '<option value="">Selecciona el uso</option>';
    filtroUso.innerHTML = '<option value="">Usos de la katana</option>';
    for (const u of usos) {
        selectUso.innerHTML += `<option value="${u}">${u}</option>`;
        filtroUso.innerHTML += `<option value="${u}">${u}</option>`;
    }
}

// Evita que un texto con < o > rompa la tabla
function limpiarTexto(texto) {
    const div = document.createElement("div");
    div.textContent = texto;
    return div.innerHTML;
}

// Dibuja la tabla aplicando la búsqueda y el filtro de uso
function mostrar() {
    const texto = inputBuscar.value.trim().toLowerCase();
    const uso = filtroUso.value;

    const lista = katanas.filter(function (k) {
        const coincideNombre = String(k.nombre).toLowerCase().includes(texto);
        const coincideUso = uso === "" || k.uso === uso;
        return coincideNombre && coincideUso;
    });

    if (lista.length === 0) {
        tabla.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay katanas para mostrar</td></tr>';
        return;
    }

    let filas = "";
    for (const k of lista) {
        filas += `
            <tr class="text-center">
                <td>${limpiarTexto(k.nombre)}</td>
                <td>${limpiarTexto(k.forgador)}</td>
                <td>${limpiarTexto(k.acero)}</td>
                <td>${limpiarTexto(k.filo)}</td>
                <td>${limpiarTexto(k.uso)}</td>
                <td>
                    <button class="btn btn-sm btn-warning me-1" data-accion="editar" data-id="${k.id}">
                        <i class="bi bi-pencil-square"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" data-accion="eliminar" data-id="${k.id}">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            </tr>`;
    }
    tabla.innerHTML = filas;
}

// GET: trae las katanas y las pinta (si falla, el error lo atrapa quien la llamó)
async function traerKatanas() {
    const respuesta = await axios.get(API);
    katanas = respuesta.data;
    mostrar();
}

// Lo mismo, pero mostrando la alerta si algo sale mal (se usa al iniciar)
async function cargarKatanas() {
    try {
        await traerKatanas();
    } catch (error) {
        console.log(error);
        Swal.fire("Error", "No se pudieron cargar las katanas", "error");
    }
}

function limpiarFormulario() {
    inputNombre.value = "";
    inputForgador.value = "";
    inputAcero.value = "";
    selectFilo.value = "";
    selectUso.value = "";
}

function abrirDialogo() {
    if (!dialogo.open) {
        dialogo.showModal();
    }
}

function abrirAgregar() {
    idEditando = null;
    limpiarFormulario();
    tituloDialogo.textContent = "Agregar Katana";
    abrirDialogo();
}

function abrirEditar(id) {
    const katana = katanas.find(function (k) {
        return String(k.id) === String(id);
    });
    if (!katana) return;

    idEditando = katana.id;
    inputNombre.value = katana.nombre;
    inputForgador.value = katana.forgador;
    inputAcero.value = katana.acero;
    selectFilo.value = katana.filo;
    selectUso.value = katana.uso;
    tituloDialogo.textContent = "Editar Katana";
    abrirDialogo();
}

// POST (agregar) o PUT (actualizar)
async function guardarKatana() {
    const katana = {
        nombre: inputNombre.value.trim(),
        forgador: inputForgador.value.trim(),
        acero: inputAcero.value.trim(),
        filo: selectFilo.value,
        uso: selectUso.value
    };

    // Las alertas de SweetAlert se ven detrás del dialog, por eso lo cierro antes
    if (Object.values(katana).includes("")) {
        dialogo.close();
        await Swal.fire("Faltan datos", "Llena todos los campos", "warning");
        dialogo.showModal();
        return;
    }

    dialogo.close();

    const editando = idEditando !== null;

    try {
        if (editando) {
            katana.id = idEditando;
            await axios.post(API + "?_metodo=PUT", katana);   // axios manda el JSON solo
        } else {
            await axios.post(API, katana);
        }

        await traerKatanas(); // vuelve a cargar la tabla
        Swal.fire({
            icon: "success",
            title: editando ? "Katana actualizada" : "Katana agregada",
            timer: 1800,
            showConfirmButton: false
        });
    } catch (error) {
        console.log(error);
        Swal.fire("Error", "No se pudo guardar la katana", "error");
    }
}

// DELETE
async function eliminarKatana(id) {
    const resultado = await Swal.fire({
        title: "¿Eliminar katana?",
        text: "Esta acción no se puede deshacer",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar"
    });

    if (!resultado.isConfirmed) return;

    try {
        await axios.post(API + "?_metodo=DELETE&id=" + encodeURIComponent(id)); // queda api.php?_metodo=DELETE&id=3
        await traerKatanas();
        Swal.fire({ icon: "success", title: "Katana eliminada", timer: 1800, showConfirmButton: false });
    } catch (error) {
        console.log(error);
        Swal.fire("Error", "No se pudo eliminar la katana", "error");
    }
}

// ---------- Eventos ----------

btnAgregar.addEventListener("click", abrirAgregar);
btnGuardar.addEventListener("click", guardarKatana);

// Botones de cancelar / cerrar del dialog
dialogo.querySelectorAll('[data-bs-dismiss="dialog"]').forEach(function (boton) {
    boton.addEventListener("click", function () {
        dialogo.close();
    });
});

btnBuscar.addEventListener("click", mostrar);
inputBuscar.addEventListener("keyup", mostrar);
filtroUso.addEventListener("change", mostrar);

// Botones editar y eliminar de cada fila
tabla.addEventListener("click", async function (e) {
    const boton = e.target.closest("button");
    if (!boton) return;

    const id = boton.dataset.id;
    if (boton.dataset.accion === "editar") {
        abrirEditar(id);
    } else if (boton.dataset.accion === "eliminar") {
        await eliminarKatana(id);
    }
});

// ---------- Inicio ----------
llenarSelects();
cargarKatanas();