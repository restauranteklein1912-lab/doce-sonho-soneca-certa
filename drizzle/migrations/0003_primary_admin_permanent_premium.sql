-- 1. Concede o papel de administrador permanente à conta principal
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM auth.users
WHERE id = '2941071b-99ec-4ccb-9007-d989880549ee'::uuid
ON CONFLICT (user_id, role) DO NOTHING;

-- 2. Ativa o acesso Premium vitalício (sem data de expiração) no perfil da conta principal
UPDATE public.profiles
SET is_premium = true,
    premium_until = NULL
WHERE id = '2941071b-99ec-4ccb-9007-d989880549ee'::uuid;

-- 3. Garante que a função is_premium() sempre libere acesso para contas com papel admin
CREATE OR REPLACE FUNCTION public.is_premium(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT public.has_role(_user_id, 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE id = _user_id
        AND is_premium
        AND (premium_until IS NULL OR premium_until > now())
    )
$function$;