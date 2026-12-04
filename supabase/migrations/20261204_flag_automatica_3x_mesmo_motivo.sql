-- Flag automática: a cada 3 ocorrências de 1 ponto pelo MESMO motivo, o
-- colaborador recebe uma flag (amarela) sozinho, sem ninguém precisar clicar
-- em "Aplicar Flag".
--
-- Fica no banco (gatilho em ocorrencias) e não no app de propósito: ponto
-- entra por vários caminhos (Adicionar Pontuação, aprovação de pendentes,
-- confirmação de pré-pontuação, reuniões, PIPJ) e todos passam por aqui.
--
-- Conta na 3ª, 6ª, 9ª... ocorrência daquele motivo — uma flag por trio.
-- Se a flag falhar por qualquer motivo, o ponto continua sendo gravado
-- normalmente (a exceção é engolida com um aviso no log).

CREATE OR REPLACE FUNCTION flag_automatica_3x_mesmo_motivo()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    qtd INTEGER;
BEGIN
    IF NEW.pontuacao IS DISTINCT FROM 1 THEN
        RETURN NEW;
    END IF;

    SELECT count(*) INTO qtd
    FROM ocorrencias
    WHERE colaborador_id = NEW.colaborador_id
      AND pontuacao = 1
      AND lower(btrim(motivo)) = lower(btrim(NEW.motivo));

    IF qtd > 0 AND qtd % 3 = 0 THEN
        BEGIN
            INSERT INTO flags (colaborador_id, cor, motivo)
            VALUES (
                NEW.colaborador_id,
                'amarela',
                'Flag automática: ' || qtd || 'ª ocorrência de 1 ponto pelo mesmo motivo — "' || NEW.motivo || '"'
            );
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'flag_automatica_3x_mesmo_motivo: não foi possível criar a flag (%)', SQLERRM;
        END;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_flag_automatica_3x_mesmo_motivo ON ocorrencias;
CREATE TRIGGER trg_flag_automatica_3x_mesmo_motivo
    AFTER INSERT ON ocorrencias
    FOR EACH ROW
    EXECUTE FUNCTION flag_automatica_3x_mesmo_motivo();
