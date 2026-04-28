let transacoes = [];
let grafico = null;
let editIndex = null;
let usuarioAtual = null;
let limiteGastos = 2000;

function gerarId() {
    return Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

function carregarUsuarios() {
    const usuarios = localStorage.getItem("usuarios");
    if (!usuarios) {
        localStorage.setItem("usuarios", JSON.stringify([]));
        return [];
    }
    return JSON.parse(usuarios);
}

function salvarUsuarios(usuarios) {
    localStorage.setItem("usuarios", JSON.stringify(usuarios));
}

function carregarTransacoesDoUsuario() {
    if (!usuarioAtual) return;
    const usuarios = carregarUsuarios();
    const usuario = usuarios.find(u => u.id === usuarioAtual.id);
    if (usuario && usuario.transacoes) {
        transacoes = usuario.transacoes;
        limiteGastos = usuario.limiteGastos || 2000;
    } else {
        transacoes = [];
        if (usuario) usuario.transacoes = [];
        if (usuario && !usuario.limiteGastos) usuario.limiteGastos = 2000;
        limiteGastos = 2000;
    }
    const limiteInput = document.getElementById("limiteGastos");
    if (limiteInput) limiteInput.value = limiteGastos;
    atualizarSugestoes();
}

function salvarTransacoesDoUsuario() {
    if (!usuarioAtual) return;
    const usuarios = carregarUsuarios();
    const index = usuarios.findIndex(u => u.id === usuarioAtual.id);
    if (index !== -1) {
        usuarios[index].transacoes = transacoes;
        usuarios[index].limiteGastos = limiteGastos;
        salvarUsuarios(usuarios);
    }
}

function formatarMoeda(valor) {
    return "R$ " + valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function filtrarTransacoes() {
    const tipoFiltro = document.getElementById("tipoTransacao")?.value || "todas";
    const periodoFiltro = document.getElementById("periodo")?.value || "todas";
    const dataAtual = new Date();
    const mesAtual = dataAtual.getMonth();
    const anoAtual = dataAtual.getFullYear();

    let filtradas = [...transacoes];

    if (tipoFiltro !== "todas") {
        filtradas = filtradas.filter(t => t.tipo === tipoFiltro);
    }

    if (periodoFiltro === "mesAtual") {
        filtradas = filtradas.filter(t => {
            const dataTransacao = new Date(t.data);
            return dataTransacao.getMonth() === mesAtual && dataTransacao.getFullYear() === anoAtual;
        });
    }

    filtradas.sort((a, b) => new Date(b.data) - new Date(a.data));
    return filtradas;
}

function calcularSaldo(transacoesFiltradas) {
    let total = 0;
    for (let t of transacoesFiltradas) {
        if (t.tipo === "despesa") total -= t.valor;
        else total += t.valor;
    }
    return total;
}

function atualizarSaldoNaTela() {
    const transacoesFiltradas = filtrarTransacoes();
    const saldo = calcularSaldo(transacoesFiltradas);
    const saldoEl = document.getElementById("saldoValor");
    if (saldoEl) saldoEl.textContent = formatarMoeda(saldo);
}

function calcularGastosMesAtual() {
    const dataAtual = new Date();
    const mesAtual = dataAtual.getMonth();
    const anoAtual = dataAtual.getFullYear();
    
    let totalGastos = 0;
    for (let t of transacoes) {
        if (t.tipo === "despesa") {
            const dataTransacao = new Date(t.data);
            if (dataTransacao.getMonth() === mesAtual && dataTransacao.getFullYear() === anoAtual) {
                totalGastos += t.valor;
            }
        }
    }
    return totalGastos;
}

function atualizarSugestoes() {
    const limite = limiteGastos;
    document.getElementById("sugestaoMoradia").textContent = formatarMoeda(limite * 0.30);
    document.getElementById("sugestaoAlimentacao").textContent = formatarMoeda(limite * 0.25);
    document.getElementById("sugestaoTransporte").textContent = formatarMoeda(limite * 0.15);
    document.getElementById("sugestaoLazer").textContent = formatarMoeda(limite * 0.10);
    document.getElementById("sugestaoEconomia").textContent = formatarMoeda(limite * 0.20);
    document.getElementById("limiteExibido").textContent = formatarMoeda(limite);
}

function atualizarAlerta() {
    const totalGastos = calcularGastosMesAtual();
    const percentual = (totalGastos / limiteGastos) * 100;
    const alertaDiv = document.getElementById("alertaMensagem");
    
    if (!alertaDiv) return;
    
    let mensagem = "";
    let classe = "";
    
    if (limiteGastos <= 0) {
        alertaDiv.classList.add("hidden");
        return;
    }
    
    if (percentual >= 100) {
        mensagem = `🔴⚠️ ATENÇÃO! Você já gastou ${formatarMoeda(totalGastos)} (100% do seu limite de ${formatarMoeda(limiteGastos)}). Considere reduzir os gastos!`;
        classe = "alerta-perigo";
        alertaDiv.classList.remove("hidden");
    } else if (percentual >= 80) {
        mensagem = `🟡 Cuidado! Você gastou ${formatarMoeda(totalGastos)} (${Math.round(percentual)}% do limite de ${formatarMoeda(limiteGastos)}). Fique atento!`;
        classe = "alerta-cuidado";
        alertaDiv.classList.remove("hidden");
    } else {
        mensagem = `✅ Você gastou ${formatarMoeda(totalGastos)} (${Math.round(percentual)}% do limite de ${formatarMoeda(limiteGastos)}). Dentro do orçamento!`;
        classe = "alerta-normal";
        alertaDiv.classList.remove("hidden");
    }
    
    alertaDiv.textContent = mensagem;
    alertaDiv.className = `alerta-mensagem ${classe}`;
}

function salvarLimite() {
    const input = document.getElementById("limiteGastos");
    let novoLimite = parseFloat(input.value);
    if (isNaN(novoLimite) || novoLimite <= 0) {
        alert("Digite um valor válido para o limite (maior que zero).");
        return;
    }
    limiteGastos = novoLimite;
    salvarTransacoesDoUsuario();
    atualizarAlerta();
    atualizarSugestoes();
    alert(`Limite salvo: ${formatarMoeda(limiteGastos)}`);
}

function calcularTotaisGrafico(transacoesFiltradas) {
    let totalDespesas = 0;
    let totalReceitas = 0;
    for (let t of transacoesFiltradas) {
        if (t.tipo === "despesa") totalDespesas += t.valor;
        else totalReceitas += t.valor;
    }
    return { totalDespesas, totalReceitas };
}

function atualizarGrafico() {
    const canvas = document.getElementById('graficoTransacoes');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const transacoesFiltradas = filtrarTransacoes();
    const { totalDespesas, totalReceitas } = calcularTotaisGrafico(transacoesFiltradas);

    if (grafico) {
        grafico.destroy();
    }

    const isDark = document.body.classList.contains('dark');
    const textColor = isDark ? '#e0e0e0' : '#1a2c3e';

    const dados = [];
    const cores = [];
    const labels = [];

    if (totalDespesas > 0) {
        dados.push(totalDespesas);
        cores.push('#c53a1f');
        labels.push('🔴 Despesas');
    }
    if (totalReceitas > 0) {
        dados.push(totalReceitas);
        cores.push('#1f8a6b');
        labels.push('🟢 Receitas');
    }

    if (dados.length === 0) {
        dados.push(1);
        cores.push('#cccccc');
        labels.push('Sem dados');
    }

    grafico = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: dados,
                backgroundColor: cores,
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textColor, font: { size: 12 } }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const valor = context.raw;
                            const total = dados.reduce((a, b) => a + b, 0);
                            const percentual = ((valor / total) * 100).toFixed(1);
                            return `${label}: ${formatarMoeda(valor)} (${percentual}%)`;
                        }
                    }
                }
            }
        }
    });
}

