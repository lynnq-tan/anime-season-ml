use anime_season_engine::{extrair_totais, prever};
use std::process::ExitCode;

fn main() -> ExitCode {
    let caminho = std::env::args().nth(1).unwrap_or_else(|| "data/analise.json".into());
    let texto = match std::fs::read_to_string(&caminho) {
        Ok(t) => t,
        Err(e) => {
            eprintln!("nao consegui ler {caminho}: {e}");
            return ExitCode::FAILURE;
        }
    };
    let serie = extrair_totais(&texto);
    let Some(p) = prever(&serie) else {
        eprintln!("serie curta demais: {} pontos", serie.len());
        return ExitCode::FAILURE;
    };
    let saida = format!(
        "{{\n  \"metodo\": \"Holt amortecido ETS(A,Ad,N) misturado ao sazonal ingenuo\",\n  \"pontos\": {},\n  \"previsao\": {:.1},\n  \"intervalo80\": [{:.1}, {:.1}],\n  \"intervalo95\": [{:.1}, {:.1}],\n  \"alpha\": {:.2},\n  \"beta\": {:.2},\n  \"phi\": {:.2},\n  \"rmse\": {:.2}\n}}\n",
        serie.len(), p.ponto, p.inferior80, p.superior80, p.inferior95, p.superior95,
        p.alpha, p.beta, p.phi, p.rmse
    );
    let destino = std::env::args().nth(2).unwrap_or_else(|| "data/previsao.json".into());
    if let Err(e) = std::fs::write(&destino, &saida) {
        eprintln!("nao consegui escrever {destino}: {e}");
        return ExitCode::FAILURE;
    }
    print!("{saida}");
    ExitCode::SUCCESS
}
