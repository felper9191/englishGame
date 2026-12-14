import perguntas from "./questoes.js";
// 1. DADOS (Configurações)
const totalCells = 60;
const STORAGE_KEY = 'englishQuestState';
let playerPos = 0;
let moduloAtual = 1;
let streak = 0;
let pesoAtual = 1.0;
let poolPerguntasPorModulo = {};
const errosPorMateria = {};
let maiorStreak = 0;

// Sistema de Estatísticas de Desempenho
const estatisticas = {
  totalPerguntas: 0,
  acertosPorMateria: {},
  errosPorMateria: {},
  acertosPorModulo: {},
  errosPorModulo: {},
  nivelPorMateria: {} // para rastrear "Fácil", "Médio", "Dificil"
};

const pontosPorNivel = {
  facil: 10,
  medio: 20,
  dificil: 30
};


function calcularBonusSequencia(streak) {
  if (streak >= 5) return 20;
  if (streak >= 3) return 10;
  return 0;
}


const PESO_MIN = 0.5;
const PESO_MAX = 2.0;
const PASSO_PESO = 0.5;
const MAX_VIDAS = 5;
const MAX_AJUDA = 3;
let jogoEncerrado = false;

// Estado do jogador
const jogador = {
    vidas: 3,
    pontos: 0,
    ajudas: {
        eliminar: 0,
        pular: 0
    }
};

const configEventosPorModulo = {
  1: { quiz: 22,
    avancar: 4,
    voltar: 4,
    ganhaVida: 3,
    perdeVida: 3,
    ganhaEliminar: 3,
    ganhaPular: 3,
    perdeAjuda: 2,
    perdeTodasAjudas: 1,
    aumentaPeso: 2,
    diminuiPeso: 2,
},
  2: { quiz: 20,
    avancar: 4,
    voltar: 4,
    ganhaVida: 4,
    perdeVida: 3,
    ganhaEliminar: 4,
    ganhaPular: 4,
    perdeAjuda: 4,
    perdeTodasAjudas: 3,
    aumentaPeso: 4,
    diminuiPeso: 4,
},
  3: { quiz: 20,
    avancar: 4,
    voltar: 4,
    ganhaVida: 3,
    perdeVida: 3,
    ganhaEliminar: 4,
    ganhaPular: 4,
    perdeAjuda: 3,
    perdeTodasAjudas: 1,
    aumentaPeso: 2,
    diminuiPeso: 2,
},
  4: { quiz: 24,
    avancar: 3,
    voltar: 3,
    ganhaVida: 3,
    perdeVida: 3,
    ganhaEliminar: 3,
    ganhaPular: 3,
    perdeAjuda: 3,
    perdeTodasAjudas: 2,
    aumentaPeso: 2,
    diminuiPeso: 2,
},
  5: { quiz: 24,
    avancar: 3,
    voltar: 3,
    ganhaVida: 3,
    perdeVida: 3,
    ganhaEliminar: 3,
    ganhaPular: 3,
    perdeAjuda: 3,
    perdeTodasAjudas: 2,
    aumentaPeso: 2,
    diminuiPeso: 2,
},
  6: { quiz: 22,
    avancar: 3,
    voltar: 3,
    ganhaVida: 3,
    perdeVida: 3,
    ganhaEliminar: 3,
    ganhaPular: 3,
    perdeAjuda: 5,
    perdeTodasAjudas: 2,
    aumentaPeso: 2,
    diminuiPeso: 2,
},
  7: { quiz: 26,
    avancar: 2,
    voltar: 3,
    ganhaVida: 2,
    perdeVida: 3,
    ganhaEliminar: 2,
    ganhaPular: 2,
    perdeAjuda: 5,
    perdeTodasAjudas: 2,
    aumentaPeso: 2,
    diminuiPeso: 2,
},
  8: { quiz: 26,
    avancar: 2,
    voltar: 3,
    ganhaVida: 2,
    perdeVida: 3,
    ganhaEliminar: 2,
    ganhaPular: 2,
    perdeAjuda: 5,
    perdeTodasAjudas: 2,
    aumentaPeso: 2,
    diminuiPeso: 2,
},
  9: { quiz: 26,
    avancar: 2,
    voltar: 3,
    ganhaVida: 2,
    perdeVida: 3,
    ganhaEliminar: 2,
    ganhaPular: 2,
    perdeAjuda: 5,
    perdeTodasAjudas: 2,
    aumentaPeso: 2,
    diminuiPeso: 2,
},
  10: { quiz: 26,
    avancar: 2,
    voltar: 3,
    ganhaVida: 2,
    perdeVida: 3,
    ganhaEliminar: 2,
    ganhaPular: 2,
    perdeAjuda: 5,
    perdeTodasAjudas: 2,
    aumentaPeso: 2,
    diminuiPeso: 2,
}
};

const classePorEvento = {
    quiz: 'cell-quiz',
    luck: 'cell-luck',
    badLuck: 'cell-badluck',
    ganhaVida: 'cell-vida',
    perdeVida: 'cell-perde-vida',
    ganhaEliminar: 'ajuda-eliminar',
    ganhaPular: 'ajuda-pular',
    perdeAjuda: 'cell-perde-ajuda',
    perdeTodasAjudas: 'cell-perde-todas',
    aumentaPeso: 'cell-peso-up',
    diminuiPeso: 'cell-peso-down',
};

const lojaItens = {
  vida: {
    preco: 50,
    comprar() {
      if (jogador.vidas >= MAX_VIDAS) return false;
      jogador.vidas++;
    }
  },
  eliminar: {
    preco: 30,
    comprar() {
      if (jogador.ajudas.eliminar >= MAX_AJUDA) return false;
      jogador.ajudas.eliminar++;
    }
  },
  pular: {
    preco: 30,
    comprar() {
      if (jogador.ajudas.pular >= MAX_AJUDA) return false;
      jogador.ajudas.pular++;
    }
  },
  peso: {
    preco: 70,
    comprar() {
      if (pesoAtual >= PESO_MAX) return false;
      pesoAtual += PASSO_PESO;
    }
  }
};

function getPrecoComModulo(precoBase) {
  return Math.round(precoBase * (1 + (moduloAtual - 1) * 0.2));
}

function inicializarPoolPerguntas(modulo) {
  const perguntasModulo = perguntas.filter(p => p.modulo === modulo);

  poolPerguntasPorModulo[modulo] = [...perguntasModulo];
}

function mostrarOverlay(id) {
  const overlay = document.getElementById(id);
  if (!overlay) return;
  overlay.hidden = false;
  overlay.style.display = 'flex';
}

