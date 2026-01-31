/* ============================================================
   CLASSE: GERENCIADOR DE TEMA
   Responsável pela alternância visual (Claro/Escuro)
   ============================================================ */
class GerenciadorTema
{
  constructor()
  {
    this.botao = document.getElementById("botaoTema");
    this.texto = this.botao.querySelector(".texto-tema");
    this.icone = this.botao.querySelector(".icone-tema");
    this.inicializar();
  }

  inicializar()
  {
    const temaSalvo = localStorage.getItem("tema") || this.detectarPreferenciaSistema();
    this.aplicar(temaSalvo);

    this.botao.addEventListener("click", () => this.alternar());
  }

  detectarPreferenciaSistema()
  {
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "escuro";
  }

  aplicar(tema)
  {
    document.body.dataset.tema = tema;
    localStorage.setItem("tema", tema);

    if (tema === "escuro")
    {
      this.texto.textContent = "Tema claro";
      this.icone.textContent = "☀";
    }
    else
    {
      this.texto.textContent = "Tema escuro";
      this.icone.textContent = "☾";
    }
  }

  alternar()
  {
    const novoTema = document.body.dataset.tema === "claro" ? "escuro" : "claro";
    this.aplicar(novoTema);
  }
}

/* ============================================================
   CLASSE: REPOSITÓRIO DE RANKING
   Responsável pela persistência e manipulação dos dados
   ============================================================ */
class RepositorioRanking
{
  constructor(chaveStorage = "ranking-par-impar")
  {
    this.chaveStorage = chaveStorage;
    this.dados = this.carregar();
  }

  carregar()
  {
    const salvo = localStorage.getItem(this.chaveStorage);
    try {
      return salvo ? JSON.parse(salvo) : [];
    } catch {
      return [];
    }
  }

  salvar()
  {
    localStorage.setItem(this.chaveStorage, JSON.stringify(this.dados));
  }

  registrarPartida(nomeJogador, venceu)
  {
    const nome = nomeJogador || "Você";
    let registro = this.dados.find(r => r.nome === nome);

    if (!registro)
    {
      registro = { nome, vitorias: 0, partidas: 0 };
      this.dados.push(registro);
    }

    registro.partidas++;
    if (venceu) registro.vitorias++;

    this.salvar();
  }

  limpar()
  {
    this.dados = [];
    localStorage.removeItem(this.chaveStorage);
  }

  obterOrdenado()
  {
    // Retorna uma cópia ordenada por vitórias (decrescente)
    return [...this.dados].sort((a, b) => b.vitorias - a.vitorias);
  }
  
  obterQuantidade()
  {
    return this.dados.length;
  }
}

/* ============================================================
   CLASSE: MOTOR DO JOGO
   Responsável pela lógica matemática e regras de negócio
   ============================================================ */
class MotorJogo
{
  constructor()
  {
    this.escolhaJogador = "par"; // Padrão
    this.numeroJogador = 1;      // Padrão
    this.escolhaComputador = "impar";
    this.numeroComputador = 1;
  }

  definirEscolhaJogador(tipo)
  {
    this.escolhaJogador = tipo;
    this.escolhaComputador = tipo === "par" ? "impar" : "par";
  }

  definirNumeroJogador(numero)
  {
    this.numeroJogador = numero;
  }

  jogar()
  {
    this.numeroComputador = Math.floor(Math.random() * 5) + 1;
    
    const soma = this.numeroJogador + this.numeroComputador;
    const resultadoParOuImpar = soma % 2 === 0 ? "par" : "impar";
    const jogadorVenceu = this.escolhaJogador === resultadoParOuImpar;

    return {
      numeroComputador: this.numeroComputador,
      soma: soma,
      resultado: resultadoParOuImpar,
      venceu: jogadorVenceu
    };
  }
}

/* ============================================================
   CLASSE: INTERFACE DE USUÁRIO (VIEW)
   Responsável por manipular o DOM e capturar eventos
   ============================================================ */
class InterfaceUsuario
{
  constructor(motor, repositorio) {
    this.motor = motor;
    this.repositorio = repositorio;

    // Cache de Elementos do DOM
    this.elNome = document.getElementById("nomeJogador");
    this.elNomeLabel = document.getElementById("nomeJogadorLabel");
    this.elBotoesOpcao = document.querySelectorAll(".botao-opcao");
    this.elBotoesNumero = document.querySelectorAll(".botao-numero");
    this.elBotaoJogar = document.getElementById("botaoJogar");
    this.elBotaoLimpar = document.getElementById("botaoLimpar");
    
    this.elImgJogador = document.getElementById("imagemJogador");
    this.elImgComputador = document.getElementById("imagemComputador");
    
    this.elTextoEscolhaJog = document.getElementById("textoEscolhaJogador");
    this.elTextoEscolhaComp = document.getElementById("textoEscolhaComputador");
    this.elTextoSoma = document.getElementById("textoSoma");
    this.elTextoParImpar = document.getElementById("textoParImpar");
    
    this.elPainelVencedor = document.getElementById("painelVencedor");
    this.elTextoVencedor = document.getElementById("textoVencedor");
    this.elRankingCorpo = document.getElementById("rankingCorpo");
    this.elRankingTopTitulo = document.getElementById("rankingTop");

    this.inicializarEventos();
    this.atualizarTelaInicial();
    this.renderizarRanking();
  }

