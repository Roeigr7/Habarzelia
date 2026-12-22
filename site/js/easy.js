// Easy version (/easy/): the bottom call bar and the two-field call-me-back form. Nothing else runs here.
const bar = document.querySelector('[data-bar]');
const actions = document.querySelector('[data-actions]');
if (bar && actions && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => { bar.hidden = e.isIntersecting; }).observe(actions);
}

const form = document.querySelector('[data-easy-form]');
const btn = form.querySelector('button');
const label = btn.textContent;
const msg = form.querySelector('[data-msg]');
const rules = {
  name: (v) => (v.trim() ? '' : 'צריך לכתוב כאן את השם'),
  phone: (v) => (/^(0|\+?972)\d{8,9}$/.test(v.replace(/[\s\-()]/g, '')) ? '' : 'המספר לא נכון. למשל: 050-1234567'),
};
const check = (input) => {
  const text = rules[input.name](input.value);
  let err = input.parentElement.querySelector('.err');
  if (!text) {
    err?.remove();
    input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby');
    return true;
  }
  if (!err) { err = document.createElement('p'); err.className = 'err'; err.id = `${input.id}-err`; input.after(err); }
  err.textContent = text;
  input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', err.id);
  return false;
};
const inputs = Object.keys(rules).map((n) => form.elements[n]);
inputs.forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid')) check(i); }));
const say = (text, bad) => {
  const p = document.createElement('p');
  p.className = bad ? 'msg is-bad' : 'msg';
  p.textContent = text;
  if (bad) {
    const a = document.createElement('a');
    a.href = 'tel:+972542420588'; a.dir = 'ltr'; a.textContent = '054-242-0588';
    p.append(' ', a);
  }
  msg.replaceChildren(p);
};

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (btn.disabled) return;
  msg.replaceChildren();
  const bad = inputs.filter((i) => !check(i));
  if (bad.length) { bad[0].focus(); return; }
  btn.disabled = true; btn.textContent = 'שולח, רק רגע';
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25000);
  let ok = false;
  try {
    const res = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))), signal: ctl.signal });
    ok = res.ok && (await res.json()).ok === true;
  } catch { /* shown below as a failure */ }
  clearTimeout(timer);
  btn.disabled = false; btn.textContent = label;
  if (ok) { form.reset(); say('תודה! קיבלתי, ואתקשר אליכם בהקדם.'); } else say('זה לא נשלח. אפשר להתקשר אליי:', true);
});
