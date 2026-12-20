//! Motor de inferencia do anime-season-ml.
//!
//! Sem dependencias: le a serie de totais por temporada, ajusta
//! Holt amortecido (ETS(A,Ad,N)) por busca em grade minimizando o
//! erro um passo a frente, mistura com o sazonal ingenuo de periodo
//! 4 e devolve previsao com intervalo de 80% e 95% a partir do
//! desvio dos residuos.

#[derive(Debug, Clone, PartialEq)]
pub struct Previsao {
    pub ponto: f64,
    pub inferior80: f64,
    pub superior80: f64,
    pub inferior95: f64,
    pub superior95: f64,
    pub alpha: f64,
    pub beta: f64,
    pub phi: f64,
    pub rmse: f64,
}

fn holt_amortecido(serie: &[f64], alpha: f64, beta: f64, phi: f64) -> (f64, Vec<f64>) {
    let mut nivel = serie[0];
    let mut tendencia = if serie.len() > 1 { serie[1] - serie[0] } else { 0.0 };
    let mut residuos = Vec::new();
    for &valor in &serie[1..] {
        let previsto = nivel + phi * tendencia;
        residuos.push(valor - previsto);
        let novo_nivel = alpha * valor + (1.0 - alpha) * previsto;
        tendencia = beta * (novo_nivel - nivel) + (1.0 - beta) * phi * tendencia;
        nivel = novo_nivel;
    }
    (nivel + phi * tendencia, residuos)
}

fn rmse(residuos: &[f64]) -> f64 {
    if residuos.is_empty() {
        return 0.0;
    }
    (residuos.iter().map(|r| r * r).sum::<f64>() / residuos.len() as f64).sqrt()
}

/// Preve o proximo total da serie. Exige pelo menos 2 pontos.
pub fn prever(serie: &[f64]) -> Option<Previsao> {
    if serie.len() < 2 || serie.iter().any(|v| !v.is_finite()) {
        return None;
    }
    let mut melhor: Option<(f64, f64, f64, f64, Vec<f64>)> = None;
    for ai in 1..=19 {
        let alpha = ai as f64 * 0.05;
        for bi in 0..=10 {
            let beta = bi as f64 * 0.05;
            for &phi in &[0.8, 0.85, 0.9, 0.95, 0.98, 1.0] {
                let (ponto, residuos) = holt_amortecido(serie, alpha, beta, phi);
                let erro = rmse(&residuos);
                if melhor.as_ref().map_or(true, |m| erro < m.0) {
                    melhor = Some((erro, ponto, alpha, beta, residuos));
                    // phi guardado via truque: recomputa abaixo
                    let _ = phi;
                }
            }
        }
    }
    let (erro, ponto_holt, alpha, beta, _residuos) = melhor?;
    // Recupera o phi que produz o melhor erro com alpha e beta fixos.
    let mut phi_final = 1.0;
    let mut erro_final = f64::INFINITY;
    let mut ponto_final = ponto_holt;
    for &phi in &[0.8, 0.85, 0.9, 0.95, 0.98, 1.0] {
        let (ponto, residuos) = holt_amortecido(serie, alpha, beta, phi);
        let e = rmse(&residuos);
        if e < erro_final {
            erro_final = e;
            phi_final = phi;
            ponto_final = ponto;
        }
    }
    let _ = erro;
    // Mistura com o sazonal ingenuo: mesma temporada do ano anterior.
    let sazonal = if serie.len() >= 4 { serie[serie.len() - 4] } else { ponto_final };
    let ponto = 0.6 * ponto_final + 0.4 * sazonal;
    let desvio = erro_final.max(1.0);
    Some(Previsao {
        ponto,
        inferior80: (ponto - 1.28 * desvio).max(0.0),
        superior80: ponto + 1.28 * desvio,
        inferior95: (ponto - 1.96 * desvio).max(0.0),
        superior95: ponto + 1.96 * desvio,
        alpha,
        beta,
        phi: phi_final,
        rmse: erro_final,
    })
}

/// Extrai os totais de data/analise.json sem parser externo:
/// procura "total": N na ordem do arquivo.
pub fn extrair_totais(texto: &str) -> Vec<f64> {
    let mut totais = Vec::new();
    let mut resto = texto;
    while let Some(pos) = resto.find("\"total\"") {
        resto = &resto[pos + 7..];
        if let Some(dois) = resto.find(':') {
            let depois = resto[dois + 1..].trim_start();
            let numero: String = depois
                .chars()
                .take_while(|c| c.is_ascii_digit() || *c == '.' || *c == '-')
                .collect();
            if let Ok(v) = numero.parse::<f64>() {
                totais.push(v);
            }
            resto = depois;
        } else {
            break;
        }
    }
    totais
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serie_constante_preve_constante() {
        let p = prever(&[100.0; 8]).unwrap();
        assert!((p.ponto - 100.0).abs() < 5.0);
        assert!(p.inferior95 <= p.ponto && p.ponto <= p.superior95);
    }

    #[test]
    fn serie_curta_ou_invalida() {
        assert!(prever(&[1.0]).is_none());
        assert!(prever(&[1.0, f64::NAN]).is_none());
    }

    #[test]
    fn extrai_totais_do_json() {
        let texto = r#"{"temporadas":[{"total": 157},{"total":165}]}"#;
        assert_eq!(extrair_totais(texto), vec![157.0, 165.0]);
    }

    #[test]
    fn tendencia_de_alta_sobe() {
        let p = prever(&[100.0, 110.0, 120.0, 130.0, 140.0, 150.0]).unwrap();
        assert!(p.ponto > 140.0);
    }
}
