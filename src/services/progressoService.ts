import { subSistemas, trilhaRegioes } from '../config/SistemasConfig';
import {
  CadernoErroItem,
  CadernoErrosMap,
  EstatisticasTrilhasMap,
} from '../types';

export type QuizModo = 'jornada' | 'simulado' | 'caderno_erros';

export interface RespostaQuiz {
  questaoId: string;
  regiao: string;
  sistema: string;
  acertou: boolean;
}

export interface ResumoCaderno {
  pendentes: number;
  resolvidas: number;
  total: number;
  acertosRevisao: number;
  errosRevisao: number;
  taxaRecuperacao: number;
}

export interface ResultadoAtualizacaoQuiz {
  dadosParaAtualizar: Record<string, any>;
  resolvidasAgora: number;
  faltamParaMeta: number;
  metaTotalDoModulo: number;
}

export function normalizarChaveTrilha(regiao?: string, sistema?: string): string | null {
  const r = regiao?.trim().toLowerCase();
  const s = sistema?.trim().toLowerCase();
  if (!r || !s) return null;
  return `${r}_${s}`;
}

export function obterIdsPendentesCaderno(caderno?: CadernoErrosMap | null): string[] {
  if (!caderno) return [];
  return Object.entries(caderno)
    .filter(([, item]) => item && !item.resolvida)
    .map(([questaoId]) => questaoId);
}

export function calcularResumoCaderno(caderno?: CadernoErrosMap | null): ResumoCaderno {
  if (!caderno) {
    return {
      pendentes: 0,
      resolvidas: 0,
      total: 0,
      acertosRevisao: 0,
      errosRevisao: 0,
      taxaRecuperacao: 0,
    };
  }

  let pendentes = 0;
  let resolvidas = 0;
  let acertosRevisao = 0;
  let errosRevisao = 0;

  Object.values(caderno).forEach((item) => {
    if (!item) return;
    if (item.resolvida) {
      resolvidas += 1;
    } else {
      pendentes += 1;
    }
    acertosRevisao += item.acertos_revisao || 0;
    errosRevisao += item.erros_revisao || 0;
  });

  const total = pendentes + resolvidas;
  const taxaRecuperacao = total > 0 ? Math.round((resolvidas / total) * 100) : 0;

  return {
    pendentes,
    resolvidas,
    total,
    acertosRevisao,
    errosRevisao,
    taxaRecuperacao,
  };
}

