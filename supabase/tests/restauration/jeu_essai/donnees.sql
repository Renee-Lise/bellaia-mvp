COPY "auth"."users" ("id", "email", "encrypted_password") FROM stdin;
00000000-0000-0000-0000-000000000001	a@exemple.invalid	$2a$10$abc
\.

COPY "auth"."identities" ("id", "user_id") FROM stdin;
00000000-0000-0000-0000-0000000000aa	00000000-0000-0000-0000-000000000001
\.

COPY "public"."profiles" ("id", "prenom", "role") FROM stdin;
00000000-0000-0000-0000-000000000001	F	fondatrice
\.

COPY "public"."bsh_salons" ("id") FROM stdin;
1
2
\.

COPY "storage"."vector_indexes" ("id") FROM stdin;
\.

COPY "storage"."s3_multipart_uploads" ("id") FROM stdin;
\.

COPY "storage"."s3_multipart_uploads_parts" ("id") FROM stdin;
\.

COPY "storage"."lifecycle_abandoned_artifacts" ("id") FROM stdin;
\.

COPY "storage"."buckets_vectors" ("id") FROM stdin;
\.

COPY "storage"."buckets_analytics" ("id") FROM stdin;
\.

COPY "storage"."bucket_lifecycle_states" ("id") FROM stdin;
\.