function renderizarTransacoes() {
    const container = document.getElementById("listaTransacoes");
    if (!container) return;
    const filtradas = filtrarTransacoes();

    if (!filtradas.length) {
        container.innerHTML = `<div class="nenhuma">📭 Nenhuma transação encontrada.</div>`;
        return;
    }

    container.innerHTML = "";
    for (let i = 0; i < filtradas.length; i++) {
        const t = filtradas[i];
        const div = document.createElement("div");
        div.className = "transacao-item";

        const sinal = t.tipo === "despesa" ? "- " : "+ ";
        const classeValor = t.tipo === "despesa" ? "despesa" : "receita";
        const tipoTexto = t.tipo === "despesa" ? "🔴 Despesa" : "🟢 Receita";
        const dataFormatada = new Date(t.data).toLocaleDateString('pt-BR');

        const indexOriginal = transacoes.findIndex(trans => 
            trans.descricao === t.descricao && 
            trans.valor === t.valor && 
            trans.data === t.data && 
            trans.tipo === t.tipo
        );

        div.innerHTML = `
            <div class="info-transacao">
                <div class="descricao">${t.descricao}</div>
                <div class="categoria">${tipoTexto}</div>
                <div class="data">📅 ${dataFormatada}</div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
                <div class="valor ${classeValor}">${sinal} ${formatarMoeda(t.valor)}</div>
                <button class="btn-editar" data-index="${indexOriginal}">✏️</button>
                <button class="btn-excluir" data-index="${indexOriginal}">🗑️</button>
            </div>
        `;
        container.appendChild(div);
    }

    document.querySelectorAll('.btn-excluir').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(btn.getAttribute('data-index'));
            if (!isNaN(idx) && idx >= 0 && idx < transacoes.length) {
                transacoes.splice(idx, 1);
                salvarTransacoesDoUsuario();
                atualizarTudo();
            }
        });
    });

    document.querySelectorAll('.btn-editar').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(btn.getAttribute('data-index'));
            if (!isNaN(idx) && idx >= 0 && idx < transacoes.length) {
                abrirModalEdicao(idx);
            }
        });
    });
}