export function calcularAtualizacaoQuiz(params: {
  userData: Record<string, any>;
  respostas: RespostaQuiz[];
  xpGanho: number;
  modo: QuizModo;
  sistemaId?: string;
  agoraIso?: string;
}): ResultadoAtualizacaoQuiz {
  const {
    userData,
    respostas,
    xpGanho,
    modo,
    sistemaId,
    agoraIso = new Date().toISOString(),
  } = params;

  const novoXp = (userData.xp || 0) + xpGanho;
  const novoNivel = Math.floor(novoXp / 100) + 1;

  // Clona mapas existentes para não mutar o objeto original
  const estatisticasTrilhas: EstatisticasTrilhasMap = {};
  const estatisticasOriginais: EstatisticasTrilhasMap = userData.estatisticas_trilhas || {};
  Object.keys(estatisticasOriginais).forEach((chave) => {
    estatisticasTrilhas[chave] = {
      acertos: estatisticasOriginais[chave]?.acertos || 0,
      erros: estatisticasOriginais[chave]?.erros || 0,
    };
  });

  const cadernoErros: CadernoErrosMap = {};
  const cadernoOriginal: CadernoErrosMap = userData.caderno_erros || {};
  Object.keys(cadernoOriginal).forEach((questaoId) => {
    const item = cadernoOriginal[questaoId];
    if (item) {
      cadernoErros[questaoId] = { ...item };
    }
  });

  let resolvidasAgora = 0;

  respostas.forEach((resp) => {
    const chaveTrilha = normalizarChaveTrilha(resp.regiao, resp.sistema);

    if (modo === 'jornada' || modo === 'simulado') {
      if (chaveTrilha) {
        if (!estatisticasTrilhas[chaveTrilha]) {
          estatisticasTrilhas[chaveTrilha] = { acertos: 0, erros: 0 };
        }
        if (resp.acertou) {
          estatisticasTrilhas[chaveTrilha].acertos += 1;
        } else {
          estatisticasTrilhas[chaveTrilha].erros += 1;
        }
      }

      if (!resp.acertou && resp.questaoId) {
        const existente = cadernoErros[resp.questaoId];
        const novoItem: CadernoErroItem = {
          regiao: resp.regiao?.trim().toLowerCase() || '',
          sistema: resp.sistema?.trim().toLowerCase() || '',
          erros: (existente?.erros || 0) + 1,
          acertos_revisao: existente?.acertos_revisao || 0,
          erros_revisao: existente?.erros_revisao || 0,
          resolvida: false,
          ultimo_erro_em: agoraIso,
        };
        cadernoErros[resp.questaoId] = novoItem;
      }
    } else if (modo === 'caderno_erros' && resp.questaoId) {
      const existente = cadernoErros[resp.questaoId];
      if (resp.acertou) {
        const eraPendente = !existente?.resolvida;
        cadernoErros[resp.questaoId] = {
          regiao: existente?.regiao || resp.regiao?.trim().toLowerCase() || '',
          sistema: existente?.sistema || resp.sistema?.trim().toLowerCase() || '',
          erros: existente?.erros || 1,
          acertos_revisao: (existente?.acertos_revisao || 0) + 1,
          erros_revisao: existente?.erros_revisao || 0,
          resolvida: true,
          ultimo_erro_em: existente?.ultimo_erro_em || agoraIso,
          resolvida_em: agoraIso,
        };
        if (eraPendente) {
          resolvidasAgora += 1;
        }
      } else {
        cadernoErros[resp.questaoId] = {
          regiao: existente?.regiao || resp.regiao?.trim().toLowerCase() || '',
          sistema: existente?.sistema || resp.sistema?.trim().toLowerCase() || '',
          erros: (existente?.erros || 0) + 1,
          acertos_revisao: existente?.acertos_revisao || 0,
          erros_revisao: (existente?.erros_revisao || 0) + 1,
          resolvida: false,
          ultimo_erro_em: agoraIso,
        };
      }
    }
  });

  const dadosParaAtualizar: Record<string, any> = {
    xp: novoXp,
    nivel: novoNivel,
    estatisticas_trilhas: estatisticasTrilhas,
    caderno_erros: cadernoErros,
  };

  let faltamParaMeta = 0;
  let metaTotalDoModulo = 0;

  if (modo === 'jornada' && sistemaId) {
    const [regiaoReq, sistemaReq] = sistemaId.split('_');
    const acertosSessao = respostas.filter((r) => r.acertou).length;

    const progressoSistemas: Record<string, number> = {
      ...(userData.progresso_sistemas || {}),
    };
    const acertosAnteriores = progressoSistemas[sistemaId] || 0;
    const novoTotalAcertos = acertosAnteriores + acertosSessao;
    progressoSistemas[sistemaId] = novoTotalAcertos;

    dadosParaAtualizar.progresso_sistemas = progressoSistemas;

    const regiaoConfig = trilhaRegioes?.find((r) => r.id === regiaoReq);
    if (regiaoConfig) {
      const totalAcertosRegiao = Object.keys(progressoSistemas)
        .filter((key) => key.startsWith(`${regiaoReq}_`))
        .reduce((acc, key) => acc + progressoSistemas[key], 0);

      const concluidos: string[] =
        userData.regioes_concluidas || userData.sistemas_concluidos || [];

      if (totalAcertosRegiao >= regiaoConfig.meta && !concluidos.includes(regiaoReq)) {
        dadosParaAtualizar.regioes_concluidas = [...concluidos, regiaoReq];
      }
    }

    const subSistemaConfig = subSistemas.find((s) => s.id === sistemaReq);
    metaTotalDoModulo = (subSistemaConfig?.metas as any)?.[regiaoReq] || 1000;

    const restantes = metaTotalDoModulo - novoTotalAcertos;
    faltamParaMeta = restantes > 0 ? restantes : 0;
  }

  return {
    dadosParaAtualizar,
    resolvidasAgora,
    faltamParaMeta,
    metaTotalDoModulo,
  };
}

