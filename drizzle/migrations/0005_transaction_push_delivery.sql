CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
CREATE TABLE public.push_devices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 token text NOT NULL UNIQUE CHECK (char_length(token) BETWEEN 20 AND 4096),
 origin text NOT NULL CHECK (origin ~ '^https?://[^/]+$'),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX push_devices_user_idx ON public.push_devices(user_id, updated_at DESC);
GRANT DELETE ON public.push_devices TO authenticated;
GRANT ALL ON public.push_devices TO service_role;
ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners revoke their push devices" ON public.push_devices FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));
CREATE TABLE public.push_dispatch_config (
 id integer PRIMARY KEY CHECK (id = 1),
 callback_url text NOT NULL CHECK (callback_url ~ '^https://'),
 bearer_secret text NOT NULL
);
GRANT ALL ON public.push_dispatch_config TO service_role;
ALTER TABLE public.push_dispatch_config ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.push_deliveries (
 notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
 device_id uuid NOT NULL REFERENCES public.push_devices(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed')),
 attempts integer NOT NULL DEFAULT 0,
 claimed_at timestamptz,
 sent_at timestamptz,
 error_code text,
 PRIMARY KEY (notification_id, device_id)
);
CREATE INDEX push_deliveries_device_idx ON public.push_deliveries(device_id);
GRANT ALL ON public.push_deliveries TO service_role;
ALTER TABLE public.push_deliveries ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.enqueue_notification_push() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE config public.push_dispatch_config;
BEGIN
 INSERT INTO public.push_deliveries(notification_id, device_id)
 SELECT NEW.id, d.id FROM public.push_devices d WHERE d.user_id = NEW.user_id AND d.updated_at > now() - interval '30 days';
 IF NOT FOUND THEN RETURN NEW; END IF;
 SELECT * INTO config FROM public.push_dispatch_config WHERE id = 1;
 IF FOUND THEN
  PERFORM net.http_post(url := config.callback_url,
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || config.bearer_secret),
    body := jsonb_build_object('notificationId',NEW.id), timeout_milliseconds := 5000);
 END IF;
 RETURN NEW;
EXCEPTION WHEN OTHERS THEN
 -- Push availability must never roll back a wallet transfer.
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.enqueue_notification_push() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notification_push_after_insert AFTER INSERT ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.enqueue_notification_push();
CREATE FUNCTION public.claim_notification_push(_notification_id uuid)
RETURNS TABLE(device_id uuid, token text, origin text, title text, body text, tx_id uuid)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
 WITH claimed AS (
  UPDATE public.push_deliveries p SET status='sending', claimed_at=now(), attempts=attempts+1
  WHERE p.notification_id=_notification_id AND p.attempts<3 AND
   (p.status IN ('pending','failed') OR (p.status='sending' AND p.claimed_at<now()-interval '5 minutes'))
  RETURNING p.device_id
 )
 SELECT d.id,d.token,d.origin,n.title,n.body,n.tx_id
 FROM claimed c JOIN public.push_devices d ON d.id=c.device_id
 JOIN public.notifications n ON n.id=_notification_id AND n.user_id=d.user_id
 WHERE d.updated_at>now()-interval '30 days';
$$;
REVOKE ALL ON FUNCTION public.claim_notification_push(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_notification_push(uuid) TO service_role;