function abrirModalEdicao(index) {
    editIndex = index;
    const transacao = transacoes[index];
    document.getElementById("editDescricao").value = transacao.descricao;
    document.getElementById("editValor").value = transacao.valor;
    document.getElementById("editTipo").value = transacao.tipo;
    document.getElementById("editData").value = transacao.data;
    document.getElementById("modalEditar").style.display = "flex";
}

function fecharModal() {
    document.getElementById("modalEditar").style.display = "none";
    editIndex = null;
}

function salvarEdicao() {
    if (editIndex === null) return;

    const novaDescricao = document.getElementById("editDescricao").value.trim();
    const novoValor = parseFloat(document.getElementById("editValor").value);
    const novoTipo = document.getElementById("editTipo").value;
    const novaData = document.getElementById("editData").value;

    if (!novaDescricao) {
        alert("Por favor, digite uma descrição.");
        return;
    }
    if (isNaN(novoValor) || novoValor <= 0) {
        alert("Por favor, digite um valor válido (maior que zero).");
        return;
    }
    if (!novaData) {
        alert("Por favor, selecione uma data.");
        return;
    }

    transacoes[editIndex] = {
        descricao: novaDescricao,
        valor: novoValor,
        tipo: novoTipo,
        data: novaData
    };

    salvarTransacoesDoUsuario();
    fecharModal();
    atualizarTudo();
}

function adicionarTransacao() {
    const descricao = document.getElementById("novaDescricao").value.trim();
    const valor = parseFloat(document.getElementById("novoValor").value);
    const tipo = document.getElementById("novoTipo").value;
    let data = document.getElementById("novaData").value;

    if (!descricao) {
        alert("Por favor, digite uma descrição.");
        return;
    }
    if (isNaN(valor) || valor <= 0) {
        alert("Por favor, digite um valor válido (maior que zero).");
        return;
    }
    if (!data) {
        data = new Date().toISOString().split('T')[0];
    }

    transacoes.push({
        descricao: descricao,
        valor: valor,
        tipo: tipo,
        data: data
    });

    salvarTransacoesDoUsuario();

    document.getElementById("novaDescricao").value = "";
    document.getElementById("novoValor").value = "";
    document.getElementById("novaData").value = "";

    atualizarTudo();
}

function limparTodasTransacoes() {
    if (confirm("⚠️ Tem certeza? Isso vai apagar TODAS as suas transações permanentemente.")) {
        transacoes = [];
        salvarTransacoesDoUsuario();
        atualizarTudo();
    }
}

function alternarDarkMode() {
    document.body.classList.toggle('dark');
    const btn = document.getElementById("darkModeBtn");
    if (btn) {
        const isDark = document.body.classList.contains('dark');
        btn.textContent = isDark ? "☀️ Modo Claro" : "🌙 Modo Escuro";
    }
    atualizarGrafico();
}

function atualizarTudo() {
    const loading = document.getElementById("loadingFeedback");
    if (loading) loading.classList.remove("hidden");
    setTimeout(() => {
        atualizarSaldoNaTela();
        atualizarGrafico();
        renderizarTransacoes();
        atualizarAlerta();
        if (loading) loading.classList.add("hidden");
    }, 200);
}

function fazerLogin() {
    const email = document.getElementById("loginEmail").value.trim();
    const senha = document.getElementById("loginSenha").value;
    const usuarios = carregarUsuarios();
    const usuario = usuarios.find(u => u.email === email && u.senha === senha);
    
    if (usuario) {
        usuarioAtual = usuario;
        localStorage.setItem("usuarioAtual", JSON.stringify(usuarioAtual));
        carregarTransacoesDoUsuario();
        document.getElementById("authScreen").style.display = "none";
        document.getElementById("mainScreen").style.display = "block";
        document.getElementById("userNome").textContent = usuario.nome;
        atualizarTudo();
    } else {
        const errorDiv = document.getElementById("loginError");
        errorDiv.textContent = "E-mail ou senha inválidos";
        errorDiv.classList.remove("hidden");
    }
}

