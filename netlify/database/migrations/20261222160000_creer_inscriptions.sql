CREATE TABLE inscriptions (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  numero     text NOT NULL UNIQUE,
  prenom     text NOT NULL,
  nom        text NOT NULL,
  courriel   text NOT NULL UNIQUE CHECK (courriel = lower(courriel)),
  telephone  text,
  cree_le    timestamptz NOT NULL DEFAULT now()
);
