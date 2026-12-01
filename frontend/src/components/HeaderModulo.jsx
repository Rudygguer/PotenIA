function HeaderModulo({ icono, titulo }) {
    // Leemos al usuario que el login guardó en sessionStorage (viene como texto y lo pasamos a objeto)
    const usuario = JSON.parse(sessionStorage.getItem('usuario'));

    // Si el usuario tiene avatar usamos ese; si no (||), el logo por defecto
    const rutaAvatar = `/imagenes/avatares/${usuario?.avatar || 'Logo_Potenia.png'}`;

    return (
        // NUEVO: un contenedor que agrupa la tarjeta del módulo y la del usuario
        <div className="encabezado-modulo">

            {/* Esta es la tarjeta que ya existía, no cambia */}
            <div className="tarjeta-modulo">
                <div className="icono-modulo">
                    {icono}
                </div>
                <h2 className="texto-modulo">{titulo}</h2>
            </div>

            {/* NUEVO: tarjeta pequeña con la imagen, el nombre, el rol y el número de empleado */}
            <div className="tarjeta-usuario-mini">
                <img src={rutaAvatar} alt="Avatar del usuario" className="avatar-mini" />
                <div className="textos-usuario-mini">
                    <span className="nombre-mini">{usuario?.nombre}</span>
                    <span className="rol-mini">{usuario?.rol} · {usuario?.numero_empleado}</span>
                </div>
            </div>

        </div>
    );
}

export default HeaderModulo;