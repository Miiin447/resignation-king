(() => {
  const root = document.documentElement;
  const skinKey = 'resignation-king-skin';
  const alphaKey = 'resignation-king-panel-opacity';
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* tab only */ } };
  let skin, alpha;
  function load() {
    skin = read(skinKey) === 'sheet' ? 'sheet' : 'classic';
    const value = Number(read(alphaKey));
    alpha = Number.isInteger(value) && value >= 60 && value <= 100 ? value : 100;
    render();
  }
  function render() {
    root.dataset.skin = skin;
    root.toggleAttribute('data-translucent', alpha < 100);
    root.style.setProperty('--panel-alpha', alpha + '%');
    document.querySelectorAll('.appearance').forEach(group => {
      group.querySelector('select').value = skin;
      const range = group.querySelector('input');
      range.value = alpha;
      range.setAttribute('aria-valuetext', alpha + '%');
      group.querySelector('output').value = alpha + '%';
    });
  }
  load();
  window.addEventListener('storage', e => {
    if ([null, skinKey, alphaKey].includes(e.key)) load();
  });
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
        value.textContent = cell.textContent.replace(/^.*목표 |^최대 /, '');
        value.style.setProperty('--bar', (parseInt(value.textContent, 10) / 7 * 100) + '%');
      });
    });
    document.querySelectorAll('[data-theme-choice]').forEach(theme => {
      const group = document.createElement('div');
      group.className = 'appearance';
      const id = theme.id + '-opacity';
      group.innerHTML = `<label class="theme-setting">화면 스킨<select><option value="classic">기존</option><option value="sheet">스프레드시트</option></select></label>
        <label for="${id}">배경 불투명도 <output for="${id}"></output></label>
        <div><input type="range" id="${id}" min="60" max="100" step="1" aria-describedby="${id}-hint"><button type="button" data-sound="none" aria-label="배경 불투명도 100%로 초기화">초기화</button></div>
        <small id="${id}-hint">게임 안의 패널 배경만 조절해요.</small>`;
      theme.closest('label').after(group);
      group.querySelector('select').onchange = e => {
        skin = e.target.value;
        save(skinKey, skin);
        render();
      };
      group.querySelector('input').oninput = e => {
        alpha = Number(e.target.value);
        render();
        save(alphaKey, alpha);
      };
      group.querySelector('button').onclick = () => {
        alpha = 100;
        save(alphaKey, alpha);
        render();
      };
    });
    render();
  });
})();