function ocultarOverlay(id) {
  const overlay = document.getElementById(id);
  if (!overlay) return;
  overlay.hidden = true;
  overlay.style.display = 'none';
}

function abrirLoja() {
  mostrarOverlay('loja-overlay');
  atualizarLoja();
}

function fecharLoja() {
  ocultarOverlay('loja-overlay');
}

function abrirModalSaida() {
  mostrarOverlay('exit-overlay');
}

function fecharModalSaida() {
  ocultarOverlay('exit-overlay');
}

function voltarAoMenuInicial() {
  salvarEstado();
  fecharModalSaida();
  fecharLoja();
  fecharDashboard();
  mostrarTelaInicial();
  if (btnDice) btnDice.disabled = true;
  atualizarStatus('Você voltou ao menu inicial.');
}

function mostrarGameOver() {
  jogoEncerrado = true;
  if (btnDice) btnDice.disabled = true;
  limparEstadoSalvo();
  ocultarOverlay('modal-overlay');
  ocultarOverlay('event-cards-overlay');
  ocultarOverlay('loja-overlay');

  const pontuacao = document.getElementById('game-over-pontos');
  if (pontuacao) pontuacao.innerText = jogador.pontos;
  mostrarOverlay('game-over-overlay');
}

function sairDaAplicacao() {
  fecharModalSaida();
  limparEstadoSalvo();
  window.location.replace('about:blank');
}

function atualizarLoja(aviso = "") {
  document.getElementById("loja-pontos").innerText =
    `${aviso} Pontos: ${jogador.pontos} pts  •  Vidas: ${jogador.vidas}/${MAX_VIDAS}  •  Ajudas: ${jogador.ajudas.eliminar}/${MAX_AJUDA} | ${jogador.ajudas.pular}/${MAX_AJUDA}  •  Peso x${pesoAtual.toFixed(1)}`;
  document.querySelectorAll("[data-preco-item]").forEach((elemento) => {
    const item = lojaItens[elemento.dataset.precoItem];
    if (item) elemento.innerText = `${getPrecoComModulo(item.preco)} pts`;
  });
  atualizarStatus();
}

function comprarItem(tipo) {
  const item = lojaItens[tipo];
  if (!item) return;

  const precoFinal = getPrecoComModulo(item.preco);

  if (jogador.pontos < precoFinal) {
    atualizarLoja("Pontos insuficientes.");
    return;
  }
  const resultado = item.comprar?.();
  if (resultado === false) {
    atualizarLoja("Limite atingido.");
    return;
  }
  jogador.pontos -= precoFinal;
  salvarEstado();
  atualizarLoja(`${tipo} comprado por ${precoFinal} pts!`);
}

function atualizarBotaoContinuar(disponivel) {
  const btnContinuar = document.getElementById('btn-continuar');
  if (btnContinuar) btnContinuar.hidden = !disponivel;
}

function salvarEstado() {
  if (jogador.vidas <= 0) {
    limparEstadoSalvo();
    return;
  }

  try {
    const estado = {
      playerPos,
      moduloAtual,
      streak,
      pesoAtual,
      maiorStreak,
      jogador: {
        vidas: jogador.vidas,
        pontos: jogador.pontos,
        ajudas: {
          eliminar: jogador.ajudas.eliminar,
          pular: jogador.ajudas.pular
        }
      },
      errosPorMateria: { ...errosPorMateria },
      estatisticas: {
        totalPerguntas: estatisticas.totalPerguntas,
        acertosPorMateria: { ...estatisticas.acertosPorMateria },
        errosPorMateria: { ...estatisticas.errosPorMateria },
        acertosPorModulo: { ...estatisticas.acertosPorModulo },
        errosPorModulo: { ...estatisticas.errosPorModulo },
        nivelPorMateria: JSON.parse(JSON.stringify(estatisticas.nivelPorMateria))
      },
      poolPerguntasPorModulo: Object.fromEntries(
        Object.entries(poolPerguntasPorModulo).map(([modulo, perguntasRestantes]) => [
          modulo,
          perguntasRestantes.map(pergunta => ({ ...pergunta }))
        ])
      ),
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
    atualizarBotaoContinuar(true);
  } catch (error) {
    console.warn('Não foi possível salvar o estado:', error);
  }
}

function carregarEstado() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;

    const estado = JSON.parse(raw);
    if (!estado) return false;

    const vidasSalvas = Number(estado.jogador?.vidas ?? 3);
    if (vidasSalvas <= 0) {
      limparEstadoSalvo();
      return false;
    }

    playerPos = Number(estado.playerPos ?? 0);
    moduloAtual = Number(estado.moduloAtual ?? 1);
    streak = Number(estado.streak ?? 0);
    pesoAtual = Number(estado.pesoAtual ?? 1.0);
    maiorStreak = Number(estado.maiorStreak ?? 0);

    jogador.vidas = vidasSalvas;
    jogador.pontos = Number(estado.jogador?.pontos ?? 0);
    jogador.ajudas.eliminar = Number(estado.jogador?.ajudas?.eliminar ?? 0);
    jogador.ajudas.pular = Number(estado.jogador?.ajudas?.pular ?? 0);

    Object.keys(errosPorMateria).forEach(chave => delete errosPorMateria[chave]);
    Object.entries(estado.errosPorMateria || {}).forEach(([chave, valor]) => {
      errosPorMateria[chave] = valor;
    });

    estatisticas.totalPerguntas = Number(estado.estatisticas?.totalPerguntas ?? 0);
    estatisticas.acertosPorMateria = { ...(estado.estatisticas?.acertosPorMateria || {}) };
    estatisticas.errosPorMateria = { ...(estado.estatisticas?.errosPorMateria || {}) };
    estatisticas.acertosPorModulo = { ...(estado.estatisticas?.acertosPorModulo || {}) };
    estatisticas.errosPorModulo = { ...(estado.estatisticas?.errosPorModulo || {}) };
    estatisticas.nivelPorMateria = JSON.parse(JSON.stringify(estado.estatisticas?.nivelPorMateria || {}));

    poolPerguntasPorModulo = {};
    Object.entries(estado.poolPerguntasPorModulo || {}).forEach(([modulo, perguntasRestantes]) => {
      poolPerguntasPorModulo[modulo] = Array.isArray(perguntasRestantes)
        ? perguntasRestantes.map(pergunta => ({ ...pergunta }))
        : [];
    });

    return true;
  } catch (error) {
    console.warn('Não foi possível carregar o estado salvo:', error);
    localStorage.removeItem(STORAGE_KEY);
    return false;
  }
}

