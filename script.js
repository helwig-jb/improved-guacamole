// Base de datos simulada
let obrasDB = {
    obras: [],
    obraActivaId: null,
    nextObraId: 1,
    nextItemId: 1,
    nextCategoriaId: 1
};

// No hay datos iniciales (usuario empieza desde cero)

// Crear obra
function crearObra(nombre, cliente, direccion, descripcion = "") {
    const nuevaObra = {
        id: obrasDB.nextObraId++,
        nombre,
        cliente,
        direccion,
        descripcion,
        capitulos: [],
        items: [],
        notas: "",
        fechaCreacion: new Date().toISOString()
    };
    // Capítulo 00 por defecto
    nuevaObra.capitulos.push({ id: 0, codigo: "00", nombre: "VARIOS", nextSubId: 1 });
    obrasDB.obras.push(nuevaObra);
    return nuevaObra.id;
}

// Agregar ítem
function agregarItem(obraId, capituloId, codigo, descripcion, unidad, cantidad, precioUnitario, bonificado = false) {
    const obra = obrasDB.obras.find(o => o.id === obraId);
    if (!obra) return;
    const total = bonificado ? 0 : cantidad * precioUnitario;
    obra.items.push({
        id: obrasDB.nextItemId++,
        capituloId,
        codigo,
        descripcion,
        unidad,
        cantidad,
        precioUnitario,
        total,
        bonificado
    });
    guardarEnLocalStorage();
}

// Seleccionar obra
function seleccionarObra(obraId) {
    const obra = obrasDB.obras.find(o => o.id === obraId);
    if (!obra) return;
    obrasDB.obraActivaId = obraId;
    document.getElementById('obra-select').value = obraId;
    document.getElementById('info-obra').innerHTML = `
        <p><strong>Cliente:</strong> ${obra.cliente}</p>
        <p><strong>Dirección:</strong> ${obra.direccion}</p>
        <p><strong>Descripción:</strong> ${obra.descripcion || "Sin descripción"}</p>
    `;
    document.getElementById('nombre-obra-activa').textContent = obra.nombre;
    document.getElementById('nombre-obra-categorias').textContent = obra.nombre;
    document.getElementById('notas-obra').value = obra.notas || '';
    actualizarTabla();
    calcularTotales();
    actualizarSelectorCapitulos();
    actualizarListaCapitulos();
}

