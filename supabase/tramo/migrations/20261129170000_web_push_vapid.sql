-- =====================================================================
-- Avisos para la app web instalada (iPhone sin App Store, Android, PC).
-- La clave privada VAPID se guarda en Vault con el nombre
-- 'tramo_vapid_private' (JWK). No va en el repositorio: se crea aparte con
--   select vault.create_secret('<jwk>', 'tramo_vapid_private');
-- Solo la Edge Function send-push (service_role) puede leerla.
-- =====================================================================
create or replace function public.tramo_vapid_keys()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_jwk jsonb;
begin
  select decrypted_secret::jsonb into v_jwk
    from vault.decrypted_secrets
   where name = 'tramo_vapid_private'
   limit 1;

  if v_jwk is null then
    return null;
  end if;

  return jsonb_build_object(
    'privateJwk', v_jwk,
    -- Clave pública en bruto (0x04 || x || y) en base64url
    'publicKey', 'BGTaA9oAHtOXmirhAcB1dzGVI9vfFQ7wHVR3eKi_e7f2y00feHG7aSXVShT6NiKKmVtStz8rCJH4BCtHIDY-ju0',
    'subject', 'mailto:avisos@tramo.app'
  );
end;
$$;

revoke all on function public.tramo_vapid_keys() from public, anon, authenticated;
grant execute on function public.tramo_vapid_keys() to service_role;
