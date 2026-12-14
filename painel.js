// Aba Painel: altos e baixos, mais vendidos e estoque.
window.criarPainel = ({ banco, lista, estoque, recarregar, reais, lerQuantidade, qtd }) => {
  const $ = id => document.getElementById(id);
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  let escala = 'mes';
  let ref = new Date();
  let apagando = null;

  function el(tag, texto, classe) {
    const e = document.createElement(tag);
    if (texto != null) e.textContent = texto;
    if (classe) e.className = classe;
    return e;
  }

  const somar = itens => itens.reduce((s, x) => {
    s[x.tipo] += x.centavos;
    return s;
  }, { venda: 0, compra: 0 });

  function periodos() {
    const ano = ref.getFullYear();
    if (escala === 'ano') {
      return MESES.map((nome, i) => ({
        prefixo: `${ano}-${String(i + 1).padStart(2, '0')}`,
        nome: nome[0].toUpperCase() + nome.slice(1),
        curto: nome.slice(0, 3)
      }));
    }
    const mes = ref.getMonth();
    const dias = new Date(ano, mes + 1, 0).getDate();
    return Array.from({ length: dias }, (_, i) => {
      const dia = String(i + 1).padStart(2, '0');
      const mm = String(mes + 1).padStart(2, '0');
      return { prefixo: `${ano}-${mm}-${dia}`, nome: `${dia}/${mm}`, curto: (i === 0 || (i + 1) % 5 === 0) ? String(i + 1) : '' };
    });
  }

  function descrever(p) {
    if (!p.itens.length) return `${p.nome}: nada anotado.`;
    return `${p.nome}: vendas ${reais(p.venda)}, compras ${reais(p.compra)}, ${p.lucro < 0 ? 'prejuízo' : 'lucro'} ${reais(Math.abs(p.lucro))}.`;
  }

  function grafico(dados) {
    const alto = Math.max(0, ...dados.map(p => p.lucro));
    const baixo = Math.min(0, ...dados.map(p => p.lucro));
    const total = alto - baixo || 1;
    const zero = alto / total * 100;
    const g = $('grafico');
    g.textContent = '';
    for (const p of dados) {
      const col = el('button', null, 'coluna');
      col.type = 'button';
      col.setAttribute('aria-label', descrever(p));
      const area = el('span', null, 'area');
      const linha = el('i', null, 'zero');
      linha.style.top = zero + '%';
      area.append(linha);
      if (p.lucro) {
        const barra = el('i', null, p.lucro > 0 ? 'barraG positivo' : 'barraG negativo');
        const h = Math.abs(p.lucro) / total * 100;
        barra.style.height = h + '%';
        barra.style.top = (p.lucro > 0 ? zero - h : zero) + '%';
        area.append(barra);
      }
      col.append(area, el('small', p.curto));
      col.onclick = col.onmouseenter = col.onfocus = () => $('leitura').textContent = descrever(p);
      g.append(col);
    }
    $('maximo').textContent = alto ? reais(alto) : '';
    $('minimo').textContent = baixo ? '− ' + reais(-baixo) : '';
    $('leitura').textContent = dados.some(p => p.itens.length) ? 'Toque em uma barra para ver os valores.' : 'Nada anotado neste período.';
  }

  function extremos(dados) {
    const usados = dados.filter(p => p.itens.length).sort((a, b) => b.lucro - a.lucro);
    const nome = escala === 'mes' ? 'dia' : 'mês';
    const escrever = (id, p) => {
      $(id + 'Rotulo').textContent = `${id === 'melhor' ? 'Melhor' : 'Pior'} ${nome}`;
      $(id).textContent = p ? reais(p.lucro) : 'Sem dados';
      $(id + 'Quando').textContent = p ? p.nome : '';
    };
    escrever('melhor', usados[0]);
    escrever('pior', usados.length > 1 ? usados[usados.length - 1] : null);
  }

  function tabela(dados) {
    const corpo = $('tabela');
    corpo.textContent = '';
    for (const p of dados.filter(p => p.itens.length)) {
      const tr = el('tr');
      tr.append(el('th', p.nome), el('td', reais(p.venda)), el('td', reais(p.compra)), el('td', reais(p.lucro)));
      corpo.append(tr);
    }
  }

  function maisVendidos(itens) {
    const produtos = new Map();
    for (const x of itens) {
      if (x.tipo !== 'venda') continue;
      const chave = x.descricao.trim().toLocaleLowerCase('pt-BR');
      const p = produtos.get(chave) || { nome: x.descricao.trim(), unidades: 0, centavos: 0 };
      p.unidades += Number(x.quantidade);
      p.centavos += x.centavos;
      produtos.set(chave, p);
    }
    const ordem = [...produtos.values()].sort((a, b) => b.unidades - a.unidades || b.centavos - a.centavos).slice(0, 8);
    const ol = $('vendidos');
    ol.textContent = '';
    $('semVendas').hidden = ordem.length > 0;
    for (const p of ordem) {
      const li = el('li');
      const linha = el('div');
      linha.append(el('span', p.nome), el('strong', `${qtd(p.unidades)} un. · ${reais(p.centavos)}`, 'num'));
      const fundo = el('i');
      fundo.style.width = (p.unidades / ordem[0].unidades * 100) + '%';
      li.append(linha, fundo);
      ol.append(li);
    }
  }

  function desenharEstoque() {
    const itens = [...estoque()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    const ul = $('estoque');
    ul.textContent = '';
    $('semEstoque').hidden = itens.length > 0;
    for (const x of itens) {
      const quanto = Number(x.quantidade);
      const li = el('li');
      const nome = el('span', x.nome, 'nome');
      if (quanto === 0) nome.append(el('small', '⚠ Acabou', 'c'));
      else if (quanto <= Number(x.minimo)) nome.append(el('small', '⚠ Acabando', 'c'));
      const campo = el('input');
      campo.inputMode = 'decimal';
      campo.value = '1';
      campo.setAttribute('aria-label', `Quanto tirar ou somar de ${x.nome}`);
      const botao = (texto, rotulo, acao, classe) => {
        const b = el('button', texto, classe);
        b.type = 'button';
        b.setAttribute('aria-label', rotulo);
        b.onclick = acao;
        return b;
      };
      const ajustar = async sinal => {
        const n = lerQuantidade(campo.value);
        if (!n) return avisar('Digite uma quantidade maior que zero.', true);
        const { error } = await banco.rpc('ajustar_estoque', { item: x.id, delta: sinal * n });
        if (error) return avisar('Não deu para atualizar o estoque. Tente de novo.', true);
        avisar(`${x.nome}: ${sinal < 0 ? 'baixa de' : 'somado'} ${qtd(n)}.`);
        await recarregar();
      };
      const apagar = botao(apagando === x.id ? 'Confirmar' : 'Apagar', `Apagar ${x.nome}`, async () => {
        if (apagando !== x.id) { apagando = x.id; return desenharEstoque(); }
        apagando = null;
        const { error } = await banco.from('estoque').delete().eq('id', x.id);
        if (error) return avisar('Não deu para apagar. Tente de novo.', true);
        await recarregar();
      }, apagando === x.id ? 'certeza' : 'discreto');
      li.append(nome, el('strong', qtd(quanto), 'num'), campo,
        botao('Usei', `Dar baixa em ${x.nome}`, () => ajustar(-1)),
        botao('Somar', `Somar em ${x.nome}`, () => ajustar(1)), apagar);
      ul.append(li);
    }
  }

  function avisar(texto, erro) {
    $('avisoEstoque').textContent = texto;
    $('avisoEstoque').className = 'aviso ' + (erro ? 'c' : 'v');
  }

  function desenhar() {
    const dados = periodos().map(p => {
      const itens = lista().filter(x => x.data.startsWith(p.prefixo));
      const t = somar(itens);
      return { ...p, itens, venda: t.venda, compra: t.compra, lucro: t.venda - t.compra };
    });
    const todos = dados.flatMap(p => p.itens);
    const t = somar(todos);
    $('quando').textContent = escala === 'ano' ? String(ref.getFullYear()) : `${MESES[ref.getMonth()]} de ${ref.getFullYear()}`;
    $('pVendas').textContent = reais(t.venda);
    $('pCompras').textContent = reais(t.compra);
    $('pLucro').textContent = reais(t.venda - t.compra);
    $('tituloGrafico').textContent = escala === 'mes' ? 'Lucro por dia' : 'Lucro por mês';
    grafico(dados);
    extremos(dados);
    tabela(dados);
    maisVendidos(todos);
    desenharEstoque();
  }

  document.querySelectorAll('[data-escala]').forEach(b => b.onclick = () => {
    escala = b.dataset.escala;
    ref = new Date();
    document.querySelectorAll('[data-escala]').forEach(o => o.setAttribute('aria-pressed', o === b));
    desenhar();
  });

  const andar = passo => {
    ref = escala === 'ano'
      ? new Date(ref.getFullYear() + passo, 0, 1)
      : new Date(ref.getFullYear(), ref.getMonth() + passo, 1);
    desenhar();
  };
  $('anterior').onclick = () => andar(-1);
  $('proximo').onclick = () => andar(1);

  $('formEstoque').onsubmit = async ev => {
    ev.preventDefault();
    const nome = $('eNome').value.trim();
    const quantidade = $('eQtd').value.trim() ? lerQuantidade($('eQtd').value, true) : 0;
    const minimo = $('eMin').value.trim() ? lerQuantidade($('eMin').value, true) : 0;
    if (!nome) return avisar('Escreva o nome do item.', true);
    if (quantidade === null || minimo === null) return avisar('Use apenas números, como 50 ou 2,5.', true);
    const { error } = await banco.from('estoque').insert({ nome, quantidade, minimo });
    if (error) return avisar(error.code === '23505' ? 'Esse item já está no estoque.' : 'Não deu para salvar. Tente de novo.', true);
    $('formEstoque').reset();
    avisar(`${nome} entrou no estoque.`);
    await recarregar();
  };

  return { desenhar };
};