// Actualizar tabla
function actualizarTabla() {
    const tbody = document.getElementById('items-body');
    tbody.innerHTML = '';
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra || obra.items.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No hay items en esta obra</td></tr>';
        return;
    }
    const itemsPorCapitulo = {};
    obra.items.forEach(item => {
        if (!itemsPorCapitulo[item.capituloId]) {
            itemsPorCapitulo[item.capituloId] = [];
        }
        itemsPorCapitulo[item.capituloId].push(item);
    });
    Object.keys(itemsPorCapitulo).sort().forEach(capituloId => {
        const capitulo = obra.capitulos.find(c => c.id == capituloId);
        if (!capitulo) return;
        const items = itemsPorCapitulo[capituloId];
        const subtotal = items.reduce((sum, item) => sum + item.total, 0);
        const capituloRow = document.createElement('tr');
        capituloRow.className = 'item-group';
        capituloRow.innerHTML = `<td colspan="7">${capitulo.codigo} - ${capitulo.nombre}</td>`;
        tbody.appendChild(capituloRow);
        items.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.codigo}</td>
                <td>${item.descripcion}</td>
                <td>${item.unidad}</td>
                <td>${item.cantidad}</td>
                <td>${item.bonificado ? 'bonificado' : item.precioUnitario.toLocaleString('es-AR')}</td>
                <td>${item.total.toLocaleString('es-AR')}</td>
                <td class="action-column">
                    <button onclick="editarItem(${item.id})" class="edit-btn" style="padding: 4px; background: var(--warning); margin-right: 4px;"><i class="fas fa-edit"></i></button>
                    <button onclick="eliminarItem(${item.id})" class="delete-btn" style="padding: 4px; background: var(--accent);"><i class="fas fa-trash"></i></button>
                </td>
            `;
            tbody.appendChild(row);
        });
        const subtotalRow = document.createElement('tr');
        subtotalRow.className = 'subtotal-row';
        subtotalRow.innerHTML = `<td colspan="5" style="text-align: right;">Subtotal ${capitulo.nombre}</td><td>${subtotal.toLocaleString('es-AR')}</td><td></td>`;
        tbody.appendChild(subtotalRow);
    });
}

// Calcular totales
function calcularTotales() {
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) return;
    const totalManoObra = obra.items.reduce((sum, item) => sum + item.total, 0);
    const anticipo = totalManoObra * 0.4;
    const saldoCobrar = totalManoObra - anticipo;
    document.getElementById('total-mano-obra').textContent = totalManoObra.toLocaleString('es-AR');
    document.getElementById('anticipo').textContent = anticipo.toLocaleString('es-AR');
    document.getElementById('saldo-cobrar').textContent = saldoCobrar.toLocaleString('es-AR');
}

// Eliminar ítem
function eliminarItem(itemId) {
    if (!confirm('¿Está seguro de que desea eliminar este ítem?')) return;
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) return;
    const item = obra.items.find(i => i.id === itemId);
    if (!item) return;
    const capituloId = item.capituloId;
    obra.items = obra.items.filter(i => i.id !== itemId);
    const capitulo = obra.capitulos.find(c => c.id == capituloId);
    if (capitulo) {
        const items = obra.items.filter(i => i.capituloId == capituloId).sort((a, b) => a.codigo.localeCompare(b.codigo));
        items.forEach((i, idx) => {
            i.codigo = `${capitulo.codigo}-${(idx + 1).toString().padStart(2, '0')}`;
        });
        capitulo.nextSubId = items.length + 1;
    }
    guardarEnLocalStorage();
    actualizarTabla();
    calcularTotales();
}

// Editar ítem
function editarItem(itemId) {
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) return;
    const item = obra.items.find(i => i.id === itemId);
    if (!item) return;

    document.getElementById('item-id-editar').value = item.id;
    const select = document.getElementById('item-category-editar');
    select.innerHTML = '';
    obra.capitulos.forEach(cap => {
        const opt = document.createElement('option');
        opt.value = cap.id;
        opt.textContent = `${cap.codigo} - ${cap.nombre}`;
        opt.selected = cap.id == item.capituloId;
        select.appendChild(opt);
    });

    document.getElementById('item-code-editar').value = item.codigo;
    document.getElementById('item-desc-editar').value = item.descripcion;
    document.getElementById('item-unit-editar').value = item.unidad;
    document.getElementById('item-qty-editar').value = item.cantidad;
    document.getElementById('item-price-editar').value = item.precioUnitario;
    document.getElementById('item-total-editar').value = item.total.toLocaleString('es-AR');

    document.getElementById('modal-editar-item').style.display = 'flex';
}

// Manejar edición de ítem
document.getElementById('form-editar-item').addEventListener('submit', function(e) {
    e.preventDefault();
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) return;

    const itemId = parseInt(document.getElementById('item-id-editar').value);
    const item = obra.items.find(i => i.id === itemId);
    if (!item) return;

    const capituloId = parseInt(document.getElementById('item-category-editar').value);
    const capitulo = obra.capitulos.find(c => c.id == capituloId);
    if (!capitulo) return;

    const desc = document.getElementById('item-desc-editar').value;
    const unidad = document.getElementById('item-unit-editar').value;
    const qty = parseFloat(document.getElementById('item-qty-editar').value);
    const price = parseFloat(document.getElementById('item-price-editar').value);

    if (!desc || isNaN(qty) || isNaN(price)) {
        alert('Complete todos los campos');
        return;
    }

    const total = price === 0 ? 0 : qty * price;
    const codigoAnterior = item.codigo.split('-')[0];
    const mismoCapitulo = capitulo.codigo === codigoAnterior;

    item.capituloId = capituloId;
    item.codigo = mismoCapitulo ? item.codigo : `${capitulo.codigo}-01`;
    item.descripcion = desc;
    item.unidad = unidad;
    item.cantidad = qty;
    item.precioUnitario = price;
    item.total = total;
    item.bonificado = price === 0;

    if (!mismoCapitulo) {
        const items = obra.items.filter(i => i.capituloId == capituloId).sort((a, b) => a.codigo.localeCompare(b.codigo));
        items.forEach((i, idx) => {
            i.codigo = `${capitulo.codigo}-${(idx + 1).toString().padStart(2, '0')}`;
        });
        capitulo.nextSubId = items.length + 1;
    }

    guardarEnLocalStorage();
    actualizarTabla();
    calcularTotales();
    cerrarModal('modal-editar-item');
    alert('Ítem actualizado correctamente');
});

// Generar código
function generarProximoCodigo(capituloId) {
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) return "00-00";
    const capitulo = obra.capitulos.find(c => c.id == capituloId);
    if (!capitulo) return "00-00";
    const codigo = `${capitulo.codigo}-${capitulo.nextSubId.toString().padStart(2, '0')}`;
    capitulo.nextSubId++;
    return codigo;
}

// Actualizar selector de capítulos
function actualizarSelectorCapitulos() {
    const selector = document.getElementById('item-category');
    selector.innerHTML = '<option value="">Seleccione un capítulo...</option>';
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) return;
    obra.capitulos.sort((a, b) => a.codigo.localeCompare(b.codigo)).forEach(cap => {
        const option = document.createElement('option');
        option.value = cap.id;
        option.textContent = `${cap.codigo} - ${cap.nombre}`;
        selector.appendChild(option);
    });
    actualizarCodigoItem();
}

// Actualizar lista de capítulos
function actualizarListaCapitulos() {
    const lista = document.getElementById('categorias-list');
    lista.innerHTML = '';
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) {
        lista.innerHTML = '<p>Seleccione una obra para gestionar sus capítulos</p>';
        return;
    }
    obra.capitulos.sort((a, b) => a.codigo.localeCompare(b.codigo)).forEach(cap => {
        const count = obra.items.filter(i => i.capituloId == cap.id).length;
        const item = document.createElement('div');
        item.className = 'categoria-item';
        item.innerHTML = `
            <div>
                <strong>${cap.codigo} - ${cap.nombre}</strong>
                <div style="font-size: 12px; color: #666;">Items: ${count} | Next: ${cap.nextSubId}</div>
            </div>
            <div class="categoria-actions">
                <button onclick="editarCapitulo(${cap.id})" class="btn-warning" style="padding: 5px;"><i class="fas fa-edit"></i></button>
                <button onclick="eliminarCapitulo(${cap.id})" class="btn-secondary" style="padding: 5px; background: var(--accent);" ${count > 0 ? 'disabled' : ''}><i class="fas fa-trash"></i></button>
            </div>
        `;
        lista.appendChild(item);
    });
}

// Editar capítulo
function editarCapitulo(capituloId) {
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) return;
    const cap = obra.capitulos.find(c => c.id === capituloId);
    if (!cap) return;
    document.getElementById('categoria-id-editar').value = cap.id;
    document.getElementById('categoria-nombre-editar').value = cap.nombre;
    document.getElementById('categoria-codigo-editar').value = cap.codigo;
    document.getElementById('modal-editar-categoria').style.display = 'flex';
}

// Manejar edición de capítulo
document.getElementById('form-editar-categoria').addEventListener('submit', function(e) {
    e.preventDefault();
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) return;
    const capId = parseInt(document.getElementById('categoria-id-editar').value);
    const nombre = document.getElementById('categoria-nombre-editar').value;
    const codigo = document.getElementById('categoria-codigo-editar').value;
    const cap = obra.capitulos.find(c => c.id === capId);
    if (!cap) return;
    cap.nombre = nombre;
    cap.codigo = codigo;
    guardarEnLocalStorage();
    actualizarSelectorCapitulos();
    actualizarListaCapitulos();
    cerrarModal('modal-editar-categoria');
    alert('Capítulo actualizado correctamente');
});

// Eliminar capítulo
function eliminarCapitulo(capituloId) {
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra) return;
    const items = obra.items.filter(i => i.capituloId == capituloId);
    if (items.length > 0) {
        alert('No se puede eliminar un capítulo con ítems asociados');
        return;
    }
    if (!confirm('¿Está seguro de que desea eliminar este capítulo?')) return;
    obra.capitulos = obra.capitulos.filter(c => c.id !== capituloId);
    guardarEnLocalStorage();
    actualizarSelectorCapitulos();
    actualizarListaCapitulos();
}

// Guardar en localStorage
function guardarEnLocalStorage() {
    localStorage.setItem('obrasPresupuesto', JSON.stringify(obrasDB));
}

// Cargar desde localStorage
function cargarDesdeLocalStorage() {
    const datos = localStorage.getItem('obrasPresupuesto');
    if (datos) {
        obrasDB = JSON.parse(datos);
        return true;
    }
    return false;
}

// Imprimir
function imprimirPresupuesto() {
    const header = document.querySelector('header');
    const original = header.innerHTML;
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (obra) {
        header.innerHTML = `
            <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 15px;">
                <img src="folder/logo_l_T_C.jpeg" alt="Logo" style="height: 40px;">
                <div>
                    <h1 style="margin: 0; font-size: 16px;">${obra.nombre}</h1>
                    <p style="margin: 0; font-size: 12px;">${obra.cliente} - ${obra.direccion}</p>
                </div>
            </div>
        `;
    }
    window.print();
    setTimeout(() => header.innerHTML = original, 100);
}

// Exportar a CSV
function exportarACSV() {
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (!obra || obra.items.length === 0) {
        alert("No hay items para exportar.");
        return;
    }
    let csv = "Capítulo,Código,Descripción,Unidad,Cantidad,Precio Unitario,Total\n";
    obra.items.forEach(item => {
        const cap = obra.capitulos.find(c => c.id == item.capituloId);
        const nombre = cap ? cap.nombre : "";
        csv += `"${nombre}","${item.codigo}","${item.descripcion}","${item.unidad}","${item.cantidad}","${item.precioUnitario}","${item.total}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const fecha = new Date().toISOString().split('T')[0];
    link.setAttribute("href", URL.createObjectURL(blob));
    link.setAttribute("download", `presupuesto_${obra.nombre}_${fecha}.csv`);
    link.click();
}

