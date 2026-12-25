
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
import {conectar,cargar,N} from '../movil/datos.js';
import {TRAMO} from './config.js';
const sb=createClient(TRAMO.url,TRAMO.key,{auth:{storageKey:'cos-tramo',persistSession:true,autoRefreshToken:true}});
export const session=async()=>{const {data,error}=await sb.auth.getSession();if(error)throw error;return Boolean(data.session)};
const verify=async()=>{const {data,error}=await sb.rpc('es_dueno_finanzas');if(error||!data)throw Error('Esta vista requiere una sesión de propietario de Núcleo.');};
export async function login(username,password){const {data,error}=await sb.functions.invoke('login',{body:{username:username.trim().toLowerCase(),password}});if(error||!data?.session)throw Error('No se pudo iniciar sesión con esos datos.');const r=await sb.auth.setSession(data.session);if(r.error)throw r.error;await verify();}
const query=async(q)=>{try {const {data,error}=await q;if(error)return {rows:[],error:true};return {rows:data||[],error:false};}catch{return {rows:[],error:true};}};
export async function fetchOwner(month){
 await verify();conectar(sb);
 const start=month+'-01';const [y,m]=month.split('-').map(Number);const next=(m===12?(y+1)+'-01':y+'-'+String(m+1).padStart(2,'0'))+'-01';
 const [_,settle,inicio]=await Promise.all([cargar(), query(sb.from('settlements').select('id,employee_id,settlement_date,settlement_time,amount,kind,note').gte('settlement_date',start).lt('settlement_date',next).order('settlement_date',{ascending:false})),query(sb.from('cos_avisos').select('id,titulo,detalle,prioridad,created_at').order('created_at',{ascending:false}).limit(15))]);
 const listed=await Promise.all([
 query(sb.from('jobs').select('id,job_type,client_name,client_phone,pickup_point,dropoff_point,work_point,job_date,start_time,status,price_type,price_amount,closed_price,total_cost,encargado_id,details,created_at').order('job_date',{ascending:false})),
 query(sb.from('expenses').select('id,expense_type,description,amount,expense_date').order('expense_date',{ascending:false})),
 query(sb.from('profiles').select('id,full_name,role,account_status,is_active,deleted_at,salary_type,salary_rate,payment_method,hire_date'))
 ]);
 if(!listed[0].error)N.jobs=listed[0].rows;
 if(!listed[1].error)N.expenses=listed[1].rows;
 if(!listed[2].error)N.profiles=listed[2].rows;
 let payments=settle;
 if(settle.error)payments=await query(sb.from('settlements').select('id,employee_id,settlement_date,amount,kind,note').gte('settlement_date',start).lt('settlement_date',next).order('settlement_date',{ascending:false}));
 return {data:N,payments,news:inicio};
}
const catalog={
 notas:()=>sb.from('cos_notas').select('id,texto,tipo,para,created_at').order('created_at',{ascending:false}).limit(60),
 informes:()=>sb.from('cos_informes').select('*').order('created_at',{ascending:false}).limit(30),
 proyectos:()=>sb.from('cos_proyectos').select('*').order('orden').limit(50),
 agentes:()=>sb.from('cos_agentes').select('*').neq('estado','archivado').order('orden').limit(40),
 webs:()=>sb.schema('webby').from('sites').select('id,nombre,dominio').limit(30)
};
export async function readSection(key){if(!catalog[key])return {rows:[],error:true};await verify();return query(catalog[key]());}
