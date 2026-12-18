(() => {
  const root = document.documentElement;
  const skinKey = 'resignation-king-skin';
  const alphaKey = 'resignation-king-panel-opacity';
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* tab only */ } };
  const sheetKey = 'resignation-king-sheet-content';
  let skin, alpha, content, toggle, quick;
  const amount = () => skin === 'sheet' ? content : alpha;
  function setAmount(value) {
    if (skin === 'sheet') content = value;
    else alpha = value;
    save(skin === 'sheet' ? sheetKey : alphaKey, value);
    render();
  }
  const title = document.title;
  function load() {
    skin = read(skinKey) === 'classic' ? 'classic' : 'sheet';
    const saved = read(sheetKey);
    content = saved && /^(100|[1-9]?\d)$/.test(saved) ? Number(saved) : 100;
    const value = Number(read(alphaKey));
    alpha = Number.isInteger(value) && value >= 60 && value <= 100 ? value : 100;
    render();
  }
  function render() {
    if (root.dataset.skin !== skin) {
      root.dataset.skin = skin;
      document.dispatchEvent(new Event('skinchange'));
    }
    if (skin === 'sheet' && content === 0) document.querySelectorAll('dialog[open]').forEach(allowRestore);
    if (toggle) {
      toggle.textContent = skin === 'sheet' ? '표 초기화' : '엑셀모드';
      toggle.title = skin === 'sheet' ? '기본 화면으로 돌아가기 · 입력 내용 유지' : '업무표 보기';
      document.title = skin === 'sheet' ? '업무 진행 현황표' : title;
    }
    const sheet = skin === 'sheet';
    root.toggleAttribute('data-translucent', !sheet && alpha < 100);
    root.toggleAttribute('data-sheet-fade', sheet && content < 100);
    root.toggleAttribute('data-sheet-empty', sheet && content === 0);
    root.style.setProperty('--content-alpha', content / 100);
    root.style.setProperty('--panel-alpha', (sheet ? 100 : alpha) + '%');
    const label = sheet ? '내용 불투명도' : '배경 불투명도';
    document.querySelectorAll('.appearance, #quick-opacity').forEach(group => {
      const range = group.querySelector('input');
      range.min = sheet ? 0 : 60;
      range.value = amount();
      range.setAttribute('aria-valuetext', amount() + '%');
      range.setAttribute('aria-label', label);
      group.querySelector('output').value = amount() + '%';
      if (group === quick) return;
      group.querySelector('label').firstChild.data = label + ' ';
      group.querySelector('button').setAttribute('aria-label', label + ' 100%로 초기화');
      group.querySelector('small').textContent = sheet ? '0%는 빈 표만 표시합니다. 시간은 계속 흐릅니다.' : '패널 배경만 조절해요.';
    });
  }
  load();
  window.addEventListener('storage', e => {
    if ([null, skinKey, alphaKey, sheetKey].includes(e.key)) load();
  });
  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'sheet-toggle';
    toggle.dataset.sound = 'none';
    toggle.onclick = () => {
      skin = skin === 'sheet' ? 'classic' : 'sheet';
      save(skinKey, skin);
      render();
    };
    document.querySelector('.header-tools').prepend(toggle);
    const paper = document.createElement('div');
    paper.className = 'blank-sheet';
    paper.setAttribute('aria-hidden','true');
    paper.innerHTML = '<div><b>A1</b><i>ƒx</i><span></span></div><section></section><footer>업무 현황</footer>';
    const grid = paper.querySelector('section');
    for (const [i, value] of [...' ABCDEFGHIJKLMNOPQRSTUVWXYZ'].entries()) {
      const cell = document.createElement('span');
      cell.textContent = value;
      cell.style.gridArea = '1 / ' + (i+1);
      grid.append(cell);
    }
    for (let i=1; i<=120; i++) {
      const cell = document.createElement('span');
      cell.textContent = i;
      cell.style.gridArea = (i+1) + ' / 1';
      grid.append(cell);
    }
    document.body.prepend(paper);
    const header = document.querySelector('body > header');
    quick = document.createElement('div');
    quick.id = 'quick-opacity';
    quick.innerHTML = '<label for="quick-level">불투명도</label><input id="quick-level" type="range" min="0" max="100" step="1"><output for="quick-level"></output>';
    quick.querySelector('input').oninput = e => setAmount(Number(e.target.value));
    header.querySelector('.header-tools').before(quick);
    const restore = document.createElement('button');
    restore.id = 'sheet-restore';
    restore.type = 'button';
    restore.textContent = '내용 표시';
    restore.onclick = () => setAmount(100);
    header.querySelector('strong').after(restore);
    new ResizeObserver(() => {
      paper.style.top = header.offsetHeight + 'px';
    }).observe(header);
  });
  // A newly opened native dialog can block access to the header. Keep a way back.
  function allowRestore(dialog) {
    if (!dialog.matches('dialog[open]:not(#match-settings):not(#sheet-file)') || dialog.querySelector('.restore-sheet')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'restore-sheet';
    button.textContent = '내용 표시';
    button.onclick = () => setAmount(100);
    dialog.append(button);
  }
  document.addEventListener('toggle', e => {
    if (root.hasAttribute('data-sheet-empty')) allowRestore(e.target);
  }, true);
  document.addEventListener('DOMContentLoaded', () => {
    const report = document.querySelector('.sheet-report tbody');
    document.querySelectorAll('.room-modes input[name=mode]').forEach((radio, index) => {
      const row = report.insertRow();
      const number = document.createElement('th');
      number.textContent = index + 2;
      row.append(number);
      const name = radio.nextElementSibling;
      row.insertCell().textContent = name.firstChild.textContent.trim();
      name.querySelectorAll('small span').forEach(cell => {
        const value = row.insertCell();
        value.textContent = cell.textContent.replace(/^.*목표 |^최대 /, '').replace('라운드','회차').replace('칸','점');
        value.style.setProperty('--bar', (parseInt(value.textContent, 10) / 7 * 100) + '%');
      });
    });
    document.querySelectorAll('[data-theme-choice]').forEach(theme => {
      const group = document.createElement('div');
      group.className = 'appearance';
      const id = theme.id + '-opacity';
      group.innerHTML = `<label for="${id}">배경 불투명도 <output for="${id}"></output></label>
        <div><input type="range" id="${id}" min="60" max="100" step="1" aria-describedby="${id}-hint"><button type="button" data-sound="none" aria-label="배경 불투명도 100%로 초기화">초기화</button></div>
        <small id="${id}-hint">패널 배경만 조절해요.</small>`;
      theme.closest('label').after(group);
      group.querySelector('input').oninput = e => setAmount(Number(e.target.value));
      group.querySelector('button').onclick = () => setAmount(100);
    });
    render();
  });
})();
