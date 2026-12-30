/* Pulso do Pantanal: JavaScript puro, sem dependências */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Menu no celular e barra de progresso ---------- */
  const menuBtn = $('.menu-btn'), menu = $('#menu');
  const fecharMenu = () => { menu.classList.remove('aberto'); menuBtn.setAttribute('aria-expanded', 'false'); };
  menuBtn.addEventListener('click', () => {
    const aberto = menu.classList.toggle('aberto');
    menuBtn.setAttribute('aria-expanded', String(aberto));
  });
  menu.addEventListener('click', e => { if (e.target.closest('a')) fecharMenu(); });

  const barra = $('.progresso');
  addEventListener('scroll', () => {
    const total = document.documentElement.scrollHeight - innerHeight;
    barra.style.width = (total > 0 ? scrollY / total * 100 : 0) + '%';
  }, { passive: true });

  /* ---------- Gráficos animam ao aparecer ---------- */
  const graficos = $$('.grafico');
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(itens => itens.forEach(i => {
      if (i.isIntersecting) { i.target.classList.add('visivel'); obs.unobserve(i.target); }
    }), { threshold: .3 });
    graficos.forEach(g => obs.observe(g));
  } else graficos.forEach(g => g.classList.add('visivel'));

  /* ---------- Simulador de estações ---------- */
  const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  // Nível relativo da água (0 a 1). Valores ILUSTRATIVOS, não são medições.
  const NIVEL = [.65,.82,.95,.9,.75,.6,.42,.25,.12,.15,.28,.45];
  const FASES = {
    cheia: ['Enchente e cheia (jan–mar)', 'As chuvas do verão fazem rios e baías transbordarem. Os campos viram um grande espelho d’água.',
      'peixes se espalham pelos campos para comer; capivaras e outros mamíferos usam as partes altas.'],
    vazante: ['Vazante (abr–jun)', 'A água começa a baixar e deixa nutrientes. O capim rebrota. No sul da planície, o pico da cheia pode chegar só agora.',
      'peixes ficam presos em baías; aves aquáticas se reúnem para o banquete.'],
    seca: ['Seca (jul–set)', 'Chove pouco, as lagoas encolhem e a vegetação seca. É o período de maior risco de fogo.',
      'jacarés e aves se concentram na água que resta.'],
    subida: ['Volta das chuvas (out–dez)', 'O solo se reidrata e os rios começam a subir. A paisagem volta a ficar verde.',
      'anfíbios se reproduzem e muitos peixes migram para desovar (piracema).']
  };
  const faseDe = m => m < 3 ? 'cheia' : m < 6 ? 'vazante' : m < 9 ? 'seca' : 'subida';

  // Duração do dia calculada pela declinação solar no dia 15 de cada mês, a 19° S
  function fotoperiodo(mes) {
    const dia = Math.floor(mes * 30.42) + 15, rad = Math.PI / 180;
    const decl = -23.44 * Math.cos(2 * Math.PI * (dia + 10) / 365) * rad;
    const lat = -19 * rad;
    const cosH = (Math.sin(-0.833 * rad) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
    return (2 * Math.acos(cosH) / rad / 15).toFixed(1).replace('.', ',') + ' horas';
  }

  const slider = $('#mes'), agua = $('#agua');
  const mover = (id, x, y) => { $('#' + id).style.transform = `translate(${x}px, ${y}px)`; };
  let semCheia = false, timer = null;

  function desenhar() {
    const m = Number(slider.value);
    const nivel = semCheia ? NIVEL[m] * .4 : NIVEL[m];
    const y = 385 - nivel * 165;          // linha d'água no SVG
    agua.setAttribute('y', y);
    const alta = nivel > .55, baixa = nivel < .3;

    mover('peixes', alta ? 330 : 640, Math.min(y + 30, 378));
    mover('tuiuiu', alta ? 250 : baixa ? 560 : 440, alta ? 232 : baixa ? 312 : 275);
    mover('jacare', alta ? 450 : 600, Math.min(Math.max(y + 2, 232), 370));
    mover('capivara', alta ? 160 : baixa ? 470 : 300, alta ? 190 : baixa ? 281 : 263);

    const seco = baixa || semCheia;
    $('#capim').style.stroke = seco ? '#c29a3c' : '#5c8a3a';
    $('#solo').style.fill = seco ? '#c79558' : '#a9884a';

    const [titulo, texto, fauna] = FASES[faseDe(m)];
    $('#mes-nome').textContent = MESES[m];
    slider.setAttribute('aria-valuetext', MESES[m]);
    $('#fase').textContent = semCheia ? `Ano sem cheia: ${MESES[m].toLowerCase()}` : titulo;
    $('#fase-texto').textContent = semCheia
      ? 'A água não alcança boa parte dos campos. Há menos berçários para peixes, menos alimento para aves e mais vegetação seca, que pode queimar.'
      : texto;
    $('#fase-fauna').textContent = semCheia ? 'animais disputam poças menores e ficam mais vulneráveis ao calor e ao fogo.' : fauna;
    $('#fotoperiodo').textContent = fotoperiodo(m);
  }

  function parar() { clearInterval(timer); timer = null; $('#tocar').textContent = 'Tocar'; }
  slider.addEventListener('input', () => { parar(); desenhar(); });
  $('#tocar').addEventListener('click', e => {
    if (timer) return parar();
    e.target.textContent = 'Pausar';
    timer = setInterval(() => { slider.value = (Number(slider.value) + 1) % 12; desenhar(); }, 1400);
  });
  $('#sem-cheia').addEventListener('click', e => {
    semCheia = !semCheia;
    e.target.setAttribute('aria-pressed', String(semCheia));
    desenhar();
  });
  slider.value = new Date().getMonth(); // abre no mês atual do visitante
  desenhar();

  /* ---------- Abas acessíveis (setas do teclado) ---------- */
  $$('[data-abas]').forEach((grupo, g) => {
    const abas = $$('[role=tab]', grupo), paineis = $$('[role=tabpanel]', grupo);
    const ativar = n => abas.forEach((aba, i) => {
      aba.setAttribute('aria-selected', String(i === n));
      aba.tabIndex = i === n ? 0 : -1;
      paineis[i].hidden = i !== n;
    });
    abas.forEach((aba, i) => {
      aba.id = `aba-${g}-${i}`; paineis[i].id = `painel-${g}-${i}`;
      aba.setAttribute('aria-controls', paineis[i].id);
      paineis[i].setAttribute('aria-labelledby', aba.id);
      aba.addEventListener('click', () => ativar(i));
      aba.addEventListener('keydown', e => {
        const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!passo) return;
        e.preventDefault();
        const n = (i + passo + abas.length) % abas.length;
        ativar(n); abas[n].focus();
      });
    });
    ativar(0);
  });

  /* ---------- Cartões de espécies ----------
     Para inserir uma foto: salve em assets/ e preencha "foto", ex.: foto: 'assets/tuiuiu.jpg' */
  const ESPECIES = [
    { tipo:'fauna', nome:'Tuiuiú', cient:'Jabiru mycteria', foto:'', cheia:'Os alimentos se espalham por uma área grande.', seca:'Aproveita peixes concentrados em águas rasas.' },
    { tipo:'fauna', nome:'Jacaré-do-pantanal', cient:'Caiman yacare', foto:'', cheia:'Dispersa-se pela área inundada.', seca:'Concentra-se em baías e corixos.' },
    { tipo:'fauna', nome:'Capivara', cient:'Hydrochoerus hydrochaeris', foto:'', cheia:'Boa nadadora, usa água como abrigo e terras altas para descansar.', seca:'Fica perto das lagoas que restam.' },
    { tipo:'fauna', nome:'Cervo-do-pantanal', cient:'Blastocerus dichotomus', foto:'', cheia:'Cascos com membrana ajudam a andar no alagado. Vulnerável (IUCN).', seca:'Depende de brejos e áreas úmidas remanescentes.' },
    { tipo:'fauna', nome:'Onça-pintada', cient:'Panthera onca', foto:'', cheia:'Nada bem e usa matas mais altas.', seca:'Caça perto da água, onde as presas se reúnem.' },
    { tipo:'fauna', nome:'Ariranha', cient:'Pteronura brasiliensis', foto:'', cheia:'Explora áreas inundadas atrás de peixes. Em perigo (IUCN).', seca:'Usa tocas nas margens de rios e baías para criar filhotes.' },
    { tipo:'fauna', nome:'Pintado', cient:'Pseudoplatystoma corruscans', foto:'', cheia:'A planície oferece alimento e abrigo para jovens peixes.', seca:'Volta aos canais; migra para se reproduzir com as chuvas.' },
    { tipo:'fauna', nome:'Sapo-de-chifres', cient:'Ceratophrys cranwelli', foto:'', cheia:'Com as chuvas, sai para comer e se reproduzir.', seca:'Enterra-se e reduz o metabolismo (estivação).' },
    { tipo:'flora', nome:'Aguapé', cient:'Pontederia crassipes', foto:'', cheia:'Flutua graças a pecíolos cheios de ar e se multiplica.', seca:'Pode encalhar no solo úmido; parte morre e devolve nutrientes.' },
    { tipo:'flora', nome:'Cambará', cient:'Vochysia divergens', foto:'', cheia:'Tolera o alagamento prolongado.', seca:'Pode avançar sobre campos em fases mais úmidas e sofre com o fogo.' },
    { tipo:'flora', nome:'Paratudo', cient:'Tabebuia aurea', foto:'', cheia:'Suporta solo encharcado por parte do ano.', seca:'Perde folhas e floresce em amarelo.' },
    { tipo:'flora', nome:'Carandá', cient:'Copernicia alba', foto:'', cheia:'Palmeira que tolera inundação.', seca:'Folhas com cera ajudam a economizar água.' }
  ];

  const grade = $('#especies');
  ESPECIES.forEach((e, i) => {
    const card = document.createElement('article');
    card.className = 'especie';
    card.dataset.tipo = e.tipo;
    const imagem = e.foto
      ? `<img src="${e.foto}" alt="${e.nome}" loading="lazy">`
      : `<div class="ph"><b>Foto: ${e.nome}</b><span>Wikimedia Commons ou iNaturalist (conferir licença)</span></div>`;
    card.innerHTML = `${imagem}
      <button aria-expanded="false" aria-controls="det-${i}">
        <strong>${e.nome}</strong><small>${e.cient}</small><span class="mais">Cheia × seca +</span>
      </button>
      <div class="detalhe" id="det-${i}" hidden>
        <p><b>Cheia:</b> ${e.cheia}</p><p><b>Seca:</b> ${e.seca}</p>
      </div>`;
    const btn = card.querySelector('button');
    btn.addEventListener('click', () => {
      const det = card.querySelector('.detalhe');
      det.hidden = !det.hidden;
      btn.setAttribute('aria-expanded', String(!det.hidden));
    });
    grade.append(card);
  });

  $$('[data-filtro]').forEach(b => b.addEventListener('click', () => {
    $$('[data-filtro]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $$('.especie').forEach(c => c.hidden = b.dataset.filtro !== 'todos' && c.dataset.tipo !== b.dataset.filtro);
  }));
})();
