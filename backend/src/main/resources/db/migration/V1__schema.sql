CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE regions (
 id varchar(20) PRIMARY KEY,
 name varchar(100) NOT NULL,
 code_system varchar(50) NOT NULL,
 boundary geometry(MultiPolygon,4326),
 reference_date date,
 source text NOT NULL DEFAULT ''
);
CREATE INDEX regions_boundary_idx ON regions USING gist(boundary);
INSERT INTO regions(id,name,code_system) VALUES
 ('4128157600','삼송1동','MOIS_ADMIN_10'),('4128157700','삼송2동','MOIS_ADMIN_10'),('4128152000','원신동','MOIS_ADMIN_10');
CREATE TABLE stores (
 id uuid PRIMARY KEY,
 region_id varchar(20) REFERENCES regions(id),
 name varchar(200) NOT NULL,
 category varchar(100) NOT NULL,
 address text NOT NULL,
 building text,
 floor varchar(100),
 unit varchar(100),
 location geometry(Point,4326) NOT NULL,
 chain_status varchar(20) NOT NULL DEFAULT 'unknown' CHECK(chain_status IN ('independent','chain','unknown')),
 operation varchar(20) NOT NULL DEFAULT 'unknown' CHECK(operation IN ('direct','franchise','unknown')),
 brand varchar(200),
 phone varchar(100),
 hours text,
 description text NOT NULL DEFAULT '',
 source text NOT NULL DEFAULT '',
 checked_at date,
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 CHECK (chain_status = 'chain' OR operation = 'unknown')
);
CREATE INDEX stores_location_idx ON stores USING gist(location);
CREATE INDEX stores_region_idx ON stores(region_id) WHERE active;
-- Source identity is separate from the stable store ID. Imports preserve curated fields.
CREATE TABLE source_records (
 provider varchar(100) NOT NULL,
 external_id varchar(200) NOT NULL,
 store_id uuid NOT NULL REFERENCES stores(id),
 payload jsonb NOT NULL,
 collected_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(provider,external_id)
);
CREATE TABLE classification_evidence (
 id uuid PRIMARY KEY,
 store_id uuid NOT NULL REFERENCES stores(id),
 source_url text NOT NULL,
 decision text NOT NULL,
 reference_date date,
 verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE reviews (
 id uuid PRIMARY KEY,
 store_id uuid NOT NULL REFERENCES stores(id),
 nickname varchar(30) NOT NULL,
 content varchar(2000) NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 status varchar(20) NOT NULL DEFAULT 'published' CHECK(status IN ('published','hidden'))
);
CREATE INDEX reviews_store_idx ON reviews(store_id,created_at DESC);
CREATE TABLE change_requests (
 id uuid PRIMARY KEY,
 store_id uuid NOT NULL REFERENCES stores(id),
 kind varchar(30) NOT NULL CHECK(kind IN ('correction','closed','classification')),
 content varchar(2000) NOT NULL,
 status varchar(20) NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_at timestamptz NOT NULL DEFAULT now()
);