function limparEstadoSalvo() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    atualizarBotaoContinuar(false);
  } catch (error) {
    console.warn('Não foi possível limpar o estado salvo:', error);
  }
}

function criarPoolEventos(config) {
    const pool = [];

    for (const tipo in config) {
        for (let i = 0; i < config[tipo]; i++) {
            if (tipo === 'quiz')
                pool.push({ type: 'quiz' });

            if (tipo === 'avancar')
                pool.push({ type: 'luck', val: 2, msg: "Sorte! Avance 2." });

            if (tipo === 'voltar')
                pool.push({ type: 'badLuck', val: -3, msg: "Azar! Volte 3." });

            if (tipo === 'ganhaVida')
                pool.push({ type: 'ganhaVida', msg: "Você ganhou 1 vida!" });

            if (tipo === 'perdeVida')
                pool.push({ type: 'perdeVida', msg: "Você perdeu 1 vida!" });

            if (tipo === 'ganhaEliminar')
                pool.push({ type: 'ganhaEliminar', msg: "Ajuda: eliminar 2 alternativas!" });

            if (tipo === 'ganhaPular')
                pool.push({ type: 'ganhaPular', msg: "Ajuda: pular pergunta!" });

            if (tipo === 'perdeAjuda')
                pool.push({ type: 'perdeAjuda', msg: "Você perdeu uma ajuda!" });

            if (tipo === 'perdeTodasAjudas')
                pool.push({ type: 'perdeTodasAjudas', msg: "Você perdeu todas as ajudas!" });
               
            if (tipo === 'aumentaPeso')
                pool.push({
                  type: 'aumentaPeso',
                  msg: "Peso das perguntas aumentado"
                });


            if (tipo === 'diminuiPeso')
                pool.push({
                  type: 'diminuiPeso',
                  msg: "Peso das perguntas diminuído"
                });

        }
    }
    return pool;
}