  inicializarEventos()
  {
    // Input Nome
    this.elNome.addEventListener("input", (e) =>
    {
      const nome = e.target.value.trim() || "Você";
      this.elNomeLabel.textContent = nome;
    });

    // Botões Par/Ímpar
    this.elBotoesOpcao.forEach(btn =>
    {
      btn.addEventListener("click", () =>
      {
        this.elBotoesOpcao.forEach(b => b.classList.remove("ativo"));
        btn.classList.add("ativo");
        
        this.motor.definirEscolhaJogador(btn.dataset.tipo);
        this.atualizarTextosEscolha();
      });
    });

    // Botões Números
    this.elBotoesNumero.forEach(btn =>
    {
      btn.addEventListener("click", () =>
      {
        this.elBotoesNumero.forEach(b => b.classList.remove("ativo"));
        btn.classList.add("ativo");
        
        const numero = Number(btn.dataset.numero);
        this.motor.definirNumeroJogador(numero);
        
        this.atualizarTextosEscolha();
        this.animarMaoJogador(numero);
      });
    });

    // Ações Principais
    this.elBotaoJogar.addEventListener("click", () => this.executarRodada());
    
    this.elBotaoLimpar.addEventListener("click", () =>
    {
      this.repositorio.limpar();
      this.elNome.value = "";
      this.elNome.focus();
      this.renderizarRanking();
    });
  }

  atualizarTelaInicial()
  {
    this.elImgJogador.classList.add("visivel");
    this.elImgComputador.classList.add("visivel");
    this.atualizarTextosEscolha();
  }

  atualizarTextosEscolha()
  {
    this.elTextoEscolhaJog.textContent = 
      `${this.motor.escolhaJogador.toUpperCase()}, ${this.motor.numeroJogador}`;
  }

  animarMaoJogador(numero)
  {
    this.elImgJogador.classList.remove("visivel");
    this.elImgJogador.src = `./assets/imagens/mao-${numero}.png`;
    setTimeout(() => this.elImgJogador.classList.add("visivel"), 50);
  }

  executarRodada()
  {
    // 1. Processa Lógica
    const resultado = this.motor.jogar();
    const nomeJogador = this.elNome.value.trim();

    // 2. Atualiza Visual Computador
    this.elTextoEscolhaComp.textContent = 
      `${this.motor.escolhaComputador.toUpperCase()}, ${resultado.numeroComputador}`;
    
    this.elImgComputador.src = `./assets/imagens/mao-${resultado.numeroComputador}.png`;
    this.elImgComputador.classList.remove("visivel");
    setTimeout(() => this.elImgComputador.classList.add("visivel"), 50);

    // 3. Exibe Resultado Texto
    this.elTextoSoma.textContent = `Soma: ${this.motor.numeroJogador} + ${resultado.numeroComputador} = ${resultado.soma}`;
    this.elTextoParImpar.textContent = resultado.resultado;

    // 4. Feedback de Vitória e Cores
    document.getElementById("painelJogador").classList.remove("vencedor");
    document.getElementById("painelComputador").classList.remove("vencedor");
    this.elPainelVencedor.style.display = "flex";

    if (resultado.venceu)
    {
      this.elTextoVencedor.textContent = `Vitória de ${nomeJogador || "Você"}!`;
      document.getElementById("painelJogador").classList.add("vencedor");
    }
    else
    {
      this.elTextoVencedor.textContent = "Vitória do Computador!";
      document.getElementById("painelComputador").classList.add("vencedor");
    }

    // 5. Persistência e Ranking
    this.repositorio.registrarPartida(nomeJogador, resultado.venceu);
    this.renderizarRanking();
  }

  renderizarRanking()
  {
    const dados = this.repositorio.obterOrdenado();
    this.elRankingCorpo.innerHTML = "";

    // Lógica para alterar o título se houver scroll (> 5)
    if (this.repositorio.obterQuantidade() > 5)
    {
      this.elRankingTopTitulo.innerHTML = "<strong>Ranking Top - use o mouse - 🖱️</strong>";
    }
    else
    {
      this.elRankingTopTitulo.innerHTML = "<strong>Ranking Top</strong>";
    }

    if (dados.length === 0)
    {
      this.elRankingCorpo.innerHTML = `
        <tr><td colspan="3" style="text-align:center; opacity:0.6; padding: 1.5rem 0;">
          Nenhuma partida realizada, ainda.
        </td></tr>`;
      return;
    }

    dados.forEach(r =>
    {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="col-nome"><span class="nome-rolando">${r.nome}</span></td>
        <td class="col-vitorias">${r.vitorias}</td>
        <td class="col-partidas">${r.partidas}</td>
      `;

      // Detecção de Letreiro (Marquee) se o nome for longo [cite: 238]
      setTimeout(() =>
      {
        const col = tr.querySelector(".col-nome");
        const span = tr.querySelector(".nome-rolando");
        if (col && span && span.scrollWidth > col.clientWidth)
        {
          col.classList.add("longo");
        }
      }, 0);

      this.elRankingCorpo.appendChild(tr);
    });
  }
}

/* ============================================================
   INICIALIZAÇÃO DA APLICAÇÃO (BOOTSTRAP)
   ============================================================ */
document.addEventListener("DOMContentLoaded", () =>
{
  // Instanciação das classes e injeção de dependências
  const gerenciadorTema = new GerenciadorTema();
  const repositorio = new RepositorioRanking();
  const motor = new MotorJogo();
  
  // A Interface conecta o motor e o repositório
  new InterfaceUsuario(motor, repositorio);
});
