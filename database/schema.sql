--
-- PostgreSQL database dump
--

\restrict qSPW2vLP5OOQc1O6G6mrhDGZgDRhrp1Jse0IgYhHPC36EHVdQzRbb6k3uKcuCrE

-- Dumped from database version 18.6
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: bs4; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA bs4;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: cod_settlements; Type: TABLE; Schema: bs4; Owner: -
--

CREATE TABLE bs4.cod_settlements (
    settlement_id bigint NOT NULL,
    shipment_id bigint NOT NULL,
    payment_id bigint NOT NULL,
    collected_amount numeric(18,0) NOT NULL,
    remitted_amount numeric(18,0) DEFAULT 0 NOT NULL,
    settlement_status character varying(20) DEFAULT 'COLLECTED'::character varying NOT NULL,
    collected_at timestamp with time zone DEFAULT now() NOT NULL,
    remitted_at timestamp with time zone,
    carrier_reference character varying(150),
    CONSTRAINT chk_cod_amount CHECK ((remitted_amount <= collected_amount)),
    CONSTRAINT chk_cod_settled CHECK ((((settlement_status)::text <> 'SETTLED'::text) OR ((remitted_amount = collected_amount) AND (remitted_at IS NOT NULL)))),
    CONSTRAINT cod_settlements_collected_amount_check CHECK ((collected_amount > (0)::numeric)),
    CONSTRAINT cod_settlements_remitted_amount_check CHECK ((remitted_amount >= (0)::numeric)),
    CONSTRAINT cod_settlements_settlement_status_check CHECK (((settlement_status)::text = ANY ((ARRAY['COLLECTED'::character varying, 'SETTLED'::character varying, 'DISPUTED'::character varying])::text[])))
);


--
-- Name: cod_settlements_settlement_id_seq; Type: SEQUENCE; Schema: bs4; Owner: -
--

ALTER TABLE bs4.cod_settlements ALTER COLUMN settlement_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME bs4.cod_settlements_settlement_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: customers; Type: TABLE; Schema: bs4; Owner: -
--