function fazerRegistro() {
    const nome = document.getElementById("regNome").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const senha = document.getElementById("regSenha").value;
    const usuarios = carregarUsuarios();
    
    if (!nome || !email || !senha) {
        document.getElementById("registerError").textContent = "Preencha todos os campos";
        document.getElementById("registerError").classList.remove("hidden");
        return;
    }
    if (senha.length < 4) {
        document.getElementById("registerError").textContent = "Senha deve ter no mínimo 4 caracteres";
        document.getElementById("registerError").classList.remove("hidden");
        return;
    }
    if (usuarios.find(u => u.email === email)) {
        document.getElementById("registerError").textContent = "E-mail já cadastrado";
        document.getElementById("registerError").classList.remove("hidden");
        return;
    }
    
    const novoUsuario = {
        id: gerarId(),
        nome: nome,
        email: email,
        senha: senha,
        transacoes: [],
        limiteGastos: 2000
    };
    usuarios.push(novoUsuario);
    salvarUsuarios(usuarios);
    
    usuarioAtual = novoUsuario;
    localStorage.setItem("usuarioAtual", JSON.stringify(usuarioAtual));
    transacoes = [];
    limiteGastos = 2000;
    
    document.getElementById("authScreen").style.display = "none";
    document.getElementById("mainScreen").style.display = "block";
    document.getElementById("userNome").textContent = usuarioAtual.nome;
    atualizarTudo();
}

function fazerLogout() {
    usuarioAtual = null;
    localStorage.removeItem("usuarioAtual");
    transacoes = [];
    document.getElementById("authScreen").style.display = "flex";
    document.getElementById("mainScreen").style.display = "none";
    document.getElementById("loginEmail").value = "";
    document.getElementById("loginSenha").value = "";
    document.getElementById("regNome").value = "";
    document.getElementById("regEmail").value = "";
    document.getElementById("regSenha").value = "";
}

function verificarSessao() {
    const usuarioSalvo = localStorage.getItem("usuarioAtual");
    if (usuarioSalvo) {
        usuarioAtual = JSON.parse(usuarioSalvo);
        const usuarios = carregarUsuarios();
        const usuarioExiste = usuarios.find(u => u.id === usuarioAtual.id);
        if (usuarioExiste) {
            carregarTransacoesDoUsuario();
            document.getElementById("authScreen").style.display = "none";
            document.getElementById("mainScreen").style.display = "block";
            document.getElementById("userNome").textContent = usuarioAtual.nome;
            atualizarTudo();
        } else {
            localStorage.removeItem("usuarioAtual");
        }
    }
}

document.getElementById("tabLoginBtn")?.addEventListener("click", () => {
    document.getElementById("loginForm").style.display = "block";
    document.getElementById("registerForm").style.display = "none";
    document.getElementById("tabLoginBtn").classList.add("active");
    document.getElementById("tabRegisterBtn").classList.remove("active");
});

document.getElementById("tabRegisterBtn")?.addEventListener("click", () => {
    document.getElementById("loginForm").style.display = "none";
    document.getElementById("registerForm").style.display = "block";
    document.getElementById("tabRegisterBtn").classList.add("active");
    document.getElementById("tabLoginBtn").classList.remove("active");
});

document.getElementById("loginBtn")?.addEventListener("click", fazerLogin);
document.getElementById("registerBtn")?.addEventListener("click", fazerRegistro);
document.getElementById("logoutBtn")?.addEventListener("click", fazerLogout);
document.getElementById("consultarBtn")?.addEventListener("click", () => renderizarTransacoes());
document.getElementById("adicionarBtn")?.addEventListener("click", adicionarTransacao);
document.getElementById("limparBtn")?.addEventListener("click", limparTodasTransacoes);
document.getElementById("salvarEdicaoBtn")?.addEventListener("click", salvarEdicao);
document.getElementById("darkModeBtn")?.addEventListener("click", alternarDarkMode);
document.getElementById("salvarLimiteBtn")?.addEventListener("click", salvarLimite);
document.querySelector(".modal-fechar")?.addEventListener("click", fecharModal);
window.addEventListener("click", (e) => {
    if (e.target === document.getElementById("modalEditar")) {
        fecharModal();
    }
});

verificarSessao();