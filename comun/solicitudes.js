// Las solicitudes usan la sesión de Núcleo. La base externa sigue privada.
const COLUMNAS = 'id,source,name,phone,email,service,description,details,created_at,reviewed_at';
const errorSol = (mensaje,codigo) => Object.assign(new Error(mensaje),{codigo});
export function crearAccesoSolicitudes(tramo, sol) {
  let via = null, verificacion = 0;
  async function puente(body) {
    const {data,error} = await tramo.functions.invoke('solicitudes',{body});
    if(error) {
      const http = error.context?.status;
      if(http===401||http===403) throw errorSol('La sesión actual no tiene acceso a Solicitudes.','prohibido');
      if(!http||http===404||http===503) throw errorSol('La conexión de Solicitudes con Núcleo aún no está disponible.','sin-puente');
      throw errorSol('No se pudo completar la consulta de Solicitudes.','error');
    }
    if(!data?.ok) throw errorSol('No se pudo completar la consulta de Solicitudes.','error');
    return data;
  }
  async function accesoGuardado() {
    // Solo reutiliza una sesión anterior si Núcleo comprueba que es el titular.
    // Nunca se piden, transfieren ni guardan contraseñas nuevas desde aquí.
    const {data:dueno,error} = await tramo.rpc('es_dueno_finanzas');
    if(error||dueno!==true) return false;
    const {data:s} = await sol.auth.getSession();
    if(!s?.session) return false;
    const {data:u,error:e} = await sol.auth.getUser();
    return !e && !!u?.user;
  }
  async function listar() {
    const op=++verificacion;
    try {
      const r=await puente({accion:'listar'});
      if(!Array.isArray(r.requests)) throw errorSol('No pude leer las solicitudes.','error');
      if(op===verificacion) via='puente';
      return r.requests;
    } catch (e) {
      if(op===verificacion) via=null;
      if(e.codigo!=='sin-puente' || !await accesoGuardado()) throw e;
      const todas=[];
      for(let i=0;;i+=250) {
        const {data,error}=await sol.from('requests').select(COLUMNAS).order('created_at',{ascending:false}).order('id').range(i,i+249);
        if(error) throw errorSol('No pude leer las solicitudes guardadas.','error');
        todas.push(...(data||[]));
        if(!data||data.length<250) break;
      }
      if(op===verificacion) via='guardada';
      return todas;
    }
  }
  async function cambiar(accion,id,si) {
    if(via==='puente') return puente({accion,id,...(accion==='revisar'?{si:!!si}:{})});
    if(via!=='guardada'||!await accesoGuardado()) throw errorSol('Solicitudes no está conectada en esta sesión.','sin-puente');
    const tabla=sol.from('requests');
    const reviewed_at=si===false ? null : new Date().toISOString();
    const op=accion==='revisar'?tabla.update({reviewed_at}):tabla.delete();
    const {error}=await op.eq('id',id);
    if(error) throw errorSol('No se pudo guardar el cambio.','error');
    return {ok:true,reviewed_at};
  }
  return {listar, modo:()=>via, revisar:(id,si=true)=>cambiar('revisar',id,si),borrar:id=>cambiar('borrar',id)};
}
