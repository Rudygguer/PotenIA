// Qué puede hacer cada rol en cada módulo de la API.
// Para agregar un módulo o cambiar un permiso, solo se edita este archivo.
const TODOS = ['GET', 'POST', 'PUT', 'DELETE'];

const permisos = {
    usuarios:    { admin: TODOS },
    productos:   { admin: TODOS, almacenista: ['GET'] },
    proveedores: { admin: TODOS, almacenista: ['GET'] },
    ubicaciones: { admin: TODOS, almacenista: ['GET'] },
    dashboard:   { admin: ['GET'] },
    reportes: { admin: ['GET'], almacenista: ['GET', 'POST'] },
    salidas: { admin: ['GET'], almacenista: ['POST', 'GET'] },
    ia: { admin: ['POST'] }
};

module.exports = permisos;