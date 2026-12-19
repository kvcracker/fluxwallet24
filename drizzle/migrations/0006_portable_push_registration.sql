CREATE OR REPLACE FUNCTION public.enqueue_notification_push() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE config public.push_dispatch_config;
BEGIN
 INSERT INTO public.push_deliveries(notification_id, device_id)
 SELECT NEW.id, d.id FROM public.push_devices d WHERE d.user_id = NEW.user_id AND d.updated_at > now() - interval '30 days';
 IF NOT FOUND THEN RETURN NEW; END IF;
 SELECT * INTO config FROM public.push_dispatch_config WHERE id = 1;
 IF FOUND THEN
  BEGIN
   PERFORM net.http_post(url := config.callback_url,
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || config.bearer_secret),
    body := jsonb_build_object('notificationId',NEW.id), timeout_milliseconds := 5000);
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
 END IF;
 RETURN NEW;
EXCEPTION WHEN OTHERS THEN RETURN NEW;
END $$;
CREATE FUNCTION public.register_wallet_push(_token text, _origin text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not signed in'; END IF;
 IF char_length(_token) NOT BETWEEN 20 AND 4096 THEN RAISE EXCEPTION 'Invalid token'; END IF;
 IF _origin NOT IN ('https://fluxwallet24.lovable.app','https://id-preview--c673b703-27ad-4d96-9e1b-40c33913fed9.lovable.app','http://localhost:8080') AND _origin !~ '^https://[a-z0-9-]+\.vercel\.app$' THEN RAISE EXCEPTION 'Unsupported push origin'; END IF;
 INSERT INTO public.push_devices(user_id,token,origin,updated_at) VALUES(auth.uid(),_token,_origin,now())
 ON CONFLICT(token) DO UPDATE SET user_id=auth.uid(),origin=_origin,updated_at=now();
END $$;
CREATE FUNCTION public.unregister_wallet_push(_token text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$
 DELETE FROM public.push_devices WHERE token=_token AND user_id=auth.uid() AND auth.uid() IS NOT NULL;
$$;
CREATE FUNCTION public.test_wallet_push(_token text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM public.push_devices WHERE user_id=auth.uid() AND token=_token) THEN RAISE EXCEPTION 'Enable this device first'; END IF;
 INSERT INTO public.notifications(user_id,kind,title,body) VALUES(auth.uid(),'info','Push notification test','Flux Wallet alerts are enabled on your device.');
END $$;
REVOKE ALL ON FUNCTION public.register_wallet_push(text,text), public.unregister_wallet_push(text), public.test_wallet_push(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.register_wallet_push(text,text), public.unregister_wallet_push(text), public.test_wallet_push(text) TO authenticated;