function embaralhar(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// Selecionar três eventos diferentes para a rodada
function selecionarCartasEvento() {
    const config = configEventosPorModulo[moduloAtual];

    if (!config) {
        console.error(`Configuração do módulo ${moduloAtual} não encontrada.`);
        return [];
    }

    // Criar o conjunto de eventos configurados para o módulo.
    // Perguntas não são cartas, pois agora toda casa já apresenta uma pergunta.
    const eventosDisponiveis = criarPoolEventos(config)
        .filter(evento => evento.type !== 'quiz');

    const cartasSelecionadas = [];

    while (cartasSelecionadas.length < 3 && eventosDisponiveis.length > 0) {
        const indice = Math.floor(Math.random() * eventosDisponiveis.length);

        // Escolher um evento aleatório.
        const evento = eventosDisponiveis[indice];

        cartasSelecionadas.push({ ...evento });

        // Remover todas as cópias desse tipo para impedir
        // que duas cartas iguais apareçam na mesma rodada.
        for (let i = eventosDisponiveis.length - 1; i >= 0; i--) {
            if (eventosDisponiveis[i].type === evento.type) {
                eventosDisponiveis.splice(i, 1);
            }
        }
    }

    // Embaralhar a posição das três cartas.
    embaralhar(cartasSelecionadas);

    return cartasSelecionadas;
}

// Aplicar o efeito da carta escolhida
async function aplicarEventoCarta(evento) {
    let mensagem = evento.msg || "Evento aplicado!";

    if (evento.type === 'luck' || evento.type === 'badLuck') {
        await movePlayer(evento.val);
    }

    else if (evento.type === 'ganhaVida') {
        if (jogador.vidas < MAX_VIDAS) {
            jogador.vidas = Math.min(MAX_VIDAS, jogador.vidas + 1);
        } else {
            mensagem = "Você já possui o máximo de vidas!";
        }
    }

    else if (evento.type === 'perdeVida') {
        jogador.vidas = Math.max(0, jogador.vidas - 1);

        if (jogador.vidas <= 0) {
            atualizarStatus("GAME OVER!");
            mostrarGameOver();
            return;
        }
    }

    else if (evento.type === 'ganhaEliminar') {
        if (jogador.ajudas.eliminar < MAX_AJUDA) {
            jogador.ajudas.eliminar = Math.min(
                MAX_AJUDA,
                jogador.ajudas.eliminar + 1
            );
        } else {
            mensagem = "Você já possui o máximo de ajudas Eliminar!";
        }
    }

    else if (evento.type === 'ganhaPular') {
        if (jogador.ajudas.pular < MAX_AJUDA) {
            jogador.ajudas.pular = Math.min(
                MAX_AJUDA,
                jogador.ajudas.pular + 1
            );
        } else {
            mensagem = "Você já possui o máximo de ajudas Pular!";
        }
    }

    else if (evento.type === 'perdeAjuda') {
        perderAjudaAleatoria();
    }

    else if (evento.type === 'perdeTodasAjudas') {
        jogador.ajudas.eliminar = 0;
        jogador.ajudas.pular = 0;
    }

    else if (evento.type === 'aumentaPeso') {
        if (pesoAtual < PESO_MAX) {
            pesoAtual = Math.min(PESO_MAX, pesoAtual + PASSO_PESO);
        } else {
            mensagem = "O peso das perguntas já está no máximo!";
        }
    }

    else if (evento.type === 'diminuiPeso') {
        if (pesoAtual > PESO_MIN) {
            pesoAtual = Math.max(PESO_MIN, pesoAtual - PASSO_PESO);
        } else {
            mensagem = "O peso das perguntas já está no mínimo!";
        }
    }

    mostrarNotificacaoEvento(evento.type, mensagem);
    atualizarStatus(mensagem);
}
// Identidade visual de cada tipo de evento
const identidadeEventos = {
    ganhaVida: {
        categoria: 'positive',
        titulo: 'Vida extra',
        icone: '❤️'
    },
    ganhaEliminar: {
        categoria: 'positive',
        titulo: 'Ajuda Eliminar',
        icone: '🎯'
    },
    ganhaPular: {
        categoria: 'positive',
        titulo: 'Ajuda Pular',
        icone: '⏭️'
    },
    aumentaPeso: {
        categoria: 'positive',
        titulo: 'Peso aumentado',
        icone: '⭐'
    },
    perdeVida: {
        categoria: 'negative',
        titulo: 'Perdeu uma vida',
        icone: '💔'
    },
    perdeAjuda: {
        categoria: 'negative',
        titulo: 'Perdeu uma ajuda',
        icone: '❌'
    },
    perdeTodasAjudas: {
        categoria: 'negative',
        titulo: 'Perdeu todas as ajudas',
        icone: '⚠️'
    },
    diminuiPeso: {
        categoria: 'negative',
        titulo: 'Peso reduzido',
        icone: '📉'
    },
    luck: {
        categoria: 'movement',
        titulo: 'Avanço',
        icone: '⬆️'
    },
    badLuck: {
        categoria: 'movement',
        titulo: 'Recuo',
        icone: '⬇️'
    },
    quizCorrect: {
        categoria: 'positive',
        titulo: 'Resposta correta',
        icone: '🎉'
    },

    quizIncorrect: {
        categoria: 'negative',
        titulo: 'Resposta incorreta',
        icone: '❌'
    },

    streak3: {
        categoria: 'positive',
        titulo: 'Boa sequência',
        icone: '🔥'
    },

    streak5: {
        categoria: 'positive',
        titulo: 'Sequência incrível',
        icone: '🏆'
    }
};

function mostrarNotificacaoEvento(tipo, mensagem) {
    const container = document.getElementById('event-notifications');

    if (!container) {
        console.error('Área de notificações não encontrada.');
        return;
    }

    const identidade = identidadeEventos[tipo] || {
        categoria: 'neutral',
        titulo: 'Evento especial',
        icone: '❔'
    };

    // Criar a notificação.
    const notificacao = document.createElement('div');

    notificacao.classList.add(
        'event-notification',
        `event-notification--${identidade.categoria}`
    );

    // Criar o ícone.
    const icone = document.createElement('span');
    icone.classList.add('event-notification-icon');
    icone.textContent = identidade.icone;

    // Criar a mensagem.
    const texto = document.createElement('span');
    texto.classList.add('event-notification-message');
    texto.textContent = mensagem;

    // Montar a notificação.
    notificacao.append(icone, texto);
    container.appendChild(notificacao);

    // Remover depois de alguns segundos.
    setTimeout(() => {
        notificacao.classList.add('is-leaving');

        notificacao.addEventListener('animationend', () => {
            notificacao.remove();
        }, { once: true });

    }, 3500);
}
// Exibir as três cartas e aguardar a escolha do jogador
function escolherCartaEvento() {
    return new Promise(resolve => {
        const overlay = document.getElementById('event-cards-overlay');
        const container = document.getElementById('event-cards-container');
        const btnPular = document.getElementById('skip-event-cards');

        if (!overlay || !container || !btnPular) {
            console.error("Elementos das cartas não encontrados.");
            resolve();
            return;
        }

        const cartas = selecionarCartasEvento();

        if (cartas.length === 0) {
            resolve();
            return;
        }

        container.innerHTML = "";

        let escolhaRealizada = false;

        function finalizarEscolha() {
            overlay.hidden = true;
            overlay.style.display = 'none';
        }

        cartas.forEach((evento, indice) => {
            const carta = document.createElement('button');

            carta.type = 'button';
            carta.classList.add('event-card');
            carta.style.setProperty('--card-index', indice);

            carta.setAttribute('aria-label', `Abrir carta ${indice + 1}`);

            carta.innerHTML = `
                <span class="event-card-icon">?</span>
                <span class="event-card-label">Carta ${indice + 1}</span>
            `;

            carta.addEventListener('click', async () => {
                if (escolhaRealizada) return;

                escolhaRealizada = true;

                // Impedir que outras cartas sejam selecionadas.
                container.querySelectorAll('button').forEach(botao => {
                    botao.disabled = true;
                });

                btnPular.disabled = true;

                // Revelar o conteúdo da carta escolhida.
                // Identificar visualmente o evento.
                const identidade = identidadeEventos[evento.type] || {
                    categoria: 'neutral',
                    titulo: 'Evento especial',
                    icone: '❔'
                };

                // Revelar a carta.
                carta.classList.add(
                    'is-revealed',
                    `event-card--${identidade.categoria}`
                );

                carta.setAttribute(
                    'aria-label',
                    `${identidade.titulo}: ${evento.msg || 'Evento revelado!'}`
                );

                // Criar o ícone.
                const icone = document.createElement('span');
                icone.classList.add('event-card-icon');
                icone.textContent = identidade.icone;

                // Criar a descrição.
                const textoEvento = document.createElement('span');
                textoEvento.classList.add('event-card-reveal-text');
                textoEvento.textContent = evento.msg || 'Evento revelado!';

                // Inserir os elementos na carta.
                carta.replaceChildren(icone, textoEvento);

                // Aguardar a animação de revelação.
                await new Promise(resolve => setTimeout(resolve, 1400));

                // Fechar as cartas e aplicar o evento.
                finalizarEscolha();

                await aplicarEventoCarta(evento);

                resolve();
            });

            container.appendChild(carta);
        });

        btnPular.disabled = false;

        btnPular.onclick = () => {
            if (escolhaRealizada) return;

            escolhaRealizada = true;

            finalizarEscolha();

            atualizarStatus("Você decidiu não abrir nenhuma carta.");

            resolve();
        };
        // Exibir a janela antes de iniciar as animações.
        overlay.hidden = false;
        overlay.style.display = 'flex';

        // Iniciar a distribuição depois que a janela estiver visível.
        requestAnimationFrame(() => {
            const cartasDOM = container.querySelectorAll('.event-card');

            cartasDOM.forEach((carta, indice) => {
                setTimeout(() => {
                    carta.classList.add('is-dealt');
                }, indice * 450);
            });
        });
    });
}

function gerarCasasEspeciaisControladas(totalCasas, config) {
    const eventosPool = criarPoolEventos(config);
    embaralhar(eventosPool);

    const especiais = {};
    const usadas = new Set();

    eventosPool.forEach(evento => {
        let pos;
        do {
            pos = Math.floor(Math.random() * (totalCasas - 2)) + 1;
        } while (usadas.has(pos));

        usadas.add(pos);
        especiais[pos] = { ...evento };
    });

    return especiais;
}

function mostrarFeedbackErro(pergunta) {
    return new Promise(resolve => {
        const titulo = document.getElementById("modal-title");
        const msg = document.getElementById("modal-msg");
        const optsDiv = document.getElementById("modal-opts");
        const helpDiv = document.getElementById("modal-help");

        titulo.innerText = "Resposta Incorreta!";
        msg.innerText = `A alternativa certa é: ${pergunta.opcoes[pergunta.correta]}.`;

        optsDiv.innerHTML = "";
        helpDiv.innerHTML = "";

        const btn = document.createElement("button");
        btn.innerText = "Entendi, continuar";

        btn.onclick = () => {
            if (modalOverlay) {
                modalOverlay.hidden = true;
                modalOverlay.style.display = "none";
            }

            resolve();
        };

        optsDiv.appendChild(btn);

        if (modalOverlay) {
            modalOverlay.hidden = false;
            modalOverlay.style.display = "flex";
        }
    });
}

function mostrarFeedbackAcerto(pergunta, base, bonus, total) {
    return new Promise(resolve => {
        const titulo = document.getElementById("modal-title");
        const msg = document.getElementById("modal-msg");
        const optsDiv = document.getElementById("modal-opts");
        const helpDiv = document.getElementById("modal-help");

        titulo.innerText = "Resposta correta!";

        msg.innerHTML = `
            <p><strong>Parabéns!</strong></p>
            <p>Você ganhou <strong>${total} pts</strong> — Base: ${base} pts · Peso: x${pesoAtual.toFixed(1)}${bonus > 0 ? ` · Bônus sequência: +${bonus} pts` : ''}.</p>
            <p>Sequência atual: <strong>${streak}</strong></p>
        `;

        optsDiv.innerHTML = "";
        helpDiv.innerHTML = "";

        const btn = document.createElement("button");
        btn.innerText = "Continuar";

        btn.onclick = () => {
            if (modalOverlay) {
                modalOverlay.hidden = true;
                modalOverlay.style.display = "none";
            }

            resolve();
        };

        optsDiv.appendChild(btn);

        if (modalOverlay) {
            modalOverlay.hidden = false;
            modalOverlay.style.display = 'flex';
        }
    });
}
// Função para rastrear desempenho
function rastrearDesempenho(pergunta, acertou) {
  // Incrementar total de perguntas
  estatisticas.totalPerguntas++;

  // Rastrear por matéria
  if (!estatisticas.acertosPorMateria[pergunta.materia]) {
    estatisticas.acertosPorMateria[pergunta.materia] = 0;
    estatisticas.errosPorMateria[pergunta.materia] = 0;
  }

  if (acertou) {
    estatisticas.acertosPorMateria[pergunta.materia]++;
  } else {
    estatisticas.errosPorMateria[pergunta.materia]++;
  }

  // Rastrear por módulo
  if (!estatisticas.acertosPorModulo[pergunta.modulo]) {
    estatisticas.acertosPorModulo[pergunta.modulo] = 0;
    estatisticas.errosPorModulo[pergunta.modulo] = 0;
  }

  if (acertou) {
    estatisticas.acertosPorModulo[pergunta.modulo]++;
  } else {
    estatisticas.errosPorModulo[pergunta.modulo]++;
  }

  // Rastrear nível por matéria
  if (!estatisticas.nivelPorMateria[pergunta.materia]) {
    estatisticas.nivelPorMateria[pergunta.materia] = {};
  }
  
  const nivel = pergunta.nivel;
  if (!estatisticas.nivelPorMateria[pergunta.materia][nivel]) {
    estatisticas.nivelPorMateria[pergunta.materia][nivel] = {
      acertos: 0,
      erros: 0
    };
  }

  if (acertou) {
    estatisticas.nivelPorMateria[pergunta.materia][nivel].acertos++;
  } else {
    estatisticas.nivelPorMateria[pergunta.materia][nivel].erros++;
  }

  // Atualizar maior sequência
  if (streak > maiorStreak) {
    maiorStreak = streak;
  }
}
// 2. ELEMENTOS DO DOM
let boardEl;
let playerEl;
let statusEl;
let btnDice;
let modalOverlay;
let shopOpenButtons;
let homeOverlay;

function mostrarTelaInicial() {
  if (homeOverlay) {
    homeOverlay.hidden = false;
    homeOverlay.style.display = 'flex';
  }
  if (btnDice) btnDice.disabled = true;
  atualizarResumoInicial();
}

function fecharTelaInicial() {
  if (homeOverlay) {
    homeOverlay.hidden = true;
    homeOverlay.style.display = 'none';
  }
}

function atualizarResumoInicial() {
  const taxaAcerto = calcularTaxaAcerto();
  const totalAcertos = Object.values(estatisticas.acertosPorMateria).reduce((a, b) => a + b, 0);
  const totalPerguntas = estatisticas.totalPerguntas || 0;
  const progresso = Math.round((playerPos / Math.max(totalCells - 1, 1)) * 100);

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el) el.innerText = value;
  };

  setText('home-pontos', jogador.pontos);
  setText('home-vidas', jogador.vidas);
  setText('home-modulo', moduloAtual);
  setText('home-taxa', `${taxaAcerto}%`);
  setText('home-sequencia', maiorStreak);
  setText('home-progresso', `${progresso}%`);
  setText('home-status', totalPerguntas > 0
    ? `Você fez ${totalPerguntas} perguntas com ${totalAcertos} acertos.`
    : 'Seu progresso é salvo na sessão atual e pode ser retomado a qualquer momento.');
}