// Guardar notas automáticamente
document.getElementById('notas-obra').addEventListener('input', function() {
    const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
    if (obra) obra.notas = this.value;
});

// Guardar presupuesto
function guardarPresupuesto() {
    guardarEnLocalStorage();
    alert('Datos guardados correctamente');
}

// Funciones de UI
function mostrarModalNuevaObra() { document.getElementById('modal-nueva-obra').style.display = 'flex'; }
function mostrarModalGestionObras() { document.getElementById('modal-gestion-obras').style.display = 'flex'; }
function mostrarModalNuevoItem() {
    if (!obrasDB.obraActivaId) {
        alert('Debe seleccionar una obra primero');
        return;
    }
    actualizarSelectorCapitulos();
    document.getElementById('modal-nuevo-item').style.display = 'flex';
}
function mostrarModalNuevaCategoria() {
    if (!obrasDB.obraActivaId) {
        alert('Debe seleccionar una obra primero');
        return;
    }
    document.getElementById('modal-nueva-categoria').style.display = 'flex';
}
function cerrarModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}
function switchTab(tabIndex) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab')[tabIndex].classList.add('active');
    document.querySelectorAll('.tab-content')[tabIndex].classList.add('active');
}
function actualizarCodigoItem() {
    if (!obrasDB.obraActivaId) return;
    const capituloId = document.getElementById('item-category').value;
    document.getElementById('item-code').value = generarProximoCodigo(capituloId);
}
function calcularTotal() {
    const qty = parseFloat(document.getElementById('item-qty').value) || 0;
    const price = parseFloat(document.getElementById('item-price').value) || 0;
    document.getElementById('item-total').value = (qty * price).toLocaleString('es-AR');
}