export interface DesempenhoModulo {
  chave: string; // Ex: "superior_osteologia"
  regiaoId: string;
  regiaoNome: string;
  sistemaId: string;
  sistemaNome: string;
  acertos: number;
  erros: number;
  total: number;
  aproveitamento: number; // 0 a 100
}

export interface DesempenhoRegiao {
  regiaoId: string;
  regiaoNome: string;
  acertos: number;
  erros: number;
  total: number;
  aproveitamento: number;
  modulos: DesempenhoModulo[];
}

export interface ResumoDesempenhoGeral {
  totalRespondidas: number;
  totalAcertos: number;
  totalErros: number;
  aproveitamentoGeral: number;
  pontoForte: DesempenhoModulo | null;
  pontoAtencao: DesempenhoModulo | null;
  regioes: DesempenhoRegiao[];
}

export function calcularResumoDesempenho(
  estatisticas?: EstatisticasTrilhasMap | null
): ResumoDesempenhoGeral {
  const mapa = estatisticas ?? {};
  const todosModulos: DesempenhoModulo[] = [];

  const regioes: DesempenhoRegiao[] = trilhaRegioes.map((regiao) => {
    let acertosRegiao = 0;
    let errosRegiao = 0;

    const modulos: DesempenhoModulo[] = subSistemas.map((sistema) => {
      const chave = `${regiao.id}_${sistema.id}`;
      const stats = mapa[chave];
      const acertos = stats?.acertos ?? 0;
      const erros = stats?.erros ?? 0;
      const total = acertos + erros;
      const aproveitamento = total > 0 ? Math.round((acertos / total) * 100) : 0;

      acertosRegiao += acertos;
      errosRegiao += erros;

      const modulo: DesempenhoModulo = {
        chave,
        regiaoId: regiao.id,
        regiaoNome: regiao.nome,
        sistemaId: sistema.id,
        sistemaNome: sistema.nome,
        acertos,
        erros,
        total,
        aproveitamento,
      };

      todosModulos.push(modulo);
      return modulo;
    });

    const totalRegiao = acertosRegiao + errosRegiao;
    const aproveitamentoRegiao =
      totalRegiao > 0 ? Math.round((acertosRegiao / totalRegiao) * 100) : 0;

    return {
      regiaoId: regiao.id,
      regiaoNome: regiao.nome,
      acertos: acertosRegiao,
      erros: errosRegiao,
      total: totalRegiao,
      aproveitamento: aproveitamentoRegiao,
      modulos,
    };
  });

  const totalAcertos = regioes.reduce((acc, r) => acc + r.acertos, 0);
  const totalErros = regioes.reduce((acc, r) => acc + r.erros, 0);
  const totalRespondidas = totalAcertos + totalErros;
  const aproveitamentoGeral =
    totalRespondidas > 0 ? Math.round((totalAcertos / totalRespondidas) * 100) : 0;

  // Considera apenas módulos que o aluno já praticou pelo menos 1 vez
  const praticados = todosModulos.filter((m) => m.total > 0);

  let pontoForte: DesempenhoModulo | null = null;
  let pontoAtencao: DesempenhoModulo | null = null;

  if (praticados.length > 0) {
    // Maior aproveitamento (desempate: mais questões feitas)
    pontoForte = [...praticados].sort(
      (a, b) => b.aproveitamento - a.aproveitamento || b.total - a.total
    )[0];

    // Menor aproveitamento entre os que têm pelo menos 1 erro (desempate: mais erros)
    const comErros = praticados.filter((m) => m.erros > 0);
    if (comErros.length > 0) {
      pontoAtencao = [...comErros].sort(
        (a, b) => a.aproveitamento - b.aproveitamento || b.erros - a.erros
      )[0];
    }

    // Se o aluno só praticou 1 módulo, evita repetir o mesmo card nos dois destaques
    if (pontoForte && pontoAtencao && pontoForte.chave === pontoAtencao.chave) {
      if (pontoForte.aproveitamento >= 70) {
        pontoAtencao = null;
      } else {
        pontoForte = null;
      }
    }
  }

  return {
    totalRespondidas,
    totalAcertos,
    totalErros,
    aproveitamentoGeral,
    pontoForte,
    pontoAtencao,
    regioes,
  };
}