function reiniciarJogo() {
  jogoEncerrado = false;
  ocultarOverlay('game-over-overlay');
  playerPos = 0;
  moduloAtual = 1;
  streak = 0;
  pesoAtual = 1.0;
  poolPerguntasPorModulo = {};

  Object.keys(errosPorMateria).forEach(chave => delete errosPorMateria[chave]);
  Object.keys(jogador.ajudas).forEach(chave => { jogador.ajudas[chave] = 0; });
  jogador.vidas = 3;
  jogador.pontos = 0;

  estatisticas.totalPerguntas = 0;
  estatisticas.acertosPorMateria = {};
  estatisticas.errosPorMateria = {};
  estatisticas.acertosPorModulo = {};
  estatisticas.errosPorModulo = {};
  estatisticas.nivelPorMateria = {};
  maiorStreak = 0;

  limparEstadoSalvo();
  inicializarPoolPerguntas(moduloAtual);
  createBoard();
  setTimeout(updatePlayerPos, 100);

  if (btnDice) btnDice.disabled = false;
  atualizarStatus('Novo jogo iniciado! Clique no dado para começar.');
  fecharTelaInicial();
}
// 3. INICIALIZAR
function init() {
  boardEl = document.getElementById('board');
  playerEl = document.getElementById('player');
  statusEl = document.getElementById('status');
  btnDice = document.getElementById('dice-btn');
  modalOverlay = document.getElementById('modal-overlay');
  shopOpenButtons = Array.from(document.querySelectorAll('#shop-open-btn, #shop-open-btn-2'));
  homeOverlay = document.getElementById('home-overlay');

  const btnNovoJogo = document.getElementById('btn-novo-jogo');
  const btnGameOverNovoJogo = document.getElementById('btn-game-over-novo-jogo');
  const btnGameOverEstatisticas = document.getElementById('btn-game-over-estatisticas');
  const btnContinuar = document.getElementById('btn-continuar');
  const btnEstatisticasHome = document.getElementById('btn-estatisticas-home');
  const btnConfiguracoesHome = document.getElementById('btn-configuracoes-home');
  const btnSairJogo = document.getElementById('exit-btn');
  const btnVoltarMenu = document.getElementById('btn-voltar-menu');
  const btnSairApp = document.getElementById('btn-sair-app');

  const temEstadoSalvo = carregarEstado();
  atualizarBotaoContinuar(temEstadoSalvo);

  if (temEstadoSalvo) {
    const homeStatus = document.getElementById('home-status');
    if (homeStatus) {
      homeStatus.innerText = 'Partida salva encontrada. Você pode continuar de onde parou.';
    }
  }

  if (btnNovoJogo) btnNovoJogo.addEventListener('click', reiniciarJogo);
  if (btnGameOverNovoJogo) btnGameOverNovoJogo.addEventListener('click', reiniciarJogo);
  if (btnGameOverEstatisticas) btnGameOverEstatisticas.addEventListener('click', abrirDashboard);
  if (btnContinuar) btnContinuar.addEventListener('click', () => {
    fecharTelaInicial();
    if (btnDice) btnDice.disabled = false;
    atualizarStatus('Continuando sua partida...');
  });
  if (btnEstatisticasHome) btnEstatisticasHome.addEventListener('click', () => { fecharTelaInicial(); abrirDashboard(); });
  if (btnConfiguracoesHome) btnConfiguracoesHome.addEventListener('click', () => {
    const homeStatus = document.getElementById('home-status');
    if (homeStatus) {
      homeStatus.innerText = 'Configurações rápidas: tema escuro, dicas ativadas e modo estudo pronto.';
    }
  });

  // Adicionar listener para botão de dashboard
  const dashboardBtn = document.getElementById('dashboard-btn');
  if (dashboardBtn) {
    dashboardBtn.addEventListener('click', abrirDashboard);
  }

  if (btnSairJogo) {
    btnSairJogo.addEventListener('click', abrirModalSaida);
  }

  if (btnVoltarMenu) {
    btnVoltarMenu.addEventListener('click', voltarAoMenuInicial);
  }

  if (btnSairApp) {
    btnSairApp.addEventListener('click', sairDaAplicacao);
  }

  // Fallbacks para localizar elementos quando IDs forem alterados acidentalmente
  if (!boardEl) boardEl = document.querySelector('#board') || document.querySelector('.board');
  if (!playerEl) playerEl = document.querySelector('#player') || document.querySelector('.player');
  if (!statusEl) statusEl = document.querySelector('#status') || document.querySelector('.status') || document.querySelector('[id^="status"]');
  if (!btnDice) btnDice = document.querySelector('#dice-btn') || document.querySelector('button[data-role="dice"]') || document.querySelector('button');
  if (!modalOverlay) modalOverlay = document.getElementById('modal-overlay') || document.querySelector('.modal-overlay');
  if (!shopOpenButtons.length) {
    const fallback = document.querySelector('[data-role="shop"]');
    if (fallback) shopOpenButtons = [fallback];
  }

  const missing = [];
  if (!boardEl) missing.push('board');
  if (!playerEl) missing.push('player');
  if (!statusEl) missing.push('status');
  if (!btnDice) missing.push('dice-btn');
  if (!modalOverlay) missing.push('modal-overlay');

  if (missing.length) {
    console.error('Erro ao inicializar elementos do DOM. IDs ausentes ou incorretos:', missing.join(', '));
    return;
  }

  shopOpenButtons.forEach(button => {
    button.addEventListener('click', abrirLoja);
  });

  window.addEventListener('beforeunload', salvarEstado);
  window.addEventListener('pagehide', salvarEstado);

  btnDice.onclick = async () => {
      if (jogoEncerrado) return;
      btnDice.disabled = true;

      const dado = Math.floor(Math.random() * 6) + 1;
      atualizarStatus(`Você tirou ${dado}`);

      const moduloConcluido = await movePlayer(dado);

      if (moduloConcluido) {
          btnDice.disabled = false;
          return;
      }

      await runQuiz();
      if (jogoEncerrado) return;
      await escolherCartaEvento();
      if (jogoEncerrado) return;

      btnDice.disabled = false;
  };

  if (!poolPerguntasPorModulo[moduloAtual] || poolPerguntasPorModulo[moduloAtual].length === 0) {
    inicializarPoolPerguntas(moduloAtual);
  }

  createBoard();
  setTimeout(updatePlayerPos, 100);
  mostrarTelaInicial();
}
// Criar tabuleiro
function createBoard() {
    boardEl.innerHTML = "";

    for (let i = 0; i < totalCells; i++) {
        const cell = document.createElement('div');

        cell.classList.add('cell');
        cell.id = 'c' + i;

        if (i === 0) {
            cell.innerText = "Início";
        } else if (i === totalCells - 1) {
            cell.innerText = "FIM";
        } else {
            cell.innerText = i;
        }

        boardEl.appendChild(cell);
    }
}
// Atualiza posição
function updatePlayerPos() {
    const cell = document.getElementById('c' + playerPos);
    if (!cell) return;
    playerEl.style.left = (cell.offsetLeft + 20) + 'px';
    playerEl.style.top = (cell.offsetTop + 20) + 'px';
}