// Eventos
window.onload = function() {
    document.getElementById('current-date').textContent = new Date().toLocaleDateString('es-ES', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    if (cargarDesdeLocalStorage()) {
        actualizarSelectorObras();
        actualizarGridObras();
        if (obrasDB.obraActivaId) {
            seleccionarObra(obrasDB.obraActivaId);
        }
    }
    document.getElementById('obra-select').addEventListener('change', function() {
        if (this.value) seleccionarObra(parseInt(this.value));
    });
    document.getElementById('item-category').addEventListener('change', actualizarCodigoItem);
    document.getElementById('item-qty').addEventListener('input', calcularTotal);
    document.getElementById('item-price').addEventListener('input', calcularTotal);
    document.getElementById('form-nueva-obra').addEventListener('submit', function(e) {
        e.preventDefault();
        const nombre = document.getElementById('obra-nombre').value;
        const cliente = document.getElementById('obra-cliente').value;
        const direccion = document.getElementById('obra-direccion').value;
        const descripcion = document.getElementById('obra-descripcion').value;
        const obraId = crearObra(nombre, cliente, direccion, descripcion);
        seleccionarObra(obraId);
        actualizarSelectorObras();
        actualizarGridObras();
        alert('Obra creada correctamente');
        cerrarModal('modal-nueva-obra');
        this.reset();
    });
    document.getElementById('form-nueva-categoria').addEventListener('submit', function(e) {
        e.preventDefault();
        const nombre = document.getElementById('categoria-nombre').value;
        const codigo = document.getElementById('categoria-codigo').value;
        const obra = obrasDB.obras.find(o => o.id === obrasDB.obraActivaId);
        if (!obra) return;
        if (obra.capitulos.some(c => c.codigo === codigo)) {
            alert('Ya existe un capítulo con ese código');
            return;
        }
        obra.capitulos.push({
            id: obrasDB.nextCategoriaId++,
            codigo,
            nombre,
            nextSubId: 1
        });
        guardarEnLocalStorage();
        actualizarSelectorCapitulos();
        actualizarListaCapitulos();
        alert('Capítulo creado correctamente');
        cerrarModal('modal-nueva-categoria');
        this.reset();
    });
    window.addEventListener('click', e => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
};

function actualizarSelectorObras() {
    const selector = document.getElementById('obra-select');
    selector.innerHTML = '<option value="">Seleccionar obra...</option>';
    obrasDB.obras.forEach(obra => {
        const option = document.createElement('option');
        option.value = obra.id;
        option.textContent = obra.nombre;
        selector.appendChild(option);
    });
    if (obrasDB.obraActivaId) {
        selector.value = obrasDB.obraActivaId;
    }
}

function actualizarGridObras() {
    const grid = document.getElementById('obras-grid');
    grid.innerHTML = '';
    if (obrasDB.obras.length === 0) {
        grid.innerHTML = '<p>No hay obras creadas. Use el botón "Nueva Obra" para comenzar.</p>';
        return;
    }
    obrasDB.obras.forEach(obra => {
        const total = obra.items.reduce((sum, item) => sum + item.total, 0);
        const card = document.createElement('div');
        card.className = 'obra-card';
        card.innerHTML = `
            <h3>${obra.nombre}</h3>
            <p><strong>Cliente:</strong> ${obra.cliente}</p>
            <p><strong>Dirección:</strong> ${obra.direccion}</p>
            <p><strong>Items:</strong> ${obra.items.length}</p>
            <p><strong>Presupuesto:</strong> $${total.toLocaleString('es-AR')}</p>
        `;
        card.addEventListener('click', () => {
            seleccionarObra(obra.id);
            switchTab(0);
        });
        grid.appendChild(card);
    });
    // Actualizar lista en modal
    const lista = document.getElementById('lista-obras');
    lista.innerHTML = '';
    obrasDB.obras.forEach(obra => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${obra.nombre}</td>
            <td>${obra.cliente}</td>
            <td>
                <button onclick="seleccionarObra(${obra.id}); cerrarModal('modal-gestion-obras'); switchTab(0)" style="padding: 4px;"><i class="fas fa-eye"></i></button>
                <button onclick="eliminarObra(${obra.id})" style="padding: 4px; background: var(--accent);"><i class="fas fa-trash"></i></button>
            </td>
        `;
        lista.appendChild(row);
    });
}