// mockApi.js - simple localStorage-backed mock for mensajes, notificaciones y pedidos
const mockApi = (function(){
  const MSG_KEY = 'growsync_msgs_v1';
  const NOTI_KEY = 'growsync_notis_v1';
  const PED_KEY = 'growsync_pedidos_v1';

  function read(key, fallback){ try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch(e){ return fallback; } }
  function write(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

  // init sample data if empty
  if(!localStorage.getItem(MSG_KEY)){
    write(MSG_KEY, [
      { id:1, id_remitente:1, asunto:'Bienvenida', cuerpo:'Bienvenido al equipo', fecha: new Date(Date.now() - 3600*1000).toISOString() }
    ]);
  }
  if(!localStorage.getItem(NOTI_KEY)){
    write(NOTI_KEY, [
      { id:1, titulo:'Cierre por mantenimiento', nivel:'info', fecha: new Date(Date.now() - 2*3600*1000).toISOString() }
    ]);
  }
  if(!localStorage.getItem(PED_KEY)){
    write(PED_KEY, [
      { id_pedido: 1001, id_usuario:1, cliente:'Jardines S.A.', producto:'Orquídea - Phalaenopsis', total: 12000, id_estado:1, estado:'Pendiente', fecha: new Date(Date.now() - 86400000).toLocaleDateString() },
      { id_pedido: 1002, id_usuario:1, cliente:'Floristería La Rosa', producto:'Ramo Primavera', total: 8500, id_estado:2, estado:'En proceso', fecha: new Date().toLocaleDateString() }
    ]);
  }

  function nextId(arr, field){ if(!arr.length) return 1; return (arr[arr.length-1][field] || arr[arr.length-1].id || 0) + 1; }

  return {
    // Mensajes
    getMensajes: () => Promise.resolve(read(MSG_KEY, []).slice().reverse()), // mostrar último primero
    postMensaje: (msg) => {
      const arr = read(MSG_KEY, []);
      const id = nextId(arr, 'id');
      const nowIso = new Date().toISOString();
      const newMsg = { id, fecha: nowIso, ...msg };
      arr.push(newMsg);
      write(MSG_KEY, arr);
      return Promise.resolve(newMsg);
    },
    deleteMensaje: (id) => {
      try {
        let arr = read(MSG_KEY, []);
        const before = arr.length;
        arr = arr.filter(m => m.id !== id);
        write(MSG_KEY, arr);
        return Promise.resolve({ success: true, message: 'Mensaje eliminado (mock)', removed: before - arr.length });
      } catch(e){
        return Promise.reject(e);
      }
    },

    // Notificaciones (simple)
    getNotificaciones: () => Promise.resolve(read(NOTI_KEY, [])),
    postNotificacion: (n) => {
      const arr = read(NOTI_KEY, []);
      const id = nextId(arr, 'id');
      const newN = { id, ...n, fecha: new Date().toISOString() };
      arr.push(newN);
      write(NOTI_KEY, arr);
      return Promise.resolve(newN);
    },

    // Pedidos
    getPedidos: () => Promise.resolve(read(PED_KEY, [])),
    postPedido: (p) => {
      const arr = read(PED_KEY, []);
      const next = (arr.length ? (arr[arr.length-1].id_pedido + 1) : 1000);
      const estadoNombre = (id_estado) => id_estado === 1 ? 'Pendiente' : id_estado === 2 ? 'En proceso' : 'Enviado';
      const newP = { id_pedido: next, ...p, fecha: new Date().toLocaleDateString(), estado: estadoNombre(p.id_estado) };
      arr.unshift(newP);
      write(PED_KEY, arr);
      return Promise.resolve(newP);
    },
    putPedidoEstado: (id_pedido, nuevo_estado_id) => {
      const arr = read(PED_KEY, []);
      const idx = arr.findIndex(x => x.id_pedido === id_pedido);
      if(idx === -1) return Promise.reject(new Error('Pedido no encontrado'));
      const estadoNombre = (id_estado) => id_estado === 1 ? 'Pendiente' : id_estado === 2 ? 'En proceso' : 'Enviado';
      arr[idx].id_estado = nuevo_estado_id;
      arr[idx].estado = estadoNombre(nuevo_estado_id);
      write(PED_KEY, arr);
      return Promise.resolve(arr[idx]);
    }
  };
})();