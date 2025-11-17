// app.js - router + vistas completas
(function(){
  const appEl = document.getElementById('app');
  let chartInstance = null;

  /* ---------- Helpers ---------- */
  function fmtDateIso(iso){ try { return new Date(iso).toLocaleString(); } catch(e){ return iso; } }

  /* ---------- Dashboard ---------- */
  async function renderDashboard(){
    const mensajes = await mockApi.getMensajes();
    const notis = await mockApi.getNotificaciones();

    appEl.innerHTML = `
      <div class="container my-5">
        <h1 class="mb-4 text-success text-center">📡 Centro de Comunicación Interna</h1>

        <div class="row row-cols-1 row-cols-md-3 g-4">
          ${[
            { to:"#/notificaciones", icon:"fas fa-bell", title:"Notificaciones", text:"Revisa alertas internas de inventario y pedidos." },
            { to:"#/mensajes", icon:"fas fa-envelope", title:"Enviar Mensaje", text:"Envía comunicaciones masivas al personal con confirmación visual." },
            { to:"#/historial", icon:"fas fa-history", title:"Historial de Comunicación", text:"Consulta y filtra mensajes y anuncios anteriores." },
            { to:"#/reportes", icon:"fas fa-chart-bar", title:"Reportes Internos", text:"Estadísticas y visualizaciones interactivas." },
            { to:"#/recordatorios", icon:"fas fa-clock", title:"Recordatorios", text:"Gestiona tareas con prioridad y seguimiento visual." },
            { to:"#/estado_pedidos", icon:"fas fa-box", title:"Estado de Pedidos", text:"Consulta tiempos y estatus en tiempo real." }
          ].map(c => `
            <div class="col">
              <a href="${c.to}" class="text-decoration-none">
                <div class="card h-100 card-feature">
                  <div class="card-body text-center">
                    <i class="${c.icon} fa-2x text-warning mb-3"></i>
                    <h5 class="card-title text-success">${c.title}</h5>
                    <p class="card-text">${c.text}</p>
                  </div>
                </div>
              </a>
            </div>
          `).join('')}
        </div>

        <div class="mt-5 p-4 bg-white rounded shadow-sm resumen">
          <h5 class="text-success">🔍 Últimas Acciones</h5>
          <ul>
            <li>📬 Mensajes totales: ${mensajes.length}</li>
            <li>🔔 Notificaciones: ${notis.length}</li>
            <li>📦 Pedido #2043 actualizado hace 2h.</li>
            <li>🔔 Notificación enviada: "Cierre por mantenimiento"</li>
            <li>📬 Mensaje general enviado a todo el personal</li>
            <li>⏰ Recordatorio agregado: "Verificar fertilizantes"</li>
          </ul>
        </div>

        <div class="mt-4 p-4 bg-white rounded shadow-sm chart-card">
          <h5 class="text-primary mb-3">📈 Actividad Semanal</h5>
          <canvas id="graficoResumen" height="120"></canvas>
        </div>
      </div>
    `;

    // Chart
    const ctx = document.getElementById('graficoResumen').getContext('2d');
    if(chartInstance) chartInstance.destroy();
    chartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'],
        datasets: [
          { label:'Mensajes', data:[2,3,4,2,1,5,0], backgroundColor:'#2C5F2D' },
          { label:'Notificaciones', data:[1,2,2,1,3,2,1], backgroundColor:'#f2c94c' }
        ]
      },
      options: { responsive:true, plugins:{ legend:{ position:'bottom' } } }
    });
  }

  /* ---------- Enviar Mensaje ---------- */
  function renderEnviarMensaje(){
    appEl.innerHTML = `
      <header class="bg-success text-white p-3 d-flex justify-content-between align-items-center rounded">
        <h1 class="h4 mb-0">📨 Enviar Mensaje</h1>
        <a href="#/lista-mensajes" class="btn btn-outline-light btn-sm">Ver Mensajes</a>
      </header>

      <div class="container my-4" style="max-width:900px">
        <form id="formMensaje">
          <div class="mb-3">
            <label class="form-label">Asunto</label>
            <input id="asunto" type="text" class="form-control" placeholder="Ej: Aviso importante de mantenimiento" required>
          </div>
          <div class="mb-3">
            <label class="form-label">Mensaje</label>
            <textarea id="mensaje" rows="5" class="form-control" placeholder="Escribe aquí..." required></textarea>
          </div>
          <div class="mb-3">
            <label class="form-label">Usar Plantilla</label>
            <select id="plantilla" class="form-select">
              <option value="">-- Sin plantilla --</option>
              <option value="mantenimiento">🔧 Aviso de Mantenimiento</option>
              <option value="bienvenida">👋 Bienvenida nuevo colaborador</option>
              <option value="evento">📅 Recordatorio de evento</option>
            </select>
          </div>
          <button class="btn btn-success w-100" type="submit">Enviar a todos los empleados</button>
        </form>
      </div>
    `;

    const plantillaEl = document.getElementById('plantilla');
    const mensajeEl = document.getElementById('mensaje');
    plantillaEl.addEventListener('change', (e) => {
      const v = e.target.value;
      if(v === 'mantenimiento') mensajeEl.value = "Estimado equipo, se informa que este viernes se realizará un mantenimiento general. Gracias por su comprensión.";
      else if(v === 'bienvenida') mensajeEl.value = "Damos la más cordial bienvenida a nuestro nuevo compañero. ¡Le deseamos muchos éxitos!";
      else if(v === 'evento') mensajeEl.value = "Les recordamos que este sábado se realizará el evento anual del vivero. ¡Los esperamos!";
      else mensajeEl.value = '';
    });

    document.getElementById('formMensaje').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const asunto = document.getElementById('asunto').value.trim();
      const cuerpo = document.getElementById('mensaje').value.trim();
      if(!asunto || !cuerpo) return alert('Completa asunto y mensaje.');
      try{
        await mockApi.postMensaje({ id_remitente:1, asunto, cuerpo });
        alert('📨 Mensaje enviado correctamente (mock).');
        location.hash = '#/';
      }catch(err){
        console.error(err);
        alert('Error al enviar (mock).');
      }
    });
  }

  /* ---------- Estado Pedidos ---------- */
  async function renderEstadoPedidos(){
    let pedidos = await mockApi.getPedidos();

    function build(){
      const conteo = {
        total: pedidos.length,
        pendiente: pedidos.filter(p => p.id_estado === 1).length,
        proceso: pedidos.filter(p => p.id_estado === 2).length,
        enviado: pedidos.filter(p => p.id_estado === 3).length
      };

      appEl.innerHTML = `
        <div>
          <header style="background:#236823;padding:1rem 2rem;color:white;display:flex;justify-content:space-between;align-items:center;">
            <h1>📦 Estado de Pedidos</h1>
            <a href="#/" class="text-white fw-bold">Volver</a>
          </header>

          <div class="container mt-4">
            <button id="btnAgregar" class="btn btn-success mb-3">➕ Agregar Pedido</button>

            <div class="filter-bar d-flex flex-wrap justify-content-between gap-2 mb-3">
              <input id="busqueda" type="text" class="form-control" placeholder="🔍 Buscar por cliente o producto...">
              <select id="filtroEstado" class="form-select">
                <option value="">Todos los estados</option>
                <option value="Pendiente">Pendiente</option>
                <option value="En proceso">En proceso</option>
                <option value="Enviado">Enviado</option>
              </select>
            </div>

            <h5>📋 Pedidos Recientes</h5>
            <div class="table-responsive">
            <table class="table table-bordered">
              <thead class="table-success">
                <tr><th># Pedido</th><th>Cliente</th><th>Producto</th><th>Fecha</th><th>Estado</th><th>Acciones</th></tr>
              </thead>
              <tbody id="tablaPedidos"></tbody>
            </table>
            </div>

            <div class="stats p-3 bg-white rounded shadow-sm mt-4">
              <h5>📊 Estadísticas</h5>
              <p>Total de pedidos: ${conteo.total}</p>
              <p>🟡 Pendientes: ${conteo.pendiente}</p>
              <p>🔵 En proceso: ${conteo.proceso}</p>
              <p>✅ Enviados: ${conteo.enviado}</p>
            </div>
          </div>

          <div id="modalsRoot"></div>
        </div>
      `;

      renderTabla();
      attachEvents();
    }

    function estadoClase(estado){
      if(estado === 'Pendiente') return 'badge bg-warning text-dark';
      if(estado === 'En proceso') return 'badge bg-info text-white';
      if(estado === 'Enviado') return 'badge bg-success text-white';
      return 'badge bg-secondary';
    }

    function renderTabla(){
      const busq = (document.getElementById('busqueda') || {value:''}).value.toLowerCase();
      const filt = (document.getElementById('filtroEstado') || {value:''}).value;

      const filtrados = pedidos.filter(p => {
        const clienteMatch = (p.cliente || '').toLowerCase().includes(busq);
        const productoMatch = (p.producto || '').toLowerCase().includes(busq);
        const estadoMatch = !filt || p.estado === filt;
        return estadoMatch && (clienteMatch || productoMatch || !busq);
      });

      const tbody = document.getElementById('tablaPedidos');
      tbody.innerHTML = filtrados.map(p => `
        <tr>
          <td>${p.id_pedido}</td>
          <td>${p.cliente}</td>
          <td>${p.producto}</td>
          <td>${p.fecha}</td>
          <td><span class="${estadoClase(p.estado)}">${p.estado}</span></td>
          <td>
            <button data-id="${p.id_pedido}" class="btn btn-sm btn-outline-primary me-1 btn-act-estado">Actualizar Estado</button>
            <button data-id="${p.id_pedido}" class="btn btn-sm btn-outline-secondary me-1 btn-ver-det">Ver Detalles</button>
            <button data-id="${p.id_pedido}" class="btn btn-sm btn-outline-success btn-enviar-msg">Enviar Mensaje</button>
          </td>
        </tr>
      `).join('');
    }

    function attachEvents(){
      document.getElementById('busqueda').addEventListener('input', renderTabla);
      document.getElementById('filtroEstado').addEventListener('change', renderTabla);

      document.getElementById('btnAgregar').addEventListener('click', () => openAgregarModal());

      // since elements are created dynamically, re-attach after rendering
      setTimeout(()=> {
        document.querySelectorAll('.btn-act-estado').forEach(b => {
          b.addEventListener('click', async (ev) => {
            const id = parseInt(ev.currentTarget.dataset.id,10);
            const p = pedidos.find(x => x.id_pedido === id);
            if(!p) return alert('Pedido no encontrado');
            const siguiente = p.id_estado === 1 ? 2 : p.id_estado === 2 ? 3 : 1;
            try{
              await mockApi.putPedidoEstado(id, siguiente);
              pedidos = await mockApi.getPedidos();
              renderTabla();
            }catch(err){
              console.error(err); alert('No se pudo actualizar el estado (mock).');
            }
          });
        });

        document.querySelectorAll('.btn-ver-det').forEach(b => {
          b.addEventListener('click', (ev) => {
            const id = parseInt(ev.currentTarget.dataset.id,10);
            const p = pedidos.find(x => x.id_pedido === id);
            if(!p) return alert('Pedido no encontrado');
            alert(`📦 Pedido #${p.id_pedido}\n\nCliente: ${p.cliente}\nProducto: ${p.producto}\nFecha: ${p.fecha}\nEstado actual: ${p.estado}`);
          });
        });

        document.querySelectorAll('.btn-enviar-msg').forEach(b => {
          b.addEventListener('click', (ev) => {
            const id = parseInt(ev.currentTarget.dataset.id,10);
            const p = pedidos.find(x => x.id_pedido === id);
            if(!p) return alert('Pedido no encontrado');
            openEnviarMensajeModal(p);
          });
        });
      }, 0);
    }

    /* ---- Modals ---- */
    function openEnviarMensajeModal(pedido){
      const modalsRoot = document.getElementById('modalsRoot');
      modalsRoot.innerHTML = `
        <div class="modal show d-block" tabindex="-1" style="background:rgba(0,0,0,0.5)">
          <div class="modal-dialog">
            <div class="modal-content">
              <div class="modal-header">
                <h5 class="modal-title">📬 Enviar mensaje al cliente</h5>
                <button type="button" class="btn-close" id="closeMsgModal"></button>
              </div>
              <div class="modal-body">
                <p><strong>Para:</strong> ${pedido.cliente}</p>
                <textarea id="msgParaCliente" class="form-control" rows="4" placeholder="Escribe el mensaje..."></textarea>
              </div>
              <div class="modal-footer">
                <button class="btn btn-secondary" id="cancelMsgBtn">Cancelar</button>
                <button class="btn btn-primary" id="sendMsgBtn">Enviar</button>
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('closeMsgModal').addEventListener('click', closeModals);
      document.getElementById('cancelMsgBtn').addEventListener('click', closeModals);
      document.getElementById('sendMsgBtn').addEventListener('click', async () => {
        const contenido = document.getElementById('msgParaCliente').value.trim();
        if(!contenido) return alert('⚠️ El mensaje no puede estar vacío');
        try{
          await mockApi.postMensaje({ id_remitente:1, asunto:`Mensaje sobre Pedido #${pedido.id_pedido}`, cuerpo:contenido });
          alert(`📤 Mensaje enviado correctamente a ${pedido.cliente} (mock)`);
          closeModals();
        }catch(err){
          console.error(err); alert('❌ Error al enviar el mensaje (mock)');
        }
      });
    }

    function openAgregarModal(){
      const modalsRoot = document.getElementById('modalsRoot');
      modalsRoot.innerHTML = `
        <div class="modal show d-block" tabindex="-1" style="background:rgba(0,0,0,0.5)">
          <div class="modal-dialog">
            <div class="modal-content">
              <form id="formAgregarPedido">
                <div class="modal-header bg-success text-white">
                  <h5 class="modal-title">➕ Nuevo Pedido</h5>
                  <button type="button" class="btn-close" id="closeAddModal"></button>
                </div>
                <div class="modal-body">
                  <div class="mb-3"><label class="form-label">Cliente</label><input id="add_cliente" class="form-control" required /></div>
                  <div class="mb-3"><label class="form-label">Producto</label><input id="add_producto" class="form-control" required /></div>
                  <div class="mb-3"><label class="form-label">Total (₡)</label><input id="add_total" type="number" min="0" step="0.01" class="form-control" required /></div>
                  <div class="mb-3"><label class="form-label">Estado</label>
                    <select id="add_estado" class="form-select">
                      <option value="1">Pendiente</option>
                      <option value="2">En proceso</option>
                      <option value="3">Enviado</option>
                    </select>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="submit" class="btn btn-success w-100">Guardar Pedido</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      `;

      document.getElementById('closeAddModal').addEventListener('click', closeModals);
      document.getElementById('formAgregarPedido').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const nuevo = {
          id_usuario:1,
          cliente: document.getElementById('add_cliente').value.trim(),
          producto: document.getElementById('add_producto').value.trim(),
          total: parseFloat(document.getElementById('add_total').value),
          id_estado: parseInt(document.getElementById('add_estado').value,10)
        };
        try{
          await mockApi.postPedido(nuevo);
          pedidos = await mockApi.getPedidos();
          closeModals();
          build();
        }catch(err){
          console.error(err); alert('No se pudo agregar el pedido (mock).');
        }
      });
    }

    function closeModals(){
      const root = document.getElementById('modalsRoot');
      if(root) root.innerHTML = '';
    }

    build();
  }

  /* ---------- Historial Comunicaciones ---------- */
  function renderHistorial(){
    const datos = [
      { tipo: 'mensaje', titulo: 'Bienvenida', contenido: 'Le damos la bienvenida a Mariana Quesada.', fecha: '2025-04-01' },
      { tipo: 'notificacion', titulo: 'Inventario actualizado', contenido: 'Se ingresaron 20 nuevas plantas medicinales.', fecha: '2025-04-03' },
      { tipo: 'alerta', titulo: 'Mantenimiento', contenido: 'Se suspende atención el sábado por labores técnicas.', fecha: '2025-04-05' },
      { tipo: 'mensaje', titulo: 'Evento de integración', contenido: 'Recuerden asistir este viernes al evento del vivero.', fecha: '2025-04-06' }
    ];

    let tipoFiltro = 'todos';
    let busqueda = '';
    let filtrados = datos.slice();

    function aplicarFiltro(){
      const texto = busqueda.toLowerCase();
      filtrados = datos.filter(d => {
        const coincideTipo = tipoFiltro === 'todos' || d.tipo === tipoFiltro;
        const coincideTexto = d.titulo.toLowerCase().includes(texto) || d.contenido.toLowerCase().includes(texto);
        return coincideTipo && coincideTexto;
      });
      renderLista();
    }

    appEl.innerHTML = `
      <div>
        <header style="background:#236823;color:white;padding:1rem 2rem;display:flex;justify-content:space-between;align-items:center;">
          <h1>📜 Historial de Comunicaciones</h1>
          <a href="#/" class="text-white fw-bold">Volver</a>
        </header>

        <div class="container mt-4">
          <div class="row g-3 filtros bg-white p-3 rounded shadow-sm mb-4">
            <div class="col-md-6">
              <label class="form-label">Filtrar por tipo:</label>
              <select id="hist_tipo" class="form-select">
                <option value="todos">Todos</option>
                <option value="mensaje">Mensajes</option>
                <option value="notificacion">Notificaciones</option>
                <option value="alerta">Alertas</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label">Buscar por palabra clave:</label>
              <input id="hist_busq" type="text" class="form-control" placeholder="Ej: mantenimiento, evento...">
            </div>
          </div>

          <div id="listaHistorial"></div>
        </div>
      </div>
    `;

    function renderLista(){
      const listaEl = document.getElementById('listaHistorial');
      if(!filtrados.length){
        listaEl.innerHTML = `<div class="alert alert-warning">No se encontraron coincidencias.</div>`;
        return;
      }
      listaEl.innerHTML = filtrados.map((d, idx) => `
        <div class="card-historial mb-3 p-3 bg-white border-start border-4" style="border-left-color:#2C5F2D;box-shadow:0 3px 6px rgba(0,0,0,0.05);border-radius:10px">
          <h6 class="mb-1">${d.titulo}<small class="float-end text-muted">${d.fecha}</small></h6>
          <small class="d-block text-secondary">Tipo: ${d.tipo.charAt(0).toUpperCase() + d.tipo.slice(1)}</small>
          <p class="mb-0">${d.contenido}</p>
        </div>
      `).join('');
    }

    // attach events
    document.getElementById('hist_tipo').addEventListener('change', (e)=>{ tipoFiltro = e.target.value; aplicarFiltro(); });
    document.getElementById('hist_busq').addEventListener('input', (e)=>{ busqueda = e.target.value; aplicarFiltro(); });

    aplicarFiltro();
  }

  /* ---------- Lista Mensajes ---------- */
  function renderListaMensajes(){
    mockApi.getMensajes().then(msgs => {
      appEl.innerHTML = `
        <div>
          <header class="bg-success text-white p-3 d-flex justify-content-between align-items-center rounded">
            <h1 class="h4 mb-0">📬 Lista de Mensajes</h1>
            <a href="#/" class="btn btn-outline-light btn-sm">Volver</a>
          </header>
          <div class="container my-4">
            <div id="listaMens"></div>
          </div>
        </div>
      `;

      function paintList(){
        const container = document.getElementById('listaMens');
        if(!msgs.length){
          container.innerHTML = `<p>No hay mensajes almacenados.</p>`;
          return;
        }
        container.innerHTML = `
          <div class="list-group">
            ${msgs.map(m => `
              <div class="list-group-item d-flex justify-content-between align-items-start">
                <div>
                  <h5>${m.asunto}</h5>
                  <p>${m.cuerpo}</p>
                  <small>📅 ${fmtDateIso(m.fecha)}</small>
                </div>
                <button data-id="${m.id}" class="btn btn-danger btn-sm btn-eliminar">🗑️ Eliminar</button>
              </div>
            `).join('')}
          </div>
        `;

        document.querySelectorAll('.btn-eliminar').forEach(b => {
          b.addEventListener('click', (ev) => {
            const id = parseInt(ev.currentTarget.dataset.id,10);
            if(!confirm('¿Estás seguro de que deseas eliminar este mensaje?')) return;
            mockApi.deleteMensaje(id).then(res => {
              alert(res.message || 'Mensaje eliminado (mock)');
              msgs = msgs.filter(x => x.id !== id);
              paintList();
            }).catch(err => {
              console.error(err);
              alert('No se pudo eliminar el mensaje (mock).');
            });
          });
        });
      }

      paintList();
    }).catch(err => {
      console.error("Error al cargar mensajes (mock):", err);
      appEl.innerHTML = `<div class="container"><p>Error cargando mensajes.</p></div>`;
    });
  }

  /* ---------- Notificaciones (usa LS store separado) ---------- */
  function renderNotificaciones(){
    const LS_KEY = "growsync_comunicacion_v1";
    const porPagina = 3;
    let paginaActual = 0;
    let tipoFiltro = 'todos';
    let ordenFiltro = 'reciente';
    let notificaciones = [];

    function readStore(){
      try {
        const raw = localStorage.getItem(LS_KEY);
        if(!raw){
          const base = { mensajes: [], pedidos: [], notificaciones: [], recordatorios: [] };
          localStorage.setItem(LS_KEY, JSON.stringify(base));
          return base;
        }
        return JSON.parse(raw);
      } catch(e){
        const base = { mensajes: [], pedidos: [], notificaciones: [], recordatorios: [] };
        localStorage.setItem(LS_KEY, JSON.stringify(base));
        return base;
      }
    }
    function writeStore(obj){ localStorage.setItem(LS_KEY, JSON.stringify(obj)); }
    function nextIdFor(arr, key='id'){ if(!arr || !arr.length) return 1; return Math.max(...arr.map(x => x[key] ?? x.id ?? 0)) + 1; }

    function cargarNotificaciones(){
      const store = readStore();
      const raw = store.notificaciones || [];
      const adaptadas = raw.map(n => ({
        id: n.id ?? n.id_notificacion ?? nextIdFor(raw,'id'),
        tipo: n.tipo ?? 'inventario',
        texto: n.texto ?? n.mensaje ?? n.text,
        icono: n.icono ?? n.icon ?? '',
        fecha: (n.fecha ?? (new Date()).toISOString()).split('T')[0]
      }));
      adaptadas.sort((a,b) => b.fecha.localeCompare(a.fecha));
      notificaciones = adaptadas;
      renderAll();
    }

    function aplicarFiltrosYOrden(){
      let filtradas = notificaciones.filter(n => tipoFiltro === 'todos' || n.tipo === tipoFiltro);
      filtradas.sort((a,b) => ordenFiltro === 'reciente' ? b.fecha.localeCompare(a.fecha) : a.fecha.localeCompare(b.fecha));
      return filtradas;
    }

    function borrarNotificacion(id){
      if(!confirm('¿Eliminar notificación?')) return;
      const store = readStore();
      store.notificaciones = (store.notificaciones || []).filter(n => (n.id ?? n.id_notificacion) !== id);
      writeStore(store);
      cargarNotificaciones();
    }

    function crearNotificacion(e){
      e.preventDefault();
      const nuevoTipo = document.getElementById('n_tipo').value;
      const nuevoMensaje = document.getElementById('n_texto').value.trim();
      const nuevoIcono = document.getElementById('n_icono').value.trim();
      if(!nuevoMensaje) { alert('El mensaje es obligatorio'); return; }
      const store = readStore();
      const arr = store.notificaciones || [];
      const id = nextIdFor(arr, 'id');
      const newObj = { id, tipo: nuevoTipo, mensaje: nuevoMensaje, icono: nuevoIcono, fecha: new Date().toISOString().split('T')[0] };
      arr.unshift(newObj);
      store.notificaciones = arr;
      writeStore(store);
      cargarNotificaciones();
      document.getElementById('n_texto').value = '';
      document.getElementById('n_icono').value = '';
      document.getElementById('n_tipo').value = 'inventario';
      paginaActual = 0;
      alert('Notificación creada (mock)');
    }

    function renderAll(){
      const visibles = aplicarFiltrosYOrden();
      const visiblesPage = visibles.slice(paginaActual * porPagina, (paginaActual+1)*porPagina);

      appEl.innerHTML = `
        <header class="bg-success text-white p-3 d-flex justify-content-between align-items-center">
          <h1 class="h4 mb-0">🔔 Notificaciones</h1>
          <div>
            <a href="#/" class="text-white fw-bold me-3 text-decoration-none">Inicio</a>
            <a href="#/" class="text-white fw-bold text-decoration-none">Dashboard</a>
          </div>
        </header>

        <div class="container py-4">
          <form id="formCrear" class="mb-4 bg-white p-4 rounded shadow-sm">
            <h5>Crear nueva notificación</h5>
            <div class="mb-3">
              <label class="form-label">Tipo</label>
              <select id="n_tipo" class="form-select">
                <option value="inventario">Inventario</option>
                <option value="pedido">Pedido</option>
                <option value="alerta">Alerta</option>
                <option value="critico">Crítico</option>
              </select>
            </div>
            <div class="mb-3">
              <label class="form-label">Mensaje</label>
              <textarea id="n_texto" class="form-control" required placeholder="Texto de la notificación"></textarea>
            </div>
            <div class="mb-3">
              <label class="form-label">Icono (clase FontAwesome)</label>
              <input id="n_icono" type="text" class="form-control" placeholder="Ej: fa-leaf">
              <small class="text-muted">Opcional: fa-leaf, fa-box, fa-wrench</small>
            </div>
            <button class="btn btn-success" type="submit">Crear Notificación</button>
          </form>

          <div class="row g-3 bg-white p-4 rounded shadow-sm mb-4">
            <div class="col-md-6">
              <label class="form-label">Tipo:</label>
              <select id="f_tipo" class="form-select">
                <option value="todos">Todas</option>
                <option value="inventario">Inventario</option>
                <option value="pedido">Pedido</option>
                <option value="alerta">Alerta</option>
                <option value="critico">Crítico</option>
              </select>
            </div>
            <div class="col-md-6">
              <label class="form-label">Orden:</label>
              <select id="f_orden" class="form-select">
                <option value="reciente">Más reciente</option>
                <option value="antiguo">Más antiguo</option>
              </select>
            </div>
          </div>

          <div id="listaNoti">
            ${visiblesPage.length === 0 ? `<div class="alert alert-warning">No hay notificaciones que mostrar.</div>` : visiblesPage.map(n => `
              <div class="notificacion d-flex justify-content-between align-items-center bg-white p-3 mb-3 rounded shadow-sm border-start border-5" style="border-color:#f2c94c">
                <div class="texto">
                  <p class="mb-1"><i class="fas ${n.icono} me-2 text-success"></i><strong>${n.texto}</strong></p>
                  <small>📅 ${n.fecha}</small>
                </div>
                <div class="acciones">
                  <button data-id="${n.id}" class="btn btn-outline-warning btn-sm btn-borrar">Eliminar</button>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="paginacion d-flex justify-content-center gap-3 mt-4">
            <button id="prevPage" class="btn btn-success">⬅️ Anterior</button>
            <button id="nextPage" class="btn btn-success">Siguiente ➡️</button>
          </div>
        </div>
      `;

      // attach events
      document.getElementById('formCrear').addEventListener('submit', crearNotificacion);
      document.getElementById('f_tipo').value = tipoFiltro;
      document.getElementById('f_orden').value = ordenFiltro;
      document.getElementById('f_tipo').addEventListener('change', (e)=>{ tipoFiltro = e.target.value; paginaActual = 0; renderAll(); });
      document.getElementById('f_orden').addEventListener('change', (e)=>{ ordenFiltro = e.target.value; paginaActual = 0; renderAll(); });

      document.getElementById('prevPage').addEventListener('click', ()=> { paginaActual = Math.max(0, paginaActual -1); renderAll(); });
      document.getElementById('nextPage').addEventListener('click', ()=> { const maxPage = Math.floor(Math.max(0, aplicarFiltrosYOrden().length -1) / porPagina); paginaActual = Math.min(maxPage, paginaActual + 1); renderAll(); });

      document.querySelectorAll('.btn-borrar').forEach(b => {
        b.addEventListener('click', (ev) => {
          const id = parseInt(ev.currentTarget.dataset.id,10);
          borrarNotificacion(id);
        });
      });
    }

    cargarNotificaciones();
  }

  /* ---------- Recordatorios (usa mismo LS store que Notificaciones) ---------- */
  function renderRecordatorios(){
    const LS_KEY = "growsync_comunicacion_v1";
    const PRIORIDAD_ICONOS = { alta: "fa-exclamation-circle", media: "fa-bell", baja: "fa-check-circle" };
    function readStore(){
      try { const raw = localStorage.getItem(LS_KEY); if(!raw){ const base={mensajes:[],pedidos:[],notificaciones:[],recordatorios:[]}; localStorage.setItem(LS_KEY, JSON.stringify(base)); return base;} return JSON.parse(raw);} catch(e){ const base={mensajes:[],pedidos:[],notificaciones:[],recordatorios:[]}; localStorage.setItem(LS_KEY, JSON.stringify(base)); return base;}
    }
    function writeStore(obj){ localStorage.setItem(LS_KEY, JSON.stringify(obj)); }
    function nextIdFor(arr, key='id_recordatorio'){ if(!arr || !arr.length) return 1; return Math.max(...arr.map(x => x[key] ?? x.id_recordatorio ?? 0)) + 1; }

    const SAMPLE = [
      { id_recordatorio: 1, mensaje: "Verificar fertilizantes y ph del suelo", fecha_limite: (()=>{const d=new Date(); d.setDate(d.getDate()+1); return d.toISOString().slice(0,10);})(), prioridad: "alta", completado:false },
      { id_recordatorio: 2, mensaje: "Reordenar macetas medianas", fecha_limite: (()=>{const d=new Date(); d.setDate(d.getDate()+5); return d.toISOString().slice(0,10);})(), prioridad: "media", completado:false },
      { id_recordatorio: 3, mensaje: "Capacitación: Manejo seguro de fertilizantes", fecha_limite: (()=>{const d=new Date(); d.setDate(d.getDate()+12); return d.toISOString().slice(0,10);})(), prioridad: "baja", completado:false },
      { id_recordatorio: 4, mensaje: "Revisar estado del pedido #2043", fecha_limite: (()=>{const d=new Date(); d.setDate(d.getDate()-1); return d.toISOString().slice(0,10);})(), prioridad: "media", completado:false }
    ];

    // init store
    const s = readStore();
    if(!s.recordatorios || !Array.isArray(s.recordatorios) || s.recordatorios.length === 0){
      s.recordatorios = SAMPLE;
      writeStore(s);
    }

    let recordatorios = readStore().recordatorios.slice();
    let filtro = 'todas';
    let modalVisible = false;

    function estaPorVencer(fecha){
      const hoy = new Date(); const fechaLimite = new Date(fecha); const diffDias = (fechaLimite - hoy) / (1000*60*60*24);
      return diffDias <= 2 && diffDias >= 0;
    }

    function persistAndSet(next){
      const st = readStore(); st.recordatorios = next; writeStore(st); recordatorios = next.slice(); renderAll();
    }

    function eliminarRecordatorio(id){
      if(!confirm('¿Seguro que deseas eliminar este recordatorio?')) return;
      const next = recordatorios.filter(r => r.id_recordatorio !== id);
      persistAndSet(next);
    }
    function marcarComoCompletado(id){
      const next = recordatorios.map(r => r.id_recordatorio === id ? {...r, completado:true} : r);
      persistAndSet(next);
    }
    function abrirModalAgregar(){ modalVisible = true; renderAll(); }
    function cerrarModal(){ modalVisible = false; renderAll(); }

    function agregarNuevo(e){
      e.preventDefault();
      const mensaje = document.getElementById('mensajeNuevo').value.trim();
      const fecha = document.getElementById('fechaNuevo').value;
      const prioridad = document.getElementById('prioridadNuevo').value;
      if(!mensaje || !fecha) return alert('Completa mensaje y fecha');
      const st = readStore();
      const id = nextIdFor(st.recordatorios || []);
      const nuevo = { id_recordatorio: id, mensaje, fecha_limite: fecha, prioridad, completado:false };
      const next = [...(st.recordatorios || []), nuevo];
      persistAndSet(next);
      modalVisible = false;
    }

    function renderAll(){
      const visibles = recordatorios.filter(r => filtro === 'todas' || r.prioridad === filtro);

      appEl.innerHTML = `
        <header class="d-flex justify-content-between align-items-center bg-success text-white p-3 mb-4" style="background-color:#236823">
          <h1>📋 Recordatorios</h1>
          <div>
            <a href="#/" class="text-white me-3 fw-bold text-decoration-none">Inicio</a>
            <a href="#/" class="text-white fw-bold text-decoration-none">Dashboard</a>
          </div>
        </header>

        <main class="container" style="max-width:1000px">
          <div class="filtros bg-white p-4 rounded shadow mb-4">
            <label class="form-label">Filtrar por prioridad:</label>
            <select id="prioridadFiltro" class="form-select">
              <option value="todas">Todas</option>
              <option value="alta">Alta</option>
              <option value="media">Media</option>
              <option value="baja">Baja</option>
            </select>
          </div>

          <div id="listaRecordatorios">
            ${visibles.length === 0 ? `<div class="alert alert-warning">No hay recordatorios con esa prioridad.</div>` : visibles.map(r => `
              <div class="recordatorio d-flex justify-content-between align-items-center flex-wrap mb-3 p-3 rounded shadow" style="background:${r.completado ? '#f0f0f0' : 'white'}; border-left:6px solid ${ r.prioridad === 'alta' ? 'red' : r.prioridad === 'media' ? 'orange' : 'green' }">
                <div class="texto flex-grow-1 pe-3">
                  <p class="mb-1"><i class="fas ${PRIORIDAD_ICONOS[r.prioridad]} me-2"></i><strong>${r.mensaje}</strong></p>
                  <small>📅 Fecha límite: ${r.fecha_limite} — Prioridad: ${r.prioridad.toUpperCase()}</small>
                  ${estaPorVencer(r.fecha_limite) && !r.completado ? `<div class="mt-2 alert alert-danger py-1 px-2 d-inline-block" style="font-size:0.9rem">⚠️ ¡Está por vencer!</div>` : ''}
                </div>
                <div class="acciones d-flex flex-column gap-2">
                  <button data-id="${r.id_recordatorio}" class="btn btn-success btn-sm btn-completar" ${r.completado ? 'disabled' : ''}>✔ Completado</button>
                  <button data-id="${r.id_recordatorio}" class="btn btn-danger btn-sm btn-eliminar">🗑️ Eliminar</button>
                </div>
              </div>
            `).join('')}
          </div>

          <button id="btnAgregarRecord" class="floating-btn btn btn-success" style="position:fixed;bottom:20px;right:20px;border-radius:50%;padding:15px;font-size:20px;box-shadow:0 4px 8px rgba(0,0,0,0.08)">+</button>

          <div id="modalRecord">
            ${modalVisible ? `
              <div class="modal show d-block" tabindex="-1" style="background-color:rgba(0,0,0,0.5)">
                <div class="modal-dialog"><div class="modal-content">
                  <div class="modal-header bg-success text-white"><h5 class="modal-title">Nuevo Recordatorio</h5>
                    <button type="button" class="btn-close" id="closeModalRec"></button>
                  </div>
                  <form id="formAddRec">
                    <div class="modal-body">
                      <div class="mb-3"><label class="form-label">Mensaje</label><input id="mensajeNuevo" class="form-control" required autofocus /></div>
                      <div class="mb-3"><label class="form-label">Fecha límite</label><input id="fechaNuevo" type="date" class="form-control" required /></div>
                      <div class="mb-3"><label class="form-label">Prioridad</label>
                        <select id="prioridadNuevo" class="form-select"><option value="alta">Alta</option><option value="media">Media</option><option value="baja">Baja</option></select>
                      </div>
                    </div>
                    <div class="modal-footer"><button class="btn btn-success w-100" type="submit">Agregar</button></div>
                  </form>
                </div></div>
              </div>
            ` : ''}
          </div>
        </main>
      `;

      // attach events
      document.getElementById('prioridadFiltro').value = filtro;
      document.getElementById('prioridadFiltro').addEventListener('change', (e)=>{ filtro = e.target.value; renderAll(); });
      document.getElementById('btnAgregarRecord').addEventListener('click', abrirModalAgregar);

      document.querySelectorAll('.btn-completar').forEach(b => { b.addEventListener('click', (ev)=>{ marcarComoCompletado(parseInt(ev.currentTarget.dataset.id,10)); }); });
      document.querySelectorAll('.btn-eliminar').forEach(b => { b.addEventListener('click', (ev)=>{ eliminarRecordatorio(parseInt(ev.currentTarget.dataset.id,10)); }); });

      if(modalVisible){
        document.getElementById('closeModalRec').addEventListener('click', cerrarModal);
        document.getElementById('formAddRec').addEventListener('submit', agregarNuevo);
      }
    }

    // initial render
    renderAll();
  }

  /* ---------- Reportes Internos ---------- */
  function renderReportes(){
    appEl.innerHTML = `
      <div class="container my-5">
        <div class="d-flex justify-content-between align-items-center mb-4">
          <h1 class="text-success">📊 Reportes de Comunicación</h1>
          <a href="#/" class="btn btn-outline-success fw-bold">Volver</a>
        </div>

        <div class="p-4 bg-white rounded shadow-sm mb-4">
          <h5 class="text-success mb-3">📈 Actividad por Tipo de Comunicación</h5>
          <canvas id="graficoComunicacion" height="120"></canvas>
        </div>

        <div class="p-4 bg-white rounded shadow-sm">
          <h5 class="text-success mb-3">📋 Resumen de Actividad Reciente</h5>
          <table class="table table-bordered">
            <thead class="table-success">
              <tr><th>Fecha</th><th>Tipo</th><th>Descripción</th></tr>
            </thead>
            <tbody>
              <tr><td>2025-04-10</td><td>Mensaje</td><td>Bienvenida enviada a nuevo colaborador</td></tr>
              <tr><td>2025-04-09</td><td>Notificación</td><td>Pedido #2043 preparado</td></tr>
              <tr><td>2025-04-08</td><td>Alerta</td><td>Mantenimiento programado comunicado</td></tr>
              <tr><td>2025-04-06</td><td>Mensaje</td><td>Invitación a evento del vivero</td></tr>
              <tr><td>2025-04-04</td><td>Notificación</td><td>Inventario actualizado</td></tr>
            </tbody>
          </table>
          <div class="d-flex gap-2">
            <button id="expExcel" class="btn btn-warning">📁 Exportar a Excel</button>
            <button id="expPdf" class="btn btn-warning">📄 Exportar a PDF</button>
          </div>
        </div>
      </div>
    `;

    // chart
    const ctx = document.getElementById('graficoComunicacion').getContext('2d');
    if(chartInstance) chartInstance.destroy();
    chartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Mensajes', 'Notificaciones', 'Alertas'],
        datasets: [{
          label: 'Cantidad',
          data: [8,5,3],
          backgroundColor: ['#2C5F2D', '#f2c94c', '#e74c3c'],
          borderWidth: 1
        }]
      },
      options: { responsive:true, plugins:{ legend:{ position:'bottom' } } }
    });

    document.getElementById('expExcel').addEventListener('click', ()=>alert('📁 Simulación de exportación a Excel (fachada)'));
    document.getElementById('expPdf').addEventListener('click', ()=>alert('📄 Simulación de exportación a PDF (fachada)'));
  }

  /* ---------- Router ---------- */
  async function router(){
    const hash = location.hash.replace('#','') || '/';
    if(hash === '/' || hash === '') await renderDashboard();
    else if(hash.startsWith('/mensajes')) renderEnviarMensaje();
    else if(hash.startsWith('/lista-mensajes')) renderListaMensajes();
    else if(hash.startsWith('/estado_pedidos')) await renderEstadoPedidos();
    else if(hash.startsWith('/notificaciones')) renderNotificaciones();
    else if(hash.startsWith('/historial')) renderHistorial();
    else if(hash.startsWith('/recordatorios')) renderRecordatorios();
    else if(hash.startsWith('/reportes')) renderReportes();
    else await renderDashboard(); // fallback
  }

  window.addEventListener('hashchange', router);
  window.addEventListener('load', router);
})();