// Anima o pulo da peça
async function playJumpAnimation() {
    const playerEl = document.getElementById('player');
    playerEl.classList.remove('jumping');
    // Trigger reflow para resetar a animação
    void playerEl.offsetWidth;
    playerEl.classList.add('jumping');
    
    // Aguardar a animação terminar
    await new Promise(r => setTimeout(r, 400));
    playerEl.classList.remove('jumping');
}

// Movimento com animação de pulo passo a passo
async function movePlayer(steps) {
    const initialPos = playerPos;
    const finalPos = Math.min(totalCells - 1, Math.max(0, initialPos + steps));
    const totalSteps = Math.abs(finalPos - initialPos);
    
    // Animar cada passo individual
    for (let i = 1; i <= totalSteps; i++) {
        if (finalPos > initialPos) {
            playerPos = initialPos + i;
        } else {
            playerPos = initialPos - i;
        }
        
        updatePlayerPos();
        await playJumpAnimation();
    }
    
    // Aguardar um pouco antes de processar eventos especiais
    await new Promise(r => setTimeout(r, 300));

    if (playerPos === totalCells - 1) {
        moduloAtual++;
        streak = 0;
        pesoAtual = 1.0;

        alert(`🎉 Módulo ${moduloAtual - 1} concluído! Bem-vindo ao módulo ${moduloAtual}`);
        abrirLoja();
        inicializarPoolPerguntas(moduloAtual);
        playerPos = 0;
        createBoard();
        setTimeout(updatePlayerPos, 100);
        salvarEstado();
        return true; // Indica que o módulo foi concluído
    }

    salvarEstado();
    return false; // Indica que o módulo continua
}

