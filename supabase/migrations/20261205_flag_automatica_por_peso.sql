-- Flag automática por peso da punição (substitui a regra de 20261204).
--
-- Mesma pessoa, mesmo motivo, mesma quantidade de pontos:
--   1 ponto  → flag a cada 3 ocorrências (3ª, 6ª, 9ª...)
--   2 pontos → flag a cada 2 ocorrências (2ª, 4ª, 6ª...)
--   3 pontos ou mais → flag já na 1ª (toda ocorrência)
--
-- Continua em gatilho no banco para valer em todo caminho de pontuação.
-- Se a flag falhar, o ponto é gravado mesmo assim.

CREATE OR REPLACE FUNCTION flag_automatica_3x_mesmo_motivo()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    qtd INTEGER;
    limite INTEGER;
BEGIN
    IF NEW.pontuacao IS NULL OR NEW.pontuacao < 1 THEN
        RETURN NEW;
    END IF;

    limite := CASE
        WHEN NEW.pontuacao = 1 THEN 3
        WHEN NEW.pontuacao = 2 THEN 2
        ELSE 1
    END;

    SELECT count(*) INTO qtd
    FROM ocorrencias
    WHERE colaborador_id = NEW.colaborador_id
      AND pontuacao = NEW.pontuacao
      AND lower(btrim(motivo)) = lower(btrim(NEW.motivo));

    IF qtd > 0 AND qtd % limite = 0 THEN
        BEGIN
            INSERT INTO flags (colaborador_id, cor, motivo)
            VALUES (
                NEW.colaborador_id,
                'amarela',
                CASE WHEN limite = 1
                    THEN 'Flag automática: punição de ' || NEW.pontuacao || ' pontos — "' || NEW.motivo || '"'
                    ELSE 'Flag automática: ' || qtd || 'ª ocorrência de ' || NEW.pontuacao || ' ponto' || CASE WHEN NEW.pontuacao > 1 THEN 's' ELSE '' END || ' pelo mesmo motivo — "' || NEW.motivo || '"'
                END
            );
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'flag_automatica_3x_mesmo_motivo: não foi possível criar a flag (%)', SQLERRM;
        END;
    END IF;

    RETURN NEW;
END;
$$;

-- O gatilho criado em 20261204 já aponta para esta função; recriado aqui só
-- para o script funcionar sozinho num banco que ainda não tinha a 20261204.
DROP TRIGGER IF EXISTS trg_flag_automatica_3x_mesmo_motivo ON ocorrencias;
CREATE TRIGGER trg_flag_automatica_3x_mesmo_motivo
    AFTER INSERT ON ocorrencias
    FOR EACH ROW
    EXECUTE FUNCTION flag_automatica_3x_mesmo_motivo();
