COPY "auth"."users" ("id", "email", "encrypted_password") FROM stdin;
00000000-0000-0000-0000-000000000001	a@exemple.invalid	$2a$10$abc
\.

COPY "auth"."identities" ("id", "user_id") FROM stdin;
00000000-0000-0000-0000-0000000000aa	00000000-0000-0000-0000-000000000001
\.