// 4. LÓGICA
async function processarCasaEspecial() {
    const visitadas = new Set();
    let evento;

    while ((evento = casasEspeciais[playerPos])) {

        if (visitadas.has(playerPos)) break;
        visitadas.add(playerPos);
        if (evento.type === 'luck' || evento.type === 'badLuck') {
            await movePlayer(evento.val);
        }
        else if (evento.type === 'quiz') {
            await runQuiz();
        }
        else if (evento.type === 'ganhaVida') {
            jogador.vidas = Math.min(MAX_VIDAS, jogador.vidas + 1);
        }
        else if (evento.type === 'perdeVida') {
            jogador.vidas--;
            if (jogador.vidas <= 0) {
                mostrarGameOver();
                return;
            }
        }
        else if (evento.type === 'ganhaEliminar') {
            jogador.ajudas.eliminar = Math.min(MAX_AJUDA, jogador.ajudas.eliminar + 1);
        }
        else if (evento.type === 'ganhaPular') {
            jogador.ajudas.pular = Math.min(MAX_AJUDA, jogador.ajudas.pular + 1);
        }
        else if (evento.type === 'perdeAjuda') {
            perderAjudaAleatoria();
        }
        else if (evento.type === 'perdeTodasAjudas') {
            jogador.ajudas.eliminar = 0;
            jogador.ajudas.pular = 0;
        }
        else if (evento.type === 'aumentaPeso') {
  pesoAtual = Math.min(PESO_MAX, pesoAtual + PASSO_PESO);
}
else if (evento.type === 'diminuiPeso') {
  pesoAtual = Math.max(PESO_MIN, pesoAtual - PASSO_PESO);
}
else if (evento.type === 'loja') {
  abrirLoja();
}
       
        // ✅ só atualiza status se NÃO for quiz
        if (evento.type !== 'quiz') {
            atualizarStatus(evento.msg || "");
        }
    }
    salvarEstado();
}
// Quiz
function runQuiz() {
    return new Promise(resolve => {
        if (!poolPerguntasPorModulo[moduloAtual] || poolPerguntasPorModulo[moduloAtual].length === 0) {
  inicializarPoolPerguntas(moduloAtual);
}

const pool = poolPerguntasPorModulo[moduloAtual];
const index = Math.floor(Math.random() * pool.length);
const q = pool.splice(index, 1)[0]; // REMOVE a pergunta usada
        
        document.getElementById('modal-title').innerText = "DESAFIO";
        document.getElementById('modal-msg').innerText = q.questao;
        const optsDiv = document.getElementById('modal-opts');
        const helpDiv = document.getElementById('modal-help');

        optsDiv.innerHTML = "";
        helpDiv.innerHTML = "";

        if (modalOverlay) {
            modalOverlay.hidden = false;
            modalOverlay.style.display = 'flex';
        }
        // AJUDAS
        if (jogador.ajudas.eliminar > 0) {
            const btn = document.createElement('button');
            btn.innerText = "Eliminar 2";
            btn.onclick = () => {
                jogador.ajudas.eliminar--;
                let removidas = 0;
                [...optsDiv.children].forEach((b, i) => {
                    if (i !== q.correta && removidas < 2) {
                        b.disabled = true;
                        b.style.opacity = 0.3;
                        removidas++;
                    }
                });
                btn.remove();
            };
            helpDiv.appendChild(btn);
        }

        if (jogador.ajudas.pular > 0) {
            const btn = document.createElement('button');
            btn.innerText = "Pular";
            btn.onclick = () => {
                jogador.ajudas.pular--;
                atualizarStatus();
                if (modalOverlay) {
                    modalOverlay.hidden = true;
                    modalOverlay.style.display = 'none';
                }
                resolve();
            };
            helpDiv.appendChild(btn);
        }

        q.opcoes.forEach((txt, i) => {
            const btn = document.createElement('button');
            btn.classList.add('btn-opt');
            btn.type = 'button';
            btn.innerText = txt;
            btn.onclick = async () => {
                if (modalOverlay) {
                    modalOverlay.hidden = true;
                    modalOverlay.style.display = 'none';
                }

                if (i === q.correta) {
                  streak++; // ✅ aumenta sequência
                  rastrearDesempenho(q, true);

                  const nivelNormalizado = q.nivel
                    .toLowerCase()
                    .normalize("NFD")
                    .replace(/[\u0300-\u036f]/g, "");

                  const base = pontosPorNivel[nivelNormalizado] || 0;
                  const bonus = calcularBonusSequencia(streak);
                  const total = Math.round((base * pesoAtual) + bonus);

                  jogador.pontos += total;

                  atualizarStatus(
                    `Correto! +${base} pontos (${q.nivel})` +
                    ` | Peso x${pesoAtual}` +
                    (bonus > 0 ? ` Bônus sequência +${bonus}` : "") +
                    ` | Sequência: ${streak}`
                  );
                  salvarEstado();

                  mostrarNotificacaoEvento(
                      'quizCorrect',
                      `Resposta correta! Você ganhou ${total} pontos.`
                  );

                  // Notificações de sequência.
                  if (streak === 3) {
                      mostrarNotificacaoEvento(
                          'streak3',
                          'Incrível! Você acertou 3 questões consecutivas!'
                      );
                  }

                  if (streak === 5) {
                      mostrarNotificacaoEvento(
                          'streak5',
                          'Fantástico! Você acertou 5 questões consecutivas!'
                      );
                  }
                  await mostrarFeedbackAcerto(q, base, bonus, total);
                } else {
                    streak = 0;
                    jogador.vidas--;
                    rastrearDesempenho(q, false);
                    atualizarStatus(`Incorreto! Vidas restantes: ${jogador.vidas}`);
                    const materia = q.materia;

                    errosPorMateria[materia] = (errosPorMateria[materia] || 0) + 1;

                    mostrarNotificacaoEvento(
                        'quizIncorrect',
                        `Resposta incorreta! Você perdeu uma vida. Vidas restantes: ${jogador.vidas}.`
                    );
                    await mostrarFeedbackErro(q);

                    if (jogador.vidas <= 0) {
                        mostrarGameOver();
                        resolve();
                        return;
                    }
                }

                resolve();
            };

            optsDiv.appendChild(btn);
        });
    });
}

