ALTER TABLE inscriptions
  ADD COLUMN tarte_numero      smallint UNIQUE,
  ADD COLUMN tarte_nom         text,
  ADD COLUMN tarte_ingredients text,
  ADD COLUMN tarte_allergenes  text;

CREATE TABLE notes (
  inscription_id integer NOT NULL REFERENCES inscriptions (id) ON DELETE CASCADE,
  jure           text NOT NULL,
  gout           numeric(3,1) NOT NULL CHECK (gout BETWEEN 0 AND 8),
  cuisson        numeric(3,1) NOT NULL CHECK (cuisson BETWEEN 0 AND 5),
  presentation   numeric(3,1) NOT NULL CHECK (presentation BETWEEN 0 AND 4),
  originalite    numeric(3,1) NOT NULL CHECK (originalite BETWEEN 0 AND 3),
  avis           text NOT NULL,
  PRIMARY KEY (inscription_id, jure)
);

-- Une seule ligne : l'état de la notation.
CREATE TABLE notation (
  id             boolean PRIMARY KEY DEFAULT true CHECK (id),
  close          boolean NOT NULL DEFAULT false,
  jures_absents  text[] NOT NULL DEFAULT '{}'
);
INSERT INTO notation DEFAULT VALUES;

-- Essais de code ratés. L'adresse IP n'est pas gardée, seulement une empreinte.
CREATE TABLE essais (
  empreinte text NOT NULL,
  le        timestamptz NOT NULL DEFAULT now()
);
