// ===== 1. Data =====
const products = [
  ['aloo', 'Classic Aloo', 2, 'veg', 'Spiced potato and peas in a crisp, flaky shell.'],
  ['paneer', 'Paneer Tikka', 3.5, 'veg', 'Smoky paneer, capsicum and tikka spices.'],
  ['corn', 'Cheese Corn', 3, 'veg', 'Sweet corn in melted cheese.'],
  ['onion', 'Onion Masala', 1.8, 'veg', 'Caramelised onion with chaat masala.'],
  ['chicken', 'Chicken Keema', 3, 'nonveg', 'Minced chicken with ginger and mint.'],
  ['mutton', 'Mutton Keema', 4.5, 'nonveg', 'Slow-cooked mutton with whole spices.'],
  ['chocolate', 'Chocolate', 3, 'sweet', 'Warm chocolate with a sugar dusting.'],
  ['box', 'Family Box (12)', 22, 'veg', 'Twelve veg samosas with two chutneys.']
].map(([id, name, price, cat, desc]) => ({ id, name, price, cat, desc }));
const DELIVERY = 5, FREE_OVER = 30;

// ===== 2. Helpers and state =====
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const money = n => 'RM' + n.toFixed(2);
const find = id => products.find(p => p.id === id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cart = {}, category = 'all', discount = 0, total = 0, customer = '', paying = false;
try {
  const saved = JSON.parse(localStorage.getItem('sabr-rm')) || {};
  for (const id in saved) if (find(id)) cart[id] = saved[id];
} catch (e) {}

// ===== 3. Menu =====
const picture = p => `<div class="media" data-name="${p.name}" data-view="${p.id}"><img src="images/${p.id}.jpg" alt="${p.name}"></div>`;

function showProducts() {
  const q = $('#search').value.trim().toLowerCase();
  const list = products.filter(p => (category === 'all' || p.cat === category) && p.name.toLowerCase().includes(q));
  $('#grid').innerHTML = list.map((p, i) => `
    <article class="product" style="animation-delay:${i * 60}ms">
      ${picture(p)}<h3>${p.name}</h3><p>${p.desc}</p>
      <div class="row"><b>${money(p.price)}</b><button data-view="${p.id}">Details</button></div>
      <button class="btn wide" data-add="${p.id}">Add to cart</button>
    </article>`).join('') || '<p>No samosas found. Try another word.</p>';
}

function showDetail(id) {
  const p = find(id);
  $('#detail').innerHTML = `<div class="top"><h2>${p.name}</h2><button class="close" aria-label="Close">✕</button></div>
    ${picture(p)}<p>${p.desc}</p><h3>${money(p.price)}</h3><button class="btn wide" data-add="${id}">Add to cart</button>`;
  if (!$('#detail').open) $('#detail').showModal();
}

// ===== 4. Cart =====
function showCart() {
  let sub = 0, count = 0;
  $('#items').innerHTML = Object.entries(cart).map(([id, qty]) => {
    const p = find(id);
    sub += p.price * qty;
    count += qty;
    return `<div class="line"><span>${p.name}<br><b>${money(p.price * qty)}</b></span>
      <span><button data-id="${id}" data-change="-1" aria-label="Less">−</button> ${qty}
      <button data-id="${id}" data-change="1" aria-label="More">+</button>
      <button data-remove="${id}">Remove</button></span></div>`;
  }).join('') || '<p>Your cart is empty. Add a samosa from the menu.</p>';
  const off = sub * discount;
  const fee = !sub || sub >= FREE_OVER ? 0 : DELIVERY;
  total = sub - off + fee;
  $('#totals').innerHTML = `
    <p class="row">Subtotal<span>${money(sub)}</span></p>
    <p class="row">Discount<span>−${money(off)}</span></p>
    <p class="row">Delivery (free over RM${FREE_OVER})<span>${money(fee)}</span></p>
    <h3 class="row">Total<span>${money(total)}</span></h3>
    <p>This order gives ${Math.floor(count / 10)} free meal(s).</p>`;
  $('#count').textContent = count;
  $('#payBtn').textContent = 'Pay ' + money(total);
  try { localStorage.setItem('sabr-rm', JSON.stringify(cart)); } catch (e) {}
}

// Picture flies from the clicked button to the cart button
function fly(button, id) {
  const from = button.getBoundingClientRect(), to = $('#openCart').getBoundingClientRect();
  const dot = new Image();
  dot.className = 'fly';
  dot.src = `images/${id}.jpg`;
  dot.style.left = from.left + 'px';
  dot.style.top = from.top - 40 + 'px';
  (button.closest('dialog') || document.body).append(dot);
  const dx = to.left - from.left, dy = to.top - from.top;
  dot.animate(
    [{ transform: 'none' }, { transform: `translate(${dx / 2}px,${dy / 2 - 120}px) scale(.8)` }, { transform: `translate(${dx}px,${dy + 20}px) scale(.2)` }],
    { duration: still ? 1 : 800, easing: 'ease-in-out' }
  ).onfinish = () => {
    dot.remove();
    $('#openCart').classList.remove('bump');
    void $('#openCart').offsetWidth;
    $('#openCart').classList.add('bump');
  };
}

let toastTimer;
function toast(text) {
  $('#toast').textContent = text;
  $('#toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 1600);
}

// ===== 5. Checkout =====
function goTo(step) {
  $$('[data-step]').forEach(el => el.classList.toggle('on', el.dataset.step == step));
  $$('.steps li').forEach((li, i) => li.classList.toggle('on', i <= step));
}

// ===== 6. Forms =====
function validate(form) {
  for (const field of form.querySelectorAll('input, textarea')) {
    const value = field.value.trim();
    let error = '';
    if (!value) error = `Please fill in your ${field.name}.`;
    else if (field.name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) error = 'Enter a valid email address.';
    else if (field.name === 'phone' && !/^01\d{8,9}$/.test(value.replace(/[\s-]/g, ''))) error = 'Enter a Malaysian mobile number, such as 012-345 6789.';
    if (error) {
      form.querySelector('.note').textContent = error;
      field.focus();
      return false;
    }
  }
  form.querySelector('.note').textContent = '';
  return true;
}
const onSubmit = (id, done) => $(id).addEventListener('submit', e => {
  e.preventDefault();
  if (validate(e.target)) done(e.target);
});

function addReview(name, text) {
  const quote = document.createElement('blockquote');
  quote.textContent = `“${text}” — ${name}`;
  $('#reviewList').append(quote);
}

onSubmit('#reviewForm', f => { addReview(f.elements.name.value, f.elements.message.value); f.reset(); toast('Feedback posted'); });
onSubmit('#contactForm', f => { f.reset(); toast('Message sent (demo)'); });
onSubmit('#deliveryForm', f => { customer = f.elements.name.value; goTo(2); });

$('#payForm').addEventListener('submit', e => {
  e.preventDefault();
  if (paying || !Object.keys(cart).length) return;
  paying = true;
  const method = e.target.elements.pay.value, amount = money(total);
  goTo(3);
  $('.done').classList.remove('paid');
  $('#receipt').textContent = 'Processing your payment…';
  setTimeout(() => {
    $('.done').classList.add('paid');
    $('#receipt').innerHTML = `<h2>Order confirmed</h2><p></p><p>Order SABR-${Date.now().toString().slice(-6)}<br>${method}: <b>${amount}</b><br>Demo only, no money was taken.</p>`;
    $('#receipt p').textContent = `Thank you, ${customer}!`;
    cart = {};
    discount = 0;
    paying = false;
    $('#deliveryForm').reset();
    showCart();
  }, 2200);
});

// ===== 7. Clicks =====
document.addEventListener('click', e => {
  const t = e.target.closest('[data-add],[data-view],[data-change],[data-remove],[data-c],[data-go],.close');
  if (!t) return;
  const d = t.dataset;
  if (t.matches('.close')) t.closest('dialog').close();
  if (d.add) { cart[d.add] = (cart[d.add] || 0) + 1; showCart(); fly(t, d.add); toast(find(d.add).name + ' added'); }
  if (d.view) showDetail(d.view);
  if (d.change) { cart[d.id] += Number(d.change); if (cart[d.id] < 1) delete cart[d.id]; showCart(); }
  if (d.remove) { delete cart[d.remove]; showCart(); }
  if (d.go) goTo(d.go);
  if (d.c) { category = d.c; $$('#filters button').forEach(b => b.classList.toggle('on', b === t)); showProducts(); }
});
$('#search').addEventListener('input', showProducts);
$('#openCart').addEventListener('click', () => { if (!paying) goTo(0); $('#cart').showModal(); });
$('#toDelivery').addEventListener('click', () => {
  if (Object.keys(cart).length) goTo(1);
  else toast('Your cart is empty');
});
$('#apply').addEventListener('click', () => {
  const ok = $('#promo').value.trim().toUpperCase() === 'SABR10';
  discount = ok ? 0.1 : 0;
  $('[data-step="0"] .note').textContent = ok ? '10% discount applied.' : 'That code is not valid.';
  showCart();
});

// Cards tilt towards the mouse
$('#grid').addEventListener('pointermove', e => {
  const card = e.target.closest('.product');
  if (!card || still || e.pointerType !== 'mouse') return;
  const r = card.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  card.style.transform = `perspective(800px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
});
$('#grid').addEventListener('pointerout', e => {
  const card = e.target.closest('.product');
  if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
});

// ===== 8. Scroll animation =====
const clamp = n => Math.min(1, Math.max(0, n));
const mix = (a, b, t) => a + (b - a) * t;
const part = (p, from, to) => { const n = clamp((p - from) / (to - from)); return n * n * (3 - 2 * n); };
const progress = el => still ? 1 : clamp(($('header').offsetHeight - el.getBoundingClientRect().top) / (el.offsetHeight - innerHeight));
let storyNow = 0, growNow = 0;

function animate() {
  storyNow += (progress($('.story')) - storyNow) * (still ? 1 : 0.08);
  growNow += (progress($('.grow')) - growNow) * (still ? 1 : 0.08);
  document.documentElement.style.setProperty('--h', $('header').offsetHeight + 'px');

  const fade = part(storyNow, 0.03, 0.2), open = part(storyNow, 0.08, 0.55), move = part(storyNow, 0.12, 0.65);
  $('.intro').style.opacity = 1 - fade;
  $('.intro').style.visibility = fade > 0.99 ? 'hidden' : 'visible';
  $('.window').style.clipPath = `inset(${mix(100, 0, open)}% ${mix(40, 0, open)}% 0 round ${mix(400, 0, open)}px ${mix(400, 0, open)}px 0 0)`;
  $$('.item').forEach((el, i) => {
    const a = el.dataset.a.split(',').map(Number), b = el.dataset.b.split(',').map(Number);
    if (innerWidth <= 700) {
      a[0] = mix(8, 92, (a[0] - 47) / 40);
      a[1] = mix(68, 96, (a[1] - 38) / 55);
      a[2] *= 1.5;
      b[2] *= 1.4;
    }
    el.style.left = mix(a[0], b[0], move) + '%';
    el.style.top = mix(a[1], b[1], move) + '%';
    el.style.width = mix(a[2], b[2], move) + 'vw';
    el.querySelector('.tag').style.transitionDelay = i * 0.12 + 's';
  });
  $('.story').classList.toggle('show', storyNow > 0.66);

  const k = part(growNow, 0, 0.75);
  $('.frame').style.clipPath = `inset(${(1 - k) * 22}% ${(1 - k) * 36}% ${(1 - k) * 30}% round ${(1 - k) * 8}px)`;
  $('.word').style.color = k > 0.65 ? '#fff' : '#231a12';
  requestAnimationFrame(animate);
}

// ===== 9. Start =====
addReview('Aisyah', 'Crisp, fresh and full of filling.');
addReview('Ravi', 'The family box was gone in minutes.');
showProducts();
showCart();
goTo(0);
animate();