function perderAjudaAleatoria() {
    const arr = [];
    if (jogador.ajudas.eliminar > 0) arr.push('eliminar');
    if (jogador.ajudas.pular > 0) arr.push('pular');
    if (!arr.length) return;
    jogador.ajudas[arr[Math.floor(Math.random() * arr.length)]]--;
}

// Funções do Dashboard
function calcularTaxaAcerto() {
  if (estatisticas.totalPerguntas === 0) return 0;
  const totalAcertos = Object.values(estatisticas.acertosPorMateria).reduce((a, b) => a + b, 0);
  return ((totalAcertos / estatisticas.totalPerguntas) * 100).toFixed(1);
}

function gerarHTMLDashboard() {
  const taxaAcerto = calcularTaxaAcerto();
  const totalAcertos = Object.values(estatisticas.acertosPorMateria).reduce((a, b) => a + b, 0);
  const totalErros = Object.values(estatisticas.errosPorMateria).reduce((a, b) => a + b, 0);

  let html = `
    <div class="dashboard-header">
      <h2>📊 Dashboard de Desempenho</h2>
    </div>

    <div class="dashboard-stats">
      <div class="stat-card">
        <span class="stat-label">Total de Perguntas</span>
        <span class="stat-value">${estatisticas.totalPerguntas}</span>
      </div>
      <div class="stat-card success">
        <span class="stat-label">Total de Acertos</span>
        <span class="stat-value">${totalAcertos}</span>
      </div>
      <div class="stat-card danger">
        <span class="stat-label">Total de Erros</span>
        <span class="stat-value">${totalErros}</span>
      </div>
      <div class="stat-card accent">
        <span class="stat-label">Taxa de Acerto</span>
        <span class="stat-value">${taxaAcerto}%</span>
      </div>
      <div class="stat-card gold">
        <span class="stat-label">Maior Sequência</span>
        <span class="stat-value">${maiorStreak}</span>
      </div>
    </div>

    <div class="dashboard-section">
      <h3>📚 Desempenho por Matéria</h3>
      <div class="performance-table">
        <div class="table-header">
          <div class="col-materia">Matéria</div>
          <div class="col-acertos">Acertos</div>
          <div class="col-erros">Erros</div>
          <div class="col-taxa">Taxa</div>
        </div>
  `;

  // Gerar linhas por matéria
  for (const materia in estatisticas.acertosPorMateria) {
    const acertos = estatisticas.acertosPorMateria[materia] || 0;
    const erros = estatisticas.errosPorMateria[materia] || 0;
    const total = acertos + erros;
    const taxa = total > 0 ? ((acertos / total) * 100).toFixed(0) : 0;

    html += `
      <div class="table-row">
        <div class="col-materia"><strong>${materia}</strong></div>
        <div class="col-acertos"><span class="badge success">${acertos}</span></div>
        <div class="col-erros"><span class="badge danger">${erros}</span></div>
        <div class="col-taxa"><span class="badge accent">${taxa}%</span></div>
      </div>
    `;
  }

  html += `
      </div>
    </div>

    <div class="dashboard-section">
      <h3>📈 Desempenho por Módulo</h3>
      <div class="performance-table">
        <div class="table-header">
          <div class="col-modulo">Módulo</div>
          <div class="col-acertos">Acertos</div>
          <div class="col-erros">Erros</div>
          <div class="col-taxa">Taxa</div>
        </div>
  `;

  // Gerar linhas por módulo
  for (const modulo in estatisticas.acertosPorModulo) {
    const acertos = estatisticas.acertosPorModulo[modulo] || 0;
    const erros = estatisticas.errosPorModulo[modulo] || 0;
    const total = acertos + erros;
    const taxa = total > 0 ? ((acertos / total) * 100).toFixed(0) : 0;

    html += `
      <div class="table-row">
        <div class="col-modulo"><strong>Módulo ${modulo}</strong></div>
        <div class="col-acertos"><span class="badge success">${acertos}</span></div>
        <div class="col-erros"><span class="badge danger">${erros}</span></div>
        <div class="col-taxa"><span class="badge accent">${taxa}%</span></div>
      </div>
    `;
  }

  html += `
      </div>
    </div>
  `;

  return html;
}

function abrirDashboard() {
  const dashboardOverlay = document.getElementById('dashboard-overlay');
  const dashboardContent = document.getElementById('dashboard-content');
  
  if (dashboardContent) {
    dashboardContent.innerHTML = gerarHTMLDashboard();
  }
  
  if (dashboardOverlay) {
    dashboardOverlay.hidden = false;
    dashboardOverlay.style.display = 'flex';
  }
}

function fecharDashboard() {
  const dashboardOverlay = document.getElementById('dashboard-overlay');
  if (dashboardOverlay) {
    dashboardOverlay.hidden = true;
    dashboardOverlay.style.display = 'none';
  }
}
function atualizarStatus(mensagem = null) {
  // atualizar a linha de status (parágrafo)
  if (statusEl && mensagem !== null) {
    statusEl.innerText = mensagem;
  }

  // atualizar os itens visuais no painel
  const uiPontos = document.getElementById('ui-pontos');
  const uiVidas = document.getElementById('ui-vidas');
  const uiPular = document.getElementById('ui-pular');
  const uiEliminar = document.getElementById('ui-eliminar');
  const uiPeso = document.getElementById('ui-peso');
  if (uiPontos) uiPontos.innerText = jogador.pontos;
  if (uiVidas) uiVidas.innerText = jogador.vidas;
  if (uiPular) uiPular.innerText = jogador.ajudas.pular;
  if (uiEliminar) uiEliminar.innerText = jogador.ajudas.eliminar;
  if (uiPeso) uiPeso.innerText = `x${pesoAtual.toFixed(1)}`;

  atualizarResumoInicial();
  salvarEstado();
}
// Iniciar
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

window.abrirLoja = abrirLoja;
window.fecharLoja = fecharLoja;
window.comprarItem = comprarItem;
window.abrirDashboard = abrirDashboard;
window.fecharDashboard = fecharDashboard;
window.abrirModalSaida = abrirModalSaida;
window.fecharModalSaida = fecharModalSaida;
window.voltarAoMenuInicial = voltarAoMenuInicial;
window.sairDaAplicacao = sairDaAplicacao;