CREATE TABLE bs4.customers (
    customer_id bigint NOT NULL,
    full_name character varying(150) NOT NULL,
    email character varying(255) NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: customers_customer_id_seq; Type: SEQUENCE; Schema: bs4; Owner: -
--

ALTER TABLE bs4.customers ALTER COLUMN customer_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME bs4.customers_customer_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: orders; Type: TABLE; Schema: bs4; Owner: -
--

CREATE TABLE bs4.orders (
    order_id bigint NOT NULL,
    customer_id bigint NOT NULL,
    subtotal numeric(18,0) NOT NULL,
    shipping_fee numeric(18,0) NOT NULL,
    total_amount numeric(18,0) GENERATED ALWAYS AS ((subtotal + shipping_fee)) STORED,
    order_status character varying(20) DEFAULT 'NEW'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT orders_order_status_check CHECK (((order_status)::text = ANY ((ARRAY['NEW'::character varying, 'CONFIRMED'::character varying, 'SHIPPING'::character varying, 'DELIVERED'::character varying, 'CANCELLED'::character varying, 'RETURNED'::character varying])::text[]))),
    CONSTRAINT orders_shipping_fee_check CHECK ((shipping_fee >= (0)::numeric)),
    CONSTRAINT orders_subtotal_check CHECK ((subtotal >= (0)::numeric))
);


--
-- Name: orders_order_id_seq; Type: SEQUENCE; Schema: bs4; Owner: -
--

ALTER TABLE bs4.orders ALTER COLUMN order_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME bs4.orders_order_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: payment_status_history; Type: TABLE; Schema: bs4; Owner: -
--

CREATE TABLE bs4.payment_status_history (
    history_id bigint NOT NULL,
    payment_id bigint NOT NULL,
    old_status character varying(20),
    new_status character varying(20) NOT NULL,
    event_key character varying(150),
    event_type character varying(50) DEFAULT 'STATUS_CHANGE'::character varying NOT NULL,
    event_payload jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT chk_history_new_status CHECK (((new_status)::text = ANY ((ARRAY['PENDING'::character varying, 'SUCCESS'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying, 'COLLECTED'::character varying, 'SETTLED'::character varying, 'REFUNDED'::character varying])::text[]))),
    CONSTRAINT chk_history_old_status CHECK (((old_status IS NULL) OR ((old_status)::text = ANY ((ARRAY['PENDING'::character varying, 'SUCCESS'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying, 'COLLECTED'::character varying, 'SETTLED'::character varying, 'REFUNDED'::character varying])::text[]))))
);


--
-- Name: payment_status_history_history_id_seq; Type: SEQUENCE; Schema: bs4; Owner: -
--

ALTER TABLE bs4.payment_status_history ALTER COLUMN history_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME bs4.payment_status_history_history_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: payments; Type: TABLE; Schema: bs4; Owner: -
--

CREATE TABLE bs4.payments (
    payment_id bigint NOT NULL,
    order_id bigint NOT NULL,
    payment_method character varying(20) NOT NULL,
    payment_status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    amount numeric(18,0) NOT NULL,
    request_code character varying(100) NOT NULL,
    gateway_transaction_code character varying(150),
    paid_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT payments_amount_check CHECK ((amount > (0)::numeric)),
    CONSTRAINT payments_payment_method_check CHECK (((payment_method)::text = ANY ((ARRAY['COD'::character varying, 'ONLINE'::character varying])::text[]))),
    CONSTRAINT payments_payment_status_check CHECK (((payment_status)::text = ANY ((ARRAY['PENDING'::character varying, 'SUCCESS'::character varying, 'FAILED'::character varying, 'CANCELLED'::character varying, 'COLLECTED'::character varying, 'SETTLED'::character varying, 'REFUNDED'::character varying])::text[])))
);


--
-- Name: payments_payment_id_seq; Type: SEQUENCE; Schema: bs4; Owner: -
--

ALTER TABLE bs4.payments ALTER COLUMN payment_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME bs4.payments_payment_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: refunds; Type: TABLE; Schema: bs4; Owner: -
--

CREATE TABLE bs4.refunds (
    refund_id bigint NOT NULL,
    payment_id bigint NOT NULL,
    refund_amount numeric(18,0) NOT NULL,
    refund_status character varying(20) DEFAULT 'PENDING'::character varying NOT NULL,
    reason text NOT NULL,
    gateway_refund_code character varying(150),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    CONSTRAINT chk_refund_completed CHECK ((((refund_status)::text <> 'SUCCESS'::text) OR (completed_at IS NOT NULL))),
    CONSTRAINT refunds_refund_amount_check CHECK ((refund_amount > (0)::numeric)),
    CONSTRAINT refunds_refund_status_check CHECK (((refund_status)::text = ANY ((ARRAY['PENDING'::character varying, 'SUCCESS'::character varying, 'FAILED'::character varying])::text[])))
);


--
-- Name: refunds_refund_id_seq; Type: SEQUENCE; Schema: bs4; Owner: -
--

ALTER TABLE bs4.refunds ALTER COLUMN refund_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME bs4.refunds_refund_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: shipments; Type: TABLE; Schema: bs4; Owner: -
--

CREATE TABLE bs4.shipments (
    shipment_id bigint NOT NULL,
    order_id bigint NOT NULL,
    partner_id bigint NOT NULL,
    tracking_code character varying(100) NOT NULL,
    shipping_status character varying(20) DEFAULT 'READY'::character varying NOT NULL,
    handed_over_at timestamp with time zone,
    delivered_at timestamp with time zone,
    returned_at timestamp with time zone,
    status_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT shipments_shipping_status_check CHECK (((shipping_status)::text = ANY ((ARRAY['READY'::character varying, 'HANDED_OVER'::character varying, 'IN_TRANSIT'::character varying, 'DELIVERED'::character varying, 'FAILED'::character varying, 'RETURNED'::character varying])::text[])))
);


--
-- Name: shipments_shipment_id_seq; Type: SEQUENCE; Schema: bs4; Owner: -
--

ALTER TABLE bs4.shipments ALTER COLUMN shipment_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME bs4.shipments_shipment_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: shipping_partners; Type: TABLE; Schema: bs4; Owner: -
--

CREATE TABLE bs4.shipping_partners (
    partner_id bigint NOT NULL,
    partner_name character varying(150) NOT NULL,
    contact_phone character varying(20),
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: shipping_partners_partner_id_seq; Type: SEQUENCE; Schema: bs4; Owner: -
--

ALTER TABLE bs4.shipping_partners ALTER COLUMN partner_id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME bs4.shipping_partners_partner_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: cod_settlements cod_settlements_payment_id_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.cod_settlements
    ADD CONSTRAINT cod_settlements_payment_id_key UNIQUE (payment_id);


--
-- Name: cod_settlements cod_settlements_pkey; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.cod_settlements
    ADD CONSTRAINT cod_settlements_pkey PRIMARY KEY (settlement_id);


--
-- Name: cod_settlements cod_settlements_shipment_id_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.cod_settlements
    ADD CONSTRAINT cod_settlements_shipment_id_key UNIQUE (shipment_id);


--
-- Name: customers customers_email_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.customers
    ADD CONSTRAINT customers_email_key UNIQUE (email);


--
-- Name: customers customers_pkey; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.customers
    ADD CONSTRAINT customers_pkey PRIMARY KEY (customer_id);


--
-- Name: orders orders_pkey; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.orders
    ADD CONSTRAINT orders_pkey PRIMARY KEY (order_id);


--
-- Name: payment_status_history payment_status_history_pkey; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.payment_status_history
    ADD CONSTRAINT payment_status_history_pkey PRIMARY KEY (history_id);


--
-- Name: payments payments_gateway_transaction_code_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.payments
    ADD CONSTRAINT payments_gateway_transaction_code_key UNIQUE (gateway_transaction_code);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (payment_id);


--
-- Name: payments payments_request_code_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.payments
    ADD CONSTRAINT payments_request_code_key UNIQUE (request_code);


--
-- Name: refunds refunds_gateway_refund_code_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.refunds
    ADD CONSTRAINT refunds_gateway_refund_code_key UNIQUE (gateway_refund_code);


--
-- Name: refunds refunds_payment_id_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.refunds
    ADD CONSTRAINT refunds_payment_id_key UNIQUE (payment_id);


--
-- Name: refunds refunds_pkey; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.refunds
    ADD CONSTRAINT refunds_pkey PRIMARY KEY (refund_id);


--
-- Name: shipments shipments_order_id_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.shipments
    ADD CONSTRAINT shipments_order_id_key UNIQUE (order_id);


--
-- Name: shipments shipments_pkey; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.shipments
    ADD CONSTRAINT shipments_pkey PRIMARY KEY (shipment_id);


--
-- Name: shipments shipments_tracking_code_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.shipments
    ADD CONSTRAINT shipments_tracking_code_key UNIQUE (tracking_code);


--
-- Name: shipping_partners shipping_partners_partner_name_key; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.shipping_partners
    ADD CONSTRAINT shipping_partners_partner_name_key UNIQUE (partner_name);


--
-- Name: shipping_partners shipping_partners_pkey; Type: CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.shipping_partners
    ADD CONSTRAINT shipping_partners_pkey PRIMARY KEY (partner_id);


--
-- Name: ix_payment_history_payment_id; Type: INDEX; Schema: bs4; Owner: -
--

CREATE INDEX ix_payment_history_payment_id ON bs4.payment_status_history USING btree (payment_id, created_at);


--
-- Name: ux_bs4_payment_request_code; Type: INDEX; Schema: bs4; Owner: -
--

CREATE UNIQUE INDEX ux_bs4_payment_request_code ON bs4.payments USING btree (request_code);


--
-- Name: ux_bs4_payments_one_active_per_order; Type: INDEX; Schema: bs4; Owner: -
--

CREATE UNIQUE INDEX ux_bs4_payments_one_active_per_order ON bs4.payments USING btree (order_id) WHERE ((payment_status)::text = ANY ((ARRAY['PENDING'::character varying, 'SUCCESS'::character varying, 'COLLECTED'::character varying, 'SETTLED'::character varying])::text[]));


--
-- Name: ux_payment_history_event_key; Type: INDEX; Schema: bs4; Owner: -
--

CREATE UNIQUE INDEX ux_payment_history_event_key ON bs4.payment_status_history USING btree (event_key) WHERE (event_key IS NOT NULL);


--
-- Name: cod_settlements fk_cod_payment; Type: FK CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.cod_settlements
    ADD CONSTRAINT fk_cod_payment FOREIGN KEY (payment_id) REFERENCES bs4.payments(payment_id);


--
-- Name: cod_settlements fk_cod_shipment; Type: FK CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.cod_settlements
    ADD CONSTRAINT fk_cod_shipment FOREIGN KEY (shipment_id) REFERENCES bs4.shipments(shipment_id);


--
-- Name: payment_status_history fk_history_payment; Type: FK CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.payment_status_history
    ADD CONSTRAINT fk_history_payment FOREIGN KEY (payment_id) REFERENCES bs4.payments(payment_id);


--
-- Name: orders fk_orders_customers; Type: FK CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.orders
    ADD CONSTRAINT fk_orders_customers FOREIGN KEY (customer_id) REFERENCES bs4.customers(customer_id);


--
-- Name: payments fk_payments_orders; Type: FK CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.payments
    ADD CONSTRAINT fk_payments_orders FOREIGN KEY (order_id) REFERENCES bs4.orders(order_id);


--
-- Name: refunds fk_refunds_payments; Type: FK CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.refunds
    ADD CONSTRAINT fk_refunds_payments FOREIGN KEY (payment_id) REFERENCES bs4.payments(payment_id);


--
-- Name: shipments fk_shipments_orders; Type: FK CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.shipments
    ADD CONSTRAINT fk_shipments_orders FOREIGN KEY (order_id) REFERENCES bs4.orders(order_id);


--
-- Name: shipments fk_shipments_partners; Type: FK CONSTRAINT; Schema: bs4; Owner: -
--

ALTER TABLE ONLY bs4.shipments
    ADD CONSTRAINT fk_shipments_partners FOREIGN KEY (partner_id) REFERENCES bs4.shipping_partners(partner_id);


--
-- PostgreSQL database dump complete
--

\unrestrict qSPW2vLP5OOQc1O6G6mrhDGZgDRhrp1Jse0IgYhHPC36EHVdQzRbb6k3uKcuCrE

