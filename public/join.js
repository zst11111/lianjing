const pin = document.querySelector('#pin'),
  error = document.querySelector('#error'),
  button = document.querySelector('button');
async function enter(e) {
  e?.preventDefault();
  if (!/^\d{8}$/.test(pin.value)) {
    error.textContent = '请输入 8 位数字';
    return;
  }
  button.disabled = true;
  button.textContent = '正在连接…';
  try {
    const r = await fetch('/api/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-studio': '1' },
      body: JSON.stringify({ pin: pin.value }),
    });
    if (r.ok) {
      location.replace('/');
      return;
    }
    error.textContent = (await r.json()).error;
  } catch {
    error.textContent = '请确认已连上同一门店网络，并且电脑端已开启连接。';
  }
  button.disabled = false;
  button.textContent = '进入工作台';
}
document.querySelector('form').onsubmit = enter;
function readCode() {
  if (/^#join=\d{8}$/.test(location.hash)) {
    pin.value = location.hash.slice(6);
    history.replaceState(null, '', '/');
    enter();
  }
}
window.addEventListener('hashchange', readCode);
readCode();
