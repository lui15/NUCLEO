
/* La vista completa reutiliza los módulos originales, sin persistir sus acciones. */
(() => {
  const request = window.fetch.bind(window);
  const api = /^https:\/\/(?:cheyhtidyfthlgodzrhh|obdetimymgchgqnlxbew)\.supabase\.co$/;
  const denied = () => Promise.resolve(new Response(JSON.stringify({message:'Vista de solo lectura: abre Núcleo actual para guardar.'}),{status:403,headers:{'Content-Type':'application/json'}}));
  window.fetch = async (input, init={}) => {
    const target=new URL(typeof input==='string'||input instanceof URL?String(input):input.url, location.href);
    const method=String(init.method||(input instanceof Request?input.method:'GET')).toUpperCase();
    const path=target.pathname;
    if (method==='GET'||method==='HEAD') {
      if (path.startsWith('/functions/v1/')||path.startsWith('/rest/v1/rpc/')) return denied();
      return request(input,init);
    }
    if (method!=='POST'||!api.test(target.origin)) return denied();
    if (['/auth/v1/token','/functions/v1/login'].includes(path)) return request(input,init);
    if (path==='/functions/v1/payroll'){
      try{
        const body=typeof init.body==='string'?JSON.parse(init.body):(input instanceof Request?await input.clone().json():null);
        if(body?.action==='summary'&&typeof body.employee_id==='string')return request(input,init);
      }catch{}
    }
    return denied();
  };
})();
