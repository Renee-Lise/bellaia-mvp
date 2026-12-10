CREATE TABLE auth.users (id uuid NOT NULL, email text, encrypted_password text);
CREATE TABLE auth.identities (id uuid NOT NULL, user_id uuid);
ALTER TABLE ONLY auth.users ADD CONSTRAINT users_pkey PRIMARY KEY (id);
ALTER TABLE ONLY auth.identities ADD CONSTRAINT identities_pkey PRIMARY KEY (id